# TETRIS-logger SKILL

## 목적
테트리스 게임의 플레이 데이터를 수집하고 Persistent Storage에 저장하여 추후 분석이 가능하도록 합니다.

## 핵심 기능
- 게임 통계 실시간 추적
- 게임 종료 시 로그 생성
- Persistent Storage 저장
- 로그 데이터 검증
- 에러 처리 및 복구

## 기술 스택
- **프레임워크**: Vue 3 Composition API
- **저장소**: Persistent Storage API (window.storage)
- **타입**: TypeScript
- **유틸리티**: Lodash (데이터 가공)

## 프로젝트 구조
```
src/
├── composables/
│   ├── useGameLog.ts         # 로그 수집 로직
│   ├── useStorage.ts         # Storage 래퍼
│   └── useLogValidator.ts    # 데이터 검증
├── types/
│   └── log.types.ts          # 로그 타입 정의
└── utils/
    ├── generateGameId.ts     # 고유 ID 생성
    └── timeUtils.ts          # 시간 유틸리티
```

## 주요 Composable

### 1. useGameLog.ts
```typescript
import { reactive, ref } from 'vue'
import type { GameLog } from '@/types/log.types'

export function useGameLog() {
  const currentLog = reactive<GameLog>({
    gameId: '',
    timestamp: '',
    score: 0,
    level: 1,
    linesCleared: 0,
    playTime: 0,
    blockStats: { I: 0, O: 0, T: 0, S: 0, Z: 0, J: 0, L: 0 },
    lineClears: { single: 0, double: 0, triple: 0, tetris: 0 },
    totalMoves: 0,
    rotations: 0,
    hardDrops: 0,
    holdUsed: 0,
    gameOverReason: '',
    finalBoardHeight: 0,
    hourOfDay: 0,
    dayOfWeek: 0
  })
  
  let gameStartTime = 0
  
  function startTracking() {
    currentLog.gameId = generateGameId()
    currentLog.timestamp = new Date().toISOString()
    gameStartTime = Date.now()
    
    const now = new Date()
    currentLog.hourOfDay = now.getHours()
    currentLog.dayOfWeek = now.getDay()
  }
  
  function trackBlockSpawn(blockType: BlockType) {
    currentLog.blockStats[blockType]++
  }
  
  function trackLineClear(count: number) {
    const types = ['', 'single', 'double', 'triple', 'tetris']
    if (count > 0 && count <= 4) {
      currentLog.lineClears[types[count]]++
    }
  }
  
  function trackMove() {
    currentLog.totalMoves++
  }
  
  function trackRotation() {
    currentLog.rotations++
  }
  
  function trackHardDrop() {
    currentLog.hardDrops++
  }
  
  function trackHold() {
    currentLog.holdUsed++
  }
  
  function finalize(score: number, level: number, lines: number, reason: string, boardHeight: number) {
    currentLog.score = score
    currentLog.level = level
    currentLog.linesCleared = lines
    currentLog.playTime = Math.floor((Date.now() - gameStartTime) / 1000)
    currentLog.gameOverReason = reason
    currentLog.finalBoardHeight = boardHeight
    
    return { ...currentLog }
  }
  
  return {
    currentLog,
    startTracking,
    trackBlockSpawn,
    trackLineClear,
    trackMove,
    trackRotation,
    trackHardDrop,
    trackHold,
    finalize
  }
}
```

### 2. useStorage.ts
```typescript
export function useStorage() {
  async function saveGameLog(log: GameLog): Promise<boolean> {
    try {
      // 1. 개별 게임 저장
      await window.storage.set(
        `tetris:games:${log.gameId}`,
        JSON.stringify(log)
      )
      
      // 2. 게임 목록 업데이트
      const listData = await window.storage.get('tetris:game-list')
      const gameList = listData ? JSON.parse(listData.value) : []
      gameList.push(log.gameId)
      
      await window.storage.set(
        'tetris:game-list',
        JSON.stringify(gameList)
      )
      
      return true
    } catch (error) {
      console.error('Failed to save game log:', error)
      return false
    }
  }
  
  async function loadAllGames(): Promise<GameLog[]> {
    try {
      const listData = await window.storage.get('tetris:game-list')
      if (!listData) return []
      
      const gameIds = JSON.parse(listData.value)
      const games = await Promise.all(
        gameIds.map(async (id: string) => {
          try {
            const data = await window.storage.get(`tetris:games:${id}`)
            return data ? JSON.parse(data.value) : null
          } catch {
            return null
          }
        })
      )
      
      return games.filter(Boolean)
    } catch (error) {
      console.error('Failed to load games:', error)
      return []
    }
  }
  
  async function deleteGame(gameId: string): Promise<boolean> {
    try {
      // 1. 게임 데이터 삭제
      await window.storage.delete(`tetris:games:${gameId}`)
      
      // 2. 목록에서 제거
      const listData = await window.storage.get('tetris:game-list')
      if (listData) {
        const gameList = JSON.parse(listData.value)
        const updated = gameList.filter((id: string) => id !== gameId)
        await window.storage.set('tetris:game-list', JSON.stringify(updated))
      }
      
      return true
    } catch (error) {
      console.error('Failed to delete game:', error)
      return false
    }
  }
  
  return {
    saveGameLog,
    loadAllGames,
    deleteGame
  }
}
```

## 통합 예시

### TetrisGame.vue에서 사용
```vue
<script setup lang="ts">
import { useGameLog } from '@/composables/useGameLog'
import { useStorage } from '@/composables/useStorage'
import { useScore } from '@/composables/useScore'

const { currentLog, startTracking, trackBlockSpawn, finalize } = useGameLog()
const { saveGameLog } = useStorage()
const { score, level, linesCleared } = useScore()

function startGame() {
  startTracking()
  // ... 게임 시작 로직
}

function spawnBlock(blockType: BlockType) {
  trackBlockSpawn(blockType)
  // ... 블록 생성 로직
}

async function endGame(reason: string, boardHeight: number) {
  const finalLog = finalize(
    score.value,
    level.value,
    linesCleared.value,
    reason,
    boardHeight
  )
  
  const success = await saveGameLog(finalLog)
  if (success) {
    console.log('Game log saved successfully!')
  } else {
    console.error('Failed to save game log')
  }
}
</script>
```

## 데이터 검증

### useLogValidator.ts
```typescript
export function validateGameLog(log: GameLog): { valid: boolean; errors: string[] } {
  const errors: string[] = []
  
  // 필수 필드 체크
  if (!log.gameId || log.gameId.length < 10) {
    errors.push('Invalid gameId')
  }
  
  if (!log.timestamp || !isValidISO8601(log.timestamp)) {
    errors.push('Invalid timestamp')
  }
  
  // 숫자 범위 체크
  if (log.score < 0) errors.push('Score cannot be negative')
  if (log.level < 1) errors.push('Level must be at least 1')
  if (log.playTime < 0) errors.push('Play time cannot be negative')
  
  // 시간 데이터 체크
  if (log.hourOfDay < 0 || log.hourOfDay > 23) {
    errors.push('Invalid hourOfDay')
  }
  if (log.dayOfWeek < 0 || log.dayOfWeek > 6) {
    errors.push('Invalid dayOfWeek')
  }
  
  return {
    valid: errors.length === 0,
    errors
  }
}
```

## 참고 문서
- [로그 스키마](./references/log-schema.md)
- [저장 전략](./references/storage-strategy.md)

## 테스트 체크리스트
- [ ] 게임 시작 시 로그 초기화
- [ ] 블록 사용 횟수 정확히 추적
- [ ] 줄 제거 통계 정확히 기록
- [ ] 게임 종료 시 로그 저장
- [ ] Storage 오류 처리
- [ ] 데이터 검증 통과

## 성능 고려사항
- 게임 중에는 메모리에만 저장
- 게임 종료 시 한 번에 Storage 저장
- 대용량 로그는 주기적으로 정리
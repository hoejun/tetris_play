# 저장 전략

## 1. Storage 구조

### 1.1 키 네이밍 규칙
```
tetris:games:{gameId}      # 개별 게임 로그
tetris:game-list           # 게임 ID 목록
tetris:high-score          # 최고 점수
tetris:summary             # 요약 통계 (선택사항)
```

### 1.2 데이터 구조
```typescript
// tetris:games:g_20260210_143052_a1b2c3
{
  gameId: "g_20260210_143052_a1b2c3",
  timestamp: "2026-02-10T14:30:52Z",
  score: 15420,
  // ... 기타 GameLog 필드
}

// tetris:game-list
[
  "g_20260210_143052_a1b2c3",
  "g_20260210_150000_x9y8z7",
  "g_20260210_160000_p0o9i8"
]

// tetris:high-score
15420
```

## 2. 저장 로직

### 2.1 게임 로그 저장
```typescript
async function saveGameLog(log: GameLog): Promise<boolean> {
  try {
    // 1. 데이터 검증
    const validation = validateGameLog(log)
    if (!validation.valid) {
      console.error('Invalid game log:', validation.errors)
      return false
    }
    
    // 2. 개별 게임 저장
    await window.storage.set(
      `tetris:games:${log.gameId}`,
      JSON.stringify(log)
    )
    
    // 3. 게임 목록 업데이트
    await updateGameList(log.gameId)
    
    // 4. 최고 점수 업데이트
    await updateHighScore(log.score)
    
    // 5. 요약 통계 업데이트 (선택사항)
    await updateSummary(log)
    
    return true
  } catch (error) {
    console.error('Failed to save game log:', error)
    return false
  }
}
```

### 2.2 게임 목록 업데이트
```typescript
async function updateGameList(gameId: string): Promise<void> {
  try {
    const data = await window.storage.get('tetris:game-list')
    const gameList = data ? JSON.parse(data.value) : []
    
    // 중복 방지
    if (!gameList.includes(gameId)) {
      gameList.push(gameId)
      await window.storage.set(
        'tetris:game-list',
        JSON.stringify(gameList)
      )
    }
  } catch (error) {
    // 목록이 없으면 새로 생성
    await window.storage.set(
      'tetris:game-list',
      JSON.stringify([gameId])
    )
  }
}
```

## 3. 로드 로직

### 3.1 모든 게임 로드
```typescript
async function loadAllGames(): Promise<GameLog[]> {
  try {
    // 1. 게임 목록 로드
    const listData = await window.storage.get('tetris:game-list')
    if (!listData) return []
    
    const gameIds: string[] = JSON.parse(listData.value)
    
    // 2. 병렬로 모든 게임 로드
    const games = await Promise.all(
      gameIds.map(async (id) => {
        try {
          const data = await window.storage.get(`tetris:games:${id}`)
          return data ? JSON.parse(data.value) : null
        } catch (error) {
          console.error(`Failed to load game ${id}:`, error)
          return null
        }
      })
    )
    
    // 3. null 제거
    return games.filter(Boolean) as GameLog[]
  } catch (error) {
    console.error('Failed to load games:', error)
    return []
  }
}
```

### 3.2 특정 게임 로드
```typescript
async function loadGame(gameId: string): Promise<GameLog | null> {
  try {
    const data = await window.storage.get(`tetris:games:${gameId}`)
    return data ? JSON.parse(data.value) : null
  } catch (error) {
    console.error(`Failed to load game ${gameId}:`, error)
    return null
  }
}
```

### 3.3 최근 N개 게임 로드
```typescript
async function loadRecentGames(count: number = 10): Promise<GameLog[]> {
  const allGames = await loadAllGames()
  
  return allGames
    .sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )
    .slice(0, count)
}
```

## 4. 삭제 로직

### 4.1 개별 게임 삭제
```typescript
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
    console.error(`Failed to delete game ${gameId}:`, error)
    return false
  }
}
```

### 4.2 오래된 게임 정리
```typescript
async function cleanupOldGames(maxGames: number = 1000): Promise<number> {
  const allGames = await loadAllGames()
  
  if (allGames.length <= maxGames) {
    return 0
  }
  
  // 오래된 순으로 정렬
  const sorted = allGames.sort((a, b) => 
    new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  )
  
  // 초과분 삭제
  const toDelete = sorted.slice(0, allGames.length - maxGames)
  let deleted = 0
  
  for (const game of toDelete) {
    const success = await deleteGame(game.gameId)
    if (success) deleted++
  }
  
  return deleted
}
```

### 4.3 전체 데이터 삭제
```typescript
async function clearAllData(): Promise<boolean> {
  try {
    // 1. 게임 목록 로드
    const listData = await window.storage.get('tetris:game-list')
    if (listData) {
      const gameIds = JSON.parse(listData.value)
      
      // 2. 모든 게임 삭제
      await Promise.all(
        gameIds.map((id: string) => 
          window.storage.delete(`tetris:games:${id}`)
        )
      )
    }
    
    // 3. 메타데이터 삭제
    await window.storage.delete('tetris:game-list')
    await window.storage.delete('tetris:high-score')
    await window.storage.delete('tetris:summary')
    
    return true
  } catch (error) {
    console.error('Failed to clear all data:', error)
    return false
  }
}
```

## 5. 에러 처리

### 5.1 Retry 로직
```typescript
async function saveWithRetry(
  key: string, 
  value: string, 
  maxRetries: number = 3
): Promise<boolean> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      await window.storage.set(key, value)
      return true
    } catch (error) {
      if (i === maxRetries - 1) {
        console.error(`Failed after ${maxRetries} retries:`, error)
        return false
      }
      // 지수 백오프
      await new Promise(resolve => 
        setTimeout(resolve, Math.pow(2, i) * 100)
      )
    }
  }
  return false
}
```

### 5.2 손상된 데이터 복구
```typescript
async function repairGameList(): Promise<void> {
  try {
    // 1. 모든 게임 키 찾기
    const allKeys = await window.storage.list('tetris:games:')
    const gameIds = allKeys.keys.map(key => 
      key.replace('tetris:games:', '')
    )
    
    // 2. 게임 목록 재구성
    await window.storage.set(
      'tetris:game-list',
      JSON.stringify(gameIds)
    )
    
    console.log(`Repaired game list with ${gameIds.length} games`)
  } catch (error) {
    console.error('Failed to repair game list:', error)
  }
}
```

## 6. 용량 관리

### 6.1 저장 용량 계산
```typescript
function estimateStorageSize(games: GameLog[]): number {
  const totalSize = games.reduce((sum, game) => {
    return sum + JSON.stringify(game).length
  }, 0)
  
  // bytes to MB
  return totalSize / (1024 * 1024)
}
```

### 6.2 용량 제한 확인
```typescript
async function checkStorageLimit(): Promise<{
  current: number
  max: number
  available: number
}> {
  const allGames = await loadAllGames()
  const currentMB = estimateStorageSize(allGames)
  const maxMB = 5 // Persistent Storage 기본 제한
  
  return {
    current: currentMB,
    max: maxMB,
    available: maxMB - currentMB
  }
}
```

## 7. 백업 및 Export

### 7.1 JSON Export
```typescript
async function exportToJSON(): Promise<string> {
  const allGames = await loadAllGames()
  return JSON.stringify({
    version: '1.0',
    exportDate: new Date().toISOString(),
    gameCount: allGames.length,
    games: allGames
  }, null, 2)
}
```

### 7.2 Import
```typescript
async function importFromJSON(jsonString: string): Promise<number> {
  try {
    const data = JSON.parse(jsonString)
    let imported = 0
    
    for (const game of data.games) {
      const success = await saveGameLog(game)
      if (success) imported++
    }
    
    return imported
  } catch (error) {
    console.error('Failed to import:', error)
    return 0
  }
}
```

## 8. 성능 최적화

### 8.1 캐싱 전략
```typescript
export function useStorageCache() {
  const cache = new Map<string, GameLog>()
  let cacheExpiry = Date.now() + 5 * 60 * 1000 // 5분
  
  async function getCachedGame(gameId: string): Promise<GameLog | null> {
    // 캐시 만료 확인
    if (Date.now() > cacheExpiry) {
      cache.clear()
      cacheExpiry = Date.now() + 5 * 60 * 1000
    }
    
    // 캐시 확인
    if (cache.has(gameId)) {
      return cache.get(gameId)!
    }
    
    // Storage에서 로드
    const game = await loadGame(gameId)
    if (game) {
      cache.set(gameId, game)
    }
    
    return game
  }
  
  return { getCachedGame }
}
```

### 8.2 배치 저장
```typescript
async function saveBatch(logs: GameLog[]): Promise<number> {
  let saved = 0
  
  for (const log of logs) {
    const success = await saveGameLog(log)
    if (success) saved++
  }
  
  return saved
}
```

## 9. 마이그레이션

### 9.1 버전 관리
```typescript
const STORAGE_VERSION = '1.0'

async function migrateIfNeeded(): Promise<void> {
  const versionData = await window.storage.get('tetris:version')
  const currentVersion = versionData?.value || '0.0'
  
  if (currentVersion < STORAGE_VERSION) {
    await runMigration(currentVersion, STORAGE_VERSION)
    await window.storage.set('tetris:version', STORAGE_VERSION)
  }
}
```
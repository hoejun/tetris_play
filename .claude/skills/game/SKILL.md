# TETRIS-game SKILL

## 목적
클래식 테트리스 게임을 Vue 3로 구현하고, 플레이 데이터를 수집하는 웹 게임을 개발합니다.

## 핵심 기능
- 7종 테트로미노 블록 (I, O, T, S, Z, J, L)
- 블록 회전, 이동, 하드드롭
- 줄 제거 및 점수 계산
- 레벨 시스템 (속도 증가)
- Next/Hold 기능
- 게임 로그 수집

## 기술 스택
- **프레임워크**: Vue 3 (Composition API)
- **렌더링**: HTML5 Canvas API
- **스타일**: Tailwind CSS
- **저장소**: Persistent Storage API
- **타입**: TypeScript (선택사항)

## 프로젝트 구조
```
src/
├── components/
│   ├── TetrisGame.vue        # 메인 게임 컴포넌트
│   ├── GameBoard.vue         # 게임 보드
│   ├── NextBlocks.vue        # Next 블록 표시
│   ├── HoldBlock.vue         # Hold 블록 표시
│   └── ScoreBoard.vue        # 점수판
├── composables/
│   ├── useGameLogic.ts       # 게임 로직
│   ├── useBlockManager.ts    # 블록 관리
│   ├── useGameLog.ts         # 로그 수집
│   └── useKeyboard.ts        # 키보드 입력
├── types/
│   └── game.types.ts         # 타입 정의
└── utils/
    ├── blockTypes.ts         # 블록 형태 정의
    └── constants.ts          # 상수 정의
```

## 핵심 컴포넌트

### 1. TetrisGame.vue (메인)
```vue
<template>
  <div class="tetris-container">
    <div class="game-info">
      <ScoreBoard :score="score" :level="level" :lines="lines" />
      <HoldBlock :block="holdBlock" />
    </div>
    
    <GameBoard 
      :board="board" 
      :currentBlock="currentBlock"
      @game-over="handleGameOver"
    />
    
    <NextBlocks :blocks="nextBlocks" />
  </div>
</template>

<script setup lang="ts">
import { useGameLogic } from '@/composables/useGameLogic'
import { useGameLog } from '@/composables/useGameLog'

const { 
  board, 
  currentBlock, 
  nextBlocks, 
  holdBlock,
  score, 
  level, 
  lines,
  startGame,
  pauseGame
} = useGameLogic()

const { saveLog } = useGameLog()

function handleGameOver() {
  saveLog({
    score: score.value,
    level: level.value,
    lines: lines.value,
    // ... 기타 통계
  })
}
</script>
```

### 2. useGameLogic.ts (핵심 로직)
```typescript
export function useGameLogic() {
  const board = ref<number[][]>(createEmptyBoard())
  const currentBlock = ref<Block | null>(null)
  const nextBlocks = ref<Block[]>([])
  const score = ref(0)
  const level = ref(1)
  const lines = ref(0)
  
  let gameInterval: number | null = null
  
  function startGame() {
    currentBlock.value = generateRandomBlock()
    nextBlocks.value = generateNextBlocks(3)
    gameInterval = setInterval(moveBlockDown, getSpeed())
  }
  
  function moveBlockDown() {
    if (canMoveDown(currentBlock.value)) {
      currentBlock.value.y++
    } else {
      lockBlock()
      clearLines()
      spawnNewBlock()
    }
  }
  
  function lockBlock() {
    // 블록을 보드에 고정
  }
  
  function clearLines() {
    // 완성된 줄 제거 및 점수 계산
  }
  
  return { 
    board, 
    currentBlock, 
    nextBlocks,
    score, 
    level, 
    lines,
    startGame 
  }
}
```

## 개발 단계

### Phase 1: 기본 게임 엔진
1. 게임 보드 생성 (10x20)
2. 블록 타입 정의 (7종)
3. 블록 생성 및 랜덤화
4. 블록 이동 (좌우, 회전, 하강)
5. 충돌 감지

### Phase 2: 게임 로직
1. 블록 고정
2. 줄 제거 감지
3. 점수 계산
4. 레벨 시스템
5. 게임 오버 조건

### Phase 3: UI/UX
1. Canvas 렌더링
2. Next 블록 표시
3. Hold 기능
4. 일시정지/재시작
5. 키보드 컨트롤

### Phase 4: 데이터 수집
1. 게임 통계 추적
2. 로그 생성
3. Storage 저장

## 참고 문서
- [게임 로직 상세](./references/game-logic.md)
- [키보드 컨트롤](./references/controls.md)
- [점수 시스템](./references/scoring-system.md)

## 테스트 체크리스트
- [ ] 블록이 정상적으로 생성되는가?
- [ ] 모든 방향으로 이동 가능한가?
- [ ] 회전이 올바르게 동작하는가?
- [ ] 줄 제거가 정확한가?
- [ ] 점수가 올바르게 계산되는가?
- [ ] 게임 오버 조건이 정확한가?
- [ ] 로그가 올바르게 저장되는가?

## 알려진 이슈 및 해결방법
- **회전 시 벽 충돌**: Wall kick 알고리즘 적용
- **빠른 입력 누락**: 키보드 이벤트 debouncing
- **프레임 드롭**: requestAnimationFrame 사용

## 성능 목표
- 60 FPS 유지
- 입력 지연 < 50ms
- 메모리 사용량 < 50MB
# 점수 시스템 규칙

## 1. 기본 점수 체계

### 1.1 줄 제거 점수
| 줄 수 | 이름 | 기본 점수 | 레벨별 점수 |
|---|---|---|---|
| 1줄 | Single | 100 | 100 × Level |
| 2줄 | Double | 300 | 300 × Level |
| 3줄 | Triple | 500 | 500 × Level |
| 4줄 | Tetris | 800 | 800 × Level |

### 1.2 점수 계산 공식
```typescript
function calculateLineClearScore(linesCleared: number, level: number): number {
  const baseScores = {
    1: 100,
    2: 300,
    3: 500,
    4: 800
  }
  
  return (baseScores[linesCleared] || 0) * level
}
```

## 2. 드롭 보너스

### 2.1 소프트 드롭 (Soft Drop)
- 점수: 1점/칸
- ↓ 키로 블록을 수동으로 내릴 때마다 적용

```typescript
function calculateSoftDropScore(cellsDropped: number): number {
  return cellsDropped * 1
}
```

### 2.2 하드 드롭 (Hard Drop)
- 점수: 2점/칸
- Space 키로 블록을 즉시 바닥까지 내릴 때 적용

```typescript
function calculateHardDropScore(cellsDropped: number): number {
  return cellsDropped * 2
}
```

## 3. 레벨 시스템

### 3.1 레벨업 조건
- 10줄 제거마다 레벨 1 상승
- 최대 레벨: 15 (또는 무제한)

```typescript
function calculateLevel(totalLinesCleared: number): number {
  return Math.floor(totalLinesCleared / 10) + 1
}
```

### 3.2 레벨별 낙하 속도
| 레벨 | 낙하 간격 (ms) | 설명 |
|---|---|---|
| 1 | 1000 | 느림 |
| 2 | 950 | |
| 3 | 900 | |
| 5 | 800 | |
| 8 | 650 | 빠름 |
| 10 | 500 | 매우 빠름 |
| 15+ | 200 | 극한 |

```typescript
function getDropInterval(level: number): number {
  return Math.max(200, 1000 - (level - 1) * 50)
}
```

## 4. 콤보 시스템 (선택사항)

### 4.1 연속 줄 제거
- 블록 고정 없이 연속으로 줄을 제거하면 콤보 카운트 증가
- 콤보 보너스: 50 × Combo × Level

```typescript
let combo = 0

function updateScore(linesCleared: number, level: number) {
  if (linesCleared > 0) {
    combo++
    const baseScore = calculateLineClearScore(linesCleared, level)
    const comboBonus = 50 * combo * level
    score += baseScore + comboBonus
  } else {
    combo = 0
  }
}
```

## 5. 백투백 테트리스 (선택사항)

### 5.1 개념
- Tetris(4줄)를 연속으로 달성하면 보너스
- 보너스: 추가 400 × Level

```typescript
let lastClearWasTetris = false

function updateScoreWithBackToBack(linesCleared: number, level: number) {
  const baseScore = calculateLineClearScore(linesCleared, level)
  let bonus = 0
  
  if (linesCleared === 4) {
    if (lastClearWasTetris) {
      bonus = 400 * level  // Back-to-Back 보너스
    }
    lastClearWasTetris = true
  } else if (linesCleared > 0) {
    lastClearWasTetris = false
  }
  
  score += baseScore + bonus
}
```

## 6. 점수 관리 Composable

### 6.1 useScore.ts
```typescript
import { ref, computed } from 'vue'

export function useScore() {
  const score = ref(0)
  const linesCleared = ref(0)
  const level = computed(() => Math.floor(linesCleared.value / 10) + 1)
  
  function addLineClearScore(lines: number) {
    if (lines === 0) return
    
    const baseScores = { 1: 100, 2: 300, 3: 500, 4: 800 }
    const points = baseScores[lines] * level.value
    
    score.value += points
    linesCleared.value += lines
  }
  
  function addSoftDropScore(cells: number) {
    score.value += cells * 1
  }
  
  function addHardDropScore(cells: number) {
    score.value += cells * 2
  }
  
  function reset() {
    score.value = 0
    linesCleared.value = 0
  }
  
  return {
    score,
    linesCleared,
    level,
    addLineClearScore,
    addSoftDropScore,
    addHardDropScore,
    reset
  }
}
```

### 6.2 사용 예시
```typescript
// TetrisGame.vue
const { 
  score, 
  linesCleared, 
  level,
  addLineClearScore,
  addHardDropScore
} = useScore()

function onHardDrop(cellsDropped: number) {
  addHardDropScore(cellsDropped)
  lockBlock()
}

function onLinesCleared(count: number) {
  addLineClearScore(count)
}
```

## 7. 점수 표시 UI

### 7.1 ScoreBoard 컴포넌트
```vue
<template>
  <div class="score-board">
    <div class="score-item">
      <div class="label">점수</div>
      <div class="value">{{ formattedScore }}</div>
    </div>
    
    <div class="score-item">
      <div class="label">줄</div>
      <div class="value">{{ lines }}</div>
    </div>
    
    <div class="score-item">
      <div class="label">레벨</div>
      <div class="value">{{ level }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  score: number
  lines: number
  level: number
}>()

const formattedScore = computed(() => {
  return props.score.toLocaleString()
})
</script>

<style scoped>
.score-board {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1rem;
  background: #1a1a1a;
  border-radius: 8px;
}

.score-item {
  display: flex;
  justify-content: space-between;
}

.label {
  color: #888;
  font-size: 0.875rem;
}

.value {
  color: #fff;
  font-size: 1.5rem;
  font-weight: bold;
  font-family: monospace;
}
</style>
```

## 8. 로그 데이터 수집

### 8.1 점수 관련 통계
```typescript
interface ScoreLog {
  finalScore: number
  totalLines: number
  finalLevel: number
  lineClears: {
    single: number
    double: number
    triple: number
    tetris: number
  }
  softDropScore: number
  hardDropScore: number
}
```

### 8.2 통계 수집
```typescript
export function useScoreLog() {
  const scoreLog = reactive<ScoreLog>({
    finalScore: 0,
    totalLines: 0,
    finalLevel: 1,
    lineClears: { single: 0, double: 0, triple: 0, tetris: 0 },
    softDropScore: 0,
    hardDropScore: 0
  })
  
  function recordLineClear(count: number) {
    const types = ['', 'single', 'double', 'triple', 'tetris']
    if (count > 0 && count <= 4) {
      scoreLog.lineClears[types[count]]++
    }
  }
  
  return { scoreLog, recordLineClear }
}
```

## 9. 하이스코어 시스템

### 9.1 최고 점수 저장
```typescript
export function useHighScore() {
  const highScore = ref(0)
  
  async function loadHighScore() {
    try {
      const data = await window.storage.get('tetris:high-score')
      if (data) {
        highScore.value = parseInt(data.value)
      }
    } catch (error) {
      console.error('Failed to load high score:', error)
    }
  }
  
  async function updateHighScore(score: number) {
    if (score > highScore.value) {
      highScore.value = score
      await window.storage.set('tetris:high-score', score.toString())
      return true  // 신기록!
    }
    return false
  }
  
  return { highScore, loadHighScore, updateHighScore }
}
```

## 10. 점수 애니메이션

### 10.1 점수 증가 효과
```vue
<template>
  <div class="score-display">
    <transition name="score-pop">
      <div v-if="showBonus" class="bonus-score">
        +{{ bonusPoints }}
      </div>
    </transition>
    <div class="current-score">{{ animatedScore }}</div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useScore } from '@/composables/useScore'

const { score } = useScore()
const animatedScore = ref(0)
const showBonus = ref(false)
const bonusPoints = ref(0)

watch(score, (newScore, oldScore) => {
  const diff = newScore - oldScore
  if (diff > 0) {
    bonusPoints.value = diff
    showBonus.value = true
    
    // 애니메이션
    const duration = 500
    const steps = 30
    const increment = diff / steps
    
    let current = oldScore
    const interval = setInterval(() => {
      current += increment
      if (current >= newScore) {
        animatedScore.value = newScore
        clearInterval(interval)
      } else {
        animatedScore.value = Math.floor(current)
      }
    }, duration / steps)
    
    setTimeout(() => {
      showBonus.value = false
    }, 1000)
  }
})
</script>

<style scoped>
.score-pop-enter-active {
  animation: pop 0.5s ease-out;
}

@keyframes pop {
  0% { transform: translateY(0) scale(1); opacity: 1; }
  50% { transform: translateY(-20px) scale(1.2); }
  100% { transform: translateY(-40px) scale(1); opacity: 0; }
}
</style>
```
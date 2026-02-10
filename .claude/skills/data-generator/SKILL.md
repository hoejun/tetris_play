# TETRIS-data-generator SKILL

## 목적
테스트 및 어드민 대시보드 개발을 위해 실제와 유사한 더미 데이터를 생성합니다.

## 핵심 기능
- 실제 패턴을 반영한 게임 로그 생성
- 다양한 실력 레벨 시뮬레이션
- 시간대/요일별 분포 적용
- 대량 데이터 생성

## 기술 스택
- **프레임워크**: Vue 3 Composition API
- **랜덤 생성**: Math.random() + 통계 분포
- **타입**: TypeScript
- **저장소**: Persistent Storage API

## 프로젝트 구조
```
src/
├── utils/
│   ├── dataGenerator.ts      # 메인 생성기
│   ├── distributions.ts      # 통계 분포 함수
│   └── patterns.ts           # 패턴 정의
└── views/
    └── DataGeneratorView.vue # 생성기 UI
```

## 핵심 함수

### 1. 메인 생성기
```typescript
export function generateGameLog(options: GeneratorOptions = {}): GameLog {
  const {
    skillLevel = 'medium',  // 'beginner' | 'medium' | 'expert'
    timestamp = new Date(),
    baseScore = null
  } = options
  
  const gameId = generateGameId()
  const score = baseScore || generateScore(skillLevel)
  const level = calculateLevel(score, skillLevel)
  const linesCleared = calculateLines(score, level)
  const playTime = calculatePlayTime(score, skillLevel)
  
  const blockStats = generateBlockStats(linesCleared)
  const lineClears = generateLineClears(linesCleared, skillLevel)
  const gameOverReason = Math.random() > 0.9 ? 'quit' : 'stack_overflow'
  const finalBoardHeight = generateBoardHeight(skillLevel)
  
  return {
    gameId,
    timestamp: timestamp.toISOString(),
    score,
    level,
    linesCleared,
    playTime,
    blockStats,
    lineClears,
    totalMoves: Math.floor(linesCleared * 10 + gaussianRandom() * 50),
    rotations: Math.floor(linesCleared * 5 + gaussianRandom() * 30),
    hardDrops: Math.floor(linesCleared * 0.7 + gaussianRandom() * 20),
    holdUsed: Math.floor(linesCleared * 0.3 + gaussianRandom() * 10),
    gameOverReason,
    finalBoardHeight,
    hourOfDay: timestamp.getHours(),
    dayOfWeek: timestamp.getDay()
  }
}
```

### 2. 점수 생성
```typescript
function generateScore(skillLevel: SkillLevel): number {
  const distributions = {
    beginner: { mean: 1500, stdDev: 500, min: 200, max: 5000 },
    medium: { mean: 8000, stdDev: 3000, min: 2000, max: 20000 },
    expert: { mean: 18000, stdDev: 5000, min: 8000, max: 50000 }
  }
  
  const { mean, stdDev, min, max } = distributions[skillLevel]
  let score = Math.floor(gaussianRandom(mean, stdDev))
  score = Math.max(min, Math.min(max, score))
  
  return score
}
```

### 3. 가우시안 랜덤
```typescript
function gaussianRandom(mean: number = 0, stdDev: number = 1): number {
  // Box-Muller transform
  let u = 0, v = 0
  while (u === 0) u = Math.random()
  while (v === 0) v = Math.random()
  
  const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v)
  return z * stdDev + mean
}
```

### 4. 시간대별 분포
```typescript
function generateTimestamp(): Date {
  const now = new Date()
  const daysAgo = Math.floor(Math.random() * 30)  // 최근 30일
  
  // 시간대별 가중치 (저녁에 더 많이 플레이)
  const hourWeights = [
    1, 1, 1, 1, 1, 2,  // 0-5시
    3, 4, 5, 6, 5, 4,  // 6-11시
    3, 2, 2, 3, 4, 6,  // 12-17시
    8, 10, 9, 7, 4, 2  // 18-23시
  ]
  
  const hour = weightedRandom(hourWeights)
  const date = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000)
  date.setHours(hour, Math.floor(Math.random() * 60), Math.floor(Math.random() * 60))
  
  return date
}
```

### 5. 대량 생성
```typescript
export function generateBulkData(count: number): GameLog[] {
  const skillDistribution = {
    beginner: 0.3,
    medium: 0.5,
    expert: 0.2
  }
  
  const games: GameLog[] = []
  
  for (let i = 0; i < count; i++) {
    const rand = Math.random()
    let skillLevel: SkillLevel
    
    if (rand < skillDistribution.beginner) {
      skillLevel = 'beginner'
    } else if (rand < skillDistribution.beginner + skillDistribution.medium) {
      skillLevel = 'medium'
    } else {
      skillLevel = 'expert'
    }
    
    games.push(generateGameLog({
      skillLevel,
      timestamp: generateTimestamp()
    }))
  }
  
  return games.sort((a, b) => 
    new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  )
}
```

## 생성기 UI

### DataGeneratorView.vue
```vue
<template>
  <div class="data-generator">
    <h2>테스트 데이터 생성기</h2>
    
    <div class="form">
      <div class="field">
        <label>생성할 게임 수:</label>
        <input v-model.number="count" type="number" min="1" max="1000" />
      </div>
      
      <div class="field">
        <label>실력 레벨:</label>
        <select v-model="skillLevel">
          <option value="beginner">초보</option>
          <option value="medium">중급</option>
          <option value="expert">고급</option>
          <option value="mixed">혼합</option>
        </select>
      </div>
      
      <button @click="generate" :disabled="generating">
        {{ generating ? '생성 중...' : '데이터 생성' }}
      </button>
    </div>
    
    <div v-if="result" class="result">
      <p>{{ result.count }}개 게임 생성 완료!</p>
      <button @click="clearAll">모두 삭제</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { generateBulkData } from '@/utils/dataGenerator'
import { useStorage } from '@/composables/useStorage'

const count = ref(100)
const skillLevel = ref('mixed')
const generating = ref(false)
const result = ref<{ count: number } | null>(null)

const { saveGameLog } = useStorage()

async function generate() {
  generating.value = true
  result.value = null
  
  try {
    const games = generateBulkData(count.value)
    
    for (const game of games) {
      await saveGameLog(game)
    }
    
    result.value = { count: games.length }
  } catch (error) {
    console.error('Failed to generate data:', error)
  } finally {
    generating.value = false
  }
}

async function clearAll() {
  if (confirm('정말 모든 데이터를 삭제하시겠습니까?')) {
    // 삭제 로직
  }
}
</script>
```

## 참고 문서
- [실제 패턴](./references/realistic-patterns.md)
- [분포 규칙](./references/distribution-rules.md)

## 테스트 체크리스트
- [ ] 점수 분포가 자연스러운가?
- [ ] 시간대별 분포가 현실적인가?
- [ ] 실력별 차이가 명확한가?
- [ ] 블록 사용이 균등한가?
- [ ] 대량 생성 시 성능 문제 없는가?
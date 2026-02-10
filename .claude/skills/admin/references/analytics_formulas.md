# 분석 공식

## 1. 기본 통계

### 1.1 평균 점수
```typescript
const avgScore = _.meanBy(games, 'score')
```

### 1.2 중앙값 점수
```typescript
const medianScore = computed(() => {
  const sorted = [...games.value].sort((a, b) => a.score - b.score)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0
    ? (sorted[mid - 1].score + sorted[mid].score) / 2
    : sorted[mid].score
})
```

### 1.3 표준편차
```typescript
const scoreStdDev = computed(() => {
  const mean = avgScore.value
  const variance = games.value.reduce((sum, g) => 
    sum + Math.pow(g.score - mean, 2), 0
  ) / games.value.length
  
  return Math.sqrt(variance)
})
```

## 2. 효율성 지표

### 2.1 점수 효율 (점수/초)
```typescript
const avgScorePerSecond = computed(() => 
  _.meanBy(games.value, g => g.score / g.playTime)
)
```

### 2.2 줄 효율 (줄/분)
```typescript
const avgLinesPerMinute = computed(() => 
  _.meanBy(games.value, g => (g.linesCleared / g.playTime) * 60)
)
```

### 2.3 블록 효율 (점수/블록)
```typescript
function getScorePerBlock(game: GameLog): number {
  const totalBlocks = Object.values(game.blockStats).reduce((a, b) => a + b, 0)
  return game.score / totalBlocks
}

const avgScorePerBlock = computed(() => 
  _.meanBy(games.value, getScorePerBlock)
)
```

## 3. 실력 지표

### 3.1 테트리스 달성률
```typescript
const tetrisRate = computed(() => {
  const totalTetris = _.sumBy(games.value, g => g.lineClears.tetris)
  const totalLineClears = _.sumBy(games.value, g => 
    g.lineClears.single + g.lineClears.double + 
    g.lineClears.triple + g.lineClears.tetris
  )
  
  return totalLineClears > 0 
    ? (totalTetris / totalLineClears) * 100 
    : 0
})
```

### 3.2 평균 도달 레벨
```typescript
const avgLevel = _.meanBy(games.value, 'level')
```

### 3.3 생존 시간 (레벨당)
```typescript
const avgSurvivalTimePerLevel = computed(() => {
  return _.meanBy(games.value, g => g.playTime / g.level)
})
```

## 4. 플레이 패턴 분석

### 4.1 조작 빈도 (조작/초)
```typescript
function getActionsPerSecond(game: GameLog): number {
  const totalActions = game.totalMoves + game.rotations + game.hardDrops
  return totalActions / game.playTime
}

const avgActionsPerSecond = computed(() => 
  _.meanBy(games.value, getActionsPerSecond)
)
```

### 4.2 Hold 사용률
```typescript
const holdUsageRate = computed(() => {
  const totalBlocks = _.sumBy(games.value, g => 
    Object.values(g.blockStats).reduce((a, b) => a + b, 0)
  )
  const totalHolds = _.sumBy(games.value, 'holdUsed')
  
  return totalBlocks > 0 
    ? (totalHolds / totalBlocks) * 100 
    : 0
})
```

### 4.3 하드 드롭 사용률
```typescript
const hardDropRate = computed(() => {
  const totalBlocks = _.sumBy(games.value, g => 
    Object.values(g.blockStats).reduce((a, b) => a + b, 0)
  )
  const totalHardDrops = _.sumBy(games.value, 'hardDrops')
  
  return totalBlocks > 0 
    ? (totalHardDrops / totalBlocks) * 100 
    : 0
})
```

## 5. 난이도 분석

### 5.1 게임 난이도 점수
```typescript
function getDifficultyScore(game: GameLog): number {
  return game.level * 10 + game.linesCleared * 2 + game.playTime / 10
}

const avgDifficulty = computed(() => 
  _.meanBy(games.value, getDifficultyScore)
)
```

### 5.2 최종 보드 위험도
```typescript
const avgFinalHeight = _.meanBy(games.value, 'finalBoardHeight')
```

## 6. 시간대별 분석

### 6.1 피크 타임
```typescript
const peakHour = computed(() => {
  const hourly = _.groupBy(games.value, 'hourOfDay')
  const counts = Object.entries(hourly).map(([hour, games]) => ({
    hour: parseInt(hour),
    count: games.length
  }))
  
  return _.maxBy(counts, 'count')?.hour || 0
})
```

### 6.2 시간대별 평균 점수
```typescript
const scoreByHour = computed(() => {
  return _.chain(games.value)
    .groupBy('hourOfDay')
    .map((games, hour) => ({
      hour: parseInt(hour),
      avgScore: _.meanBy(games, 'score')
    }))
    .sortBy('hour')
    .value()
})
```

## 7. 성장 추이

### 7.1 최근 N게임 평균
```typescript
function getRecentAverage(n: number = 10): number {
  const recent = games.value
    .sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )
    .slice(0, n)
  
  return _.meanBy(recent, 'score')
}
```

### 7.2 성장률
```typescript
const growthRate = computed(() => {
  const firstHalf = games.value.slice(0, games.value.length / 2)
  const secondHalf = games.value.slice(games.value.length / 2)
  
  const firstAvg = _.meanBy(firstHalf, 'score')
  const secondAvg = _.meanBy(secondHalf, 'score')
  
  return firstAvg > 0 
    ? ((secondAvg - firstAvg) / firstAvg) * 100 
    : 0
})
```

## 8. 블록 선호도

### 8.1 가장 많이 사용한 블록
```typescript
const mostUsedBlock = computed(() => {
  const totals = { I: 0, O: 0, T: 0, S: 0, Z: 0, J: 0, L: 0 }
  
  games.value.forEach(game => {
    Object.keys(totals).forEach(block => {
      totals[block] += game.blockStats[block] || 0
    })
  })
  
  return Object.entries(totals)
    .sort((a, b) => b[1] - a[1])[0][0]
})
```

### 8.2 블록별 효율
```typescript
const blockEfficiency = computed(() => {
  const blockScores = { I: [], O: [], T: [], S: [], Z: [], J: [], L: [] }
  
  games.value.forEach(game => {
    const scorePerBlock = game.score / 
      Object.values(game.blockStats).reduce((a, b) => a + b, 0)
    
    Object.keys(blockScores).forEach(block => {
      const weight = game.blockStats[block] / 
        Object.values(game.blockStats).reduce((a, b) => a + b, 0)
      blockScores[block].push(scorePerBlock * weight)
    })
  })
  
  return Object.entries(blockScores).map(([block, scores]) => ({
    block,
    avgEfficiency: _.mean(scores)
  }))
})
```

## 9. 종합 실력 점수

### 9.1 스킬 레이팅
```typescript
function calculateSkillRating(game: GameLog): number {
  const scoreWeight = 0.3
  const levelWeight = 0.2
  const linesWeight = 0.2
  const efficiencyWeight = 0.15
  const tetrisWeight = 0.15
  
  const normalizedScore = Math.min(game.score / 20000, 1)
  const normalizedLevel = Math.min(game.level / 15, 1)
  const normalizedLines = Math.min(game.linesCleared / 50, 1)
  const efficiency = game.score / game.playTime / 100
  const tetrisRate = game.lineClears.tetris / 
    (game.lineClears.single + game.lineClears.double + 
     game.lineClears.triple + game.lineClears.tetris || 1)
  
  return (
    normalizedScore * scoreWeight +
    normalizedLevel * levelWeight +
    normalizedLines * linesWeight +
    Math.min(efficiency, 1) * efficiencyWeight +
    tetrisRate * tetrisWeight
  ) * 100
}

const avgSkillRating = computed(() => 
  _.meanBy(games.value, calculateSkillRating)
)
```
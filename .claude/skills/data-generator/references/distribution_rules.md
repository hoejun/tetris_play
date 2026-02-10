# 통계 분포 규칙

## 1. 정규 분포 (Normal Distribution)

### 1.1 가우시안 랜덤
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

### 1.2 적용 예시: 점수 분포
```typescript
// 중급자의 점수는 평균 8000, 표준편차 3000인 정규분포
const score = Math.max(0, gaussianRandom(8000, 3000))
```

## 2. 가중치 랜덤 (Weighted Random)

### 2.1 기본 구현
```typescript
function weightedRandom(weights: number[]): number {
  const total = weights.reduce((sum, w) => sum + w, 0)
  let random = Math.random() * total
  
  for (let i = 0; i < weights.length; i++) {
    random -= weights[i]
    if (random <= 0) {
      return i
    }
  }
  
  return weights.length - 1
}
```

### 2.2 적용 예시: 시간대 선택
```typescript
const hourWeights = [
  1, 1, 1, 1, 1, 2,  // 0-5시
  3, 4, 5, 6, 5, 4,  // 6-11시
  3, 2, 2, 3, 4, 6,  // 12-17시
  8, 10, 9, 7, 4, 2  // 18-23시
]

const hour = weightedRandom(hourWeights)
```

## 3. 범위 제한 (Clamping)

### 3.1 최소/최대 제한
```typescript
function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}
```

### 3.2 적용 예시
```typescript
// 점수는 0 이상, 50000 이하
const score = clamp(gaussianRandom(8000, 3000), 0, 50000)
```

## 4. 다항 분포 (Multinomial Distribution)

### 4.1 구현
```typescript
function multinomial(probabilities: Record<string, number>): string {
  const rand = Math.random()
  let cumulative = 0
  
  for (const [key, prob] of Object.entries(probabilities)) {
    cumulative += prob
    if (rand <= cumulative) {
      return key
    }
  }
  
  return Object.keys(probabilities)[0]
}
```

### 4.2 적용 예시: 실력 레벨 선택
```typescript
const skillLevel = multinomial({
  beginner: 0.3,
  medium: 0.5,
  expert: 0.2
})
```

## 5. 포아송 분포 (Poisson Distribution)

### 5.1 구현
```typescript
function poissonRandom(lambda: number): number {
  let L = Math.exp(-lambda)
  let k = 0
  let p = 1
  
  do {
    k++
    p *= Math.random()
  } while (p > L)
  
  return k - 1
}
```

### 5.2 적용 예시: 하루 플레이 횟수
```typescript
// 평균 하루 5게임
const gamesPerDay = poissonRandom(5)
```

## 6. 지수 분포 (Exponential Distribution)

### 6.1 구현
```typescript
function exponentialRandom(lambda: number): number {
  return -Math.log(Math.random()) / lambda
}
```

### 6.2 적용 예시: 게임 간 시간 간격
```typescript
// 평균 1시간마다 게임 (lambda = 1/60분)
const minutesBetween = exponentialRandom(1/60)
```

## 7. 베타 분포 (Beta Distribution)

### 7.1 간단한 근사 구현
```typescript
function betaRandom(alpha: number, beta: number): number {
  // 감마 분포를 이용한 베타 분포 근사
  const x = gammaRandom(alpha, 1)
  const y = gammaRandom(beta, 1)
  return x / (x + y)
}

function gammaRandom(shape: number, scale: number): number {
  // 간단한 감마 분포 근사 (shape가 큰 경우)
  if (shape >= 1) {
    const d = shape - 1/3
    const c = 1 / Math.sqrt(9 * d)
    
    while (true) {
      let x, v
      do {
        x = gaussianRandom(0, 1)
        v = 1 + c * x
      } while (v <= 0)
      
      v = v * v * v
      const u = Math.random()
      
      if (u < 1 - 0.0331 * x * x * x * x) {
        return d * v * scale
      }
      
      if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) {
        return d * v * scale
      }
    }
  }
  
  return 0
}
```

### 7.2 적용 예시: 승률/성공률
```typescript
// 0-1 사이 값, 중간값 주변에 집중
const successRate = betaRandom(5, 5)
```

## 8. 상관관계 적용

### 8.1 점수-레벨 상관관계
```typescript
function generateCorrelatedLevel(score: number, correlation: number = 0.8): number {
  // 점수에서 예상되는 레벨
  const expectedLevel = Math.floor(score / 2000) + 1
  
  // 상관계수를 반영한 변동
  const noise = gaussianRandom(0, expectedLevel * (1 - correlation))
  
  return Math.max(1, Math.floor(expectedLevel + noise))
}
```

### 8.2 점수-플레이타임 상관관계
```typescript
function generateCorrelatedPlayTime(score: number, skillLevel: string): number {
  const baseSpeed = {
    beginner: 15,   // 점수/초
    medium: 30,
    expert: 50
  }[skillLevel]
  
  const expectedTime = score / baseSpeed
  const variance = expectedTime * 0.3
  
  return Math.max(30, Math.floor(gaussianRandom(expectedTime, variance)))
}
```

## 9. 실전 조합 예시

### 9.1 완전한 게임 로그 생성
```typescript
function generateRealisticGame(): GameLog {
  // 1. 실력 레벨 선택 (다항 분포)
  const skillLevel = multinomial({
    beginner: 0.3,
    medium: 0.5,
    expert: 0.2
  })
  
  // 2. 점수 생성 (정규 분포)
  const scoreParams = {
    beginner: { mean: 1500, stdDev: 500 },
    medium: { mean: 8000, stdDev: 3000 },
    expert: { mean: 18000, stdDev: 5000 }
  }[skillLevel]
  
  const score = clamp(
    gaussianRandom(scoreParams.mean, scoreParams.stdDev),
    200,
    50000
  )
  
  // 3. 상관관계 적용하여 레벨 생성
  const level = generateCorrelatedLevel(score, 0.8)
  
  // 4. 줄 수 계산
  const linesCleared = Math.floor(level * 10 + gaussianRandom(0, 5))
  
  // 5. 플레이 타임 생성
  const playTime = generateCorrelatedPlayTime(score, skillLevel)
  
  // 6. 시간대 선택 (가중치 랜덤)
  const hour = weightedRandom([
    1, 1, 1, 1, 1, 2, 3, 4, 5, 6, 5, 4,
    3, 2, 2, 3, 4, 6, 8, 10, 9, 7, 4, 2
  ])
  
  return {
    gameId: generateGameId(),
    timestamp: generateTimestamp(hour),
    score,
    level,
    linesCleared,
    playTime,
    // ... 나머지 필드
  }
}
```

## 10. 데이터 검증

### 10.1 분포 검증
```typescript
function validateDistribution(games: GameLog[]): ValidationResult {
  const scores = games.map(g => g.score)
  
  // 평균
  const mean = scores.reduce((a, b) => a + b, 0) / scores.length
  
  // 표준편차
  const variance = scores.reduce((sum, s) => sum + Math.pow(s - mean, 2), 0) / scores.length
  const stdDev = Math.sqrt(variance)
  
  // 중앙값
  const sorted = [...scores].sort((a, b) => a - b)
  const median = sorted[Math.floor(sorted.length / 2)]
  
  return {
    mean,
    stdDev,
    median,
    min: Math.min(...scores),
    max: Math.max(...scores)
  }
}
```

### 10.2 상관관계 검증
```typescript
function calculateCorrelation(x: number[], y: number[]): number {
  const n = x.length
  const meanX = x.reduce((a, b) => a + b, 0) / n
  const meanY = y.reduce((a, b) => a + b, 0) / n
  
  let numerator = 0
  let denomX = 0
  let denomY = 0
  
  for (let i = 0; i < n; i++) {
    const dx = x[i] - meanX
    const dy = y[i] - meanY
    numerator += dx * dy
    denomX += dx * dx
    denomY += dy * dy
  }
  
  return numerator / Math.sqrt(denomX * denomY)
}

// 사용 예시
const scores = games.map(g => g.score)
const levels = games.map(g => g.level)
const correlation = calculateCorrelation(scores, levels)
console.log(`점수-레벨 상관계수: ${correlation.toFixed(2)}`)
```
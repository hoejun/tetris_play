# 실제 같은 데이터 패턴

## 1. 실력별 특성

### 1.1 초보자 패턴
```typescript
const beginnerPattern = {
  // 점수 범위
  scoreRange: { min: 200, max: 5000, avg: 1500 },
  
  // 레벨 도달
  typicalLevel: 2,  // 보통 레벨 2까지
  maxLevel: 5,
  
  // 플레이 시간
  playTimeRange: { min: 60, max: 300, avg: 120 },
  
  // 줄 제거 방식
  lineClearPattern: {
    single: 0.6,    // 60% 싱글
    double: 0.25,   // 25% 더블
    triple: 0.10,   // 10% 트리플
    tetris: 0.05    // 5% 테트리스
  },
  
  // Hold 사용률
  holdUsageRate: 0.1,  // 10% 정도만 사용
  
  // 하드 드롭 사용률
  hardDropRate: 0.3,   // 30% 정도
  
  // 최종 보드 높이
  finalBoardHeight: { min: 15, max: 20, avg: 18 }
}
```

### 1.2 중급자 패턴
```typescript
const mediumPattern = {
  scoreRange: { min: 2000, max: 20000, avg: 8000 },
  typicalLevel: 7,
  maxLevel: 12,
  playTimeRange: { min: 120, max: 600, avg: 300 },
  
  lineClearPattern: {
    single: 0.35,
    double: 0.35,
    triple: 0.20,
    tetris: 0.10
  },
  
  holdUsageRate: 0.35,
  hardDropRate: 0.60,
  finalBoardHeight: { min: 10, max: 19, avg: 14 }
}
```

### 1.3 고급자 패턴
```typescript
const expertPattern = {
  scoreRange: { min: 8000, max: 50000, avg: 18000 },
  typicalLevel: 12,
  maxLevel: 20,
  playTimeRange: { min: 300, max: 1200, avg: 600 },
  
  lineClearPattern: {
    single: 0.15,
    double: 0.25,
    triple: 0.30,
    tetris: 0.30    // 테트리스 30%!
  },
  
  holdUsageRate: 0.60,
  hardDropRate: 0.90,
  finalBoardHeight: { min: 5, max: 16, avg: 10 }
}
```

## 2. 시간대별 패턴

### 2.1 플레이 시간대 분포
```typescript
const hourlyDistribution = {
  // 새벽 (0-5시): 적음
  0: 0.5, 1: 0.3, 2: 0.2, 3: 0.2, 4: 0.3, 5: 0.8,
  
  // 오전 (6-11시): 증가
  6: 1.5, 7: 2.0, 8: 2.5, 9: 3.0, 10: 2.5, 11: 2.0,
  
  // 오후 (12-17시): 중간
  12: 1.5, 13: 1.0, 14: 1.0, 15: 1.5, 16: 2.0, 17: 3.0,
  
  // 저녁 (18-23시): 피크
  18: 4.0, 19: 5.0, 20: 5.0, 21: 4.5, 22: 3.0, 23: 1.5
}
```

### 2.2 요일별 패턴
```typescript
const weekdayDistribution = {
  0: 1.2,  // 일요일
  1: 0.8,  // 월요일
  2: 0.7,  // 화요일
  3: 0.7,  // 수요일
  4: 0.8,  // 목요일
  5: 1.0,  // 금요일
  6: 1.3   // 토요일
}
```

## 3. 점수-레벨 상관관계

```typescript
function generateLevel(score: number, skillLevel: SkillLevel): number {
  const baseLevel = Math.floor(score / 2000) + 1
  
  // 실력에 따른 변동성
  const variance = {
    beginner: 0.3,   // 점수 대비 레벨 낮음
    medium: 0.5,
    expert: 0.7      // 점수 대비 레벨 높음
  }[skillLevel]
  
  return Math.max(1, Math.floor(baseLevel * variance))
}
```

## 4. 블록 사용 패턴

### 4.1 균등 분포 (7-Bag 알고리즘 반영)
```typescript
function generateBlockStats(totalBlocks: number): BlockStats {
  // 7개 블록이 균등하게 나옴
  const base = Math.floor(totalBlocks / 7)
  const remainder = totalBlocks % 7
  
  const blocks = ['I', 'O', 'T', 'S', 'Z', 'J', 'L']
  const stats: BlockStats = { I: base, O: base, T: base, S: base, Z: base, J: base, L: base }
  
  // 나머지를 랜덤하게 배분
  for (let i = 0; i < remainder; i++) {
    const randomBlock = blocks[Math.floor(Math.random() * 7)]
    stats[randomBlock]++
  }
  
  return stats
}
```

## 5. 플레이 시간 계산

```typescript
function calculatePlayTime(score: number, skillLevel: SkillLevel): number {
  // 점수당 시간 (실력이 좋을수록 빠름)
  const timePerScore = {
    beginner: 0.15,   // 느림
    medium: 0.08,
    expert: 0.04      // 빠름
  }[skillLevel]
  
  const baseTime = score * timePerScore
  const variance = gaussianRandom(0, baseTime * 0.2)
  
  return Math.max(30, Math.floor(baseTime + variance))
}
```

## 6. 줄 제거 패턴

```typescript
function generateLineClears(
  totalLines: number, 
  skillLevel: SkillLevel
): LineClearStats {
  const pattern = {
    beginner: { single: 0.6, double: 0.25, triple: 0.10, tetris: 0.05 },
    medium: { single: 0.35, double: 0.35, triple: 0.20, tetris: 0.10 },
    expert: { single: 0.15, double: 0.25, triple: 0.30, tetris: 0.30 }
  }[skillLevel]
  
  // 역계산 (줄 수에서 클리어 횟수 계산)
  let remaining = totalLines
  const tetris = Math.floor(totalLines * pattern.tetris / 4)
  remaining -= tetris * 4
  
  const triple = Math.floor(remaining * pattern.triple / 3)
  remaining -= triple * 3
  
  const double = Math.floor(remaining * pattern.double / 2)
  remaining -= double * 2
  
  const single = remaining
  
  return { single, double, triple, tetris }
}
```

## 7. 게임 오버 원인

```typescript
function generateGameOverReason(score: number): GameOverReason {
  // 점수가 낮을수록 포기 확률 높음
  const quitProbability = Math.max(0.05, 0.3 - (score / 10000) * 0.25)
  
  return Math.random() < quitProbability 
    ? 'quit' 
    : 'stack_overflow'
}
```

## 8. 최종 보드 높이

```typescript
function generateBoardHeight(skillLevel: SkillLevel, gameOverReason: GameOverReason): number {
  if (gameOverReason === 'quit') {
    // 포기한 경우 낮은 높이 가능
    return Math.floor(Math.random() * 20)
  }
  
  // stack_overflow인 경우
  const heightRanges = {
    beginner: { min: 15, max: 20 },
    medium: { min: 10, max: 19 },
    expert: { min: 5, max: 16 }
  }[skillLevel]
  
  return Math.floor(
    Math.random() * (heightRanges.max - heightRanges.min + 1) + heightRanges.min
  )
}
```
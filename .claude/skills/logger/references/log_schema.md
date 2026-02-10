# 로그 데이터 구조

## 1. GameLog 인터페이스

```typescript
interface GameLog {
  // 식별 정보
  gameId: string              // 형식: "g_YYYYMMDD_HHMMSS_random"
  timestamp: string           // ISO 8601: "2026-02-10T14:30:52Z"
  
  // 게임 결과
  score: number               // 최종 점수
  level: number               // 도달 레벨 (1~)
  linesCleared: number        // 총 제거 줄 수
  playTime: number            // 플레이 시간 (초 단위)
  
  // 블록 통계
  blockStats: BlockStats      // 블록별 사용 횟수
  
  // 줄 제거 통계
  lineClears: LineClearStats  // 제거 방식별 횟수
  
  // 플레이 패턴
  totalMoves: number          // 총 이동 횟수 (좌우)
  rotations: number           // 총 회전 횟수
  hardDrops: number           // 하드 드롭 사용 횟수
  holdUsed: number            // Hold 기능 사용 횟수
  
  // 게임 오버
  gameOverReason: GameOverReason
  finalBoardHeight: number    // 최종 블록 높이 (0-20)
  
  // 시간 분석
  hourOfDay: number           // 0-23
  dayOfWeek: number           // 0(일요일)-6(토요일)
}

interface BlockStats {
  I: number
  O: number
  T: number
  S: number
  Z: number
  J: number
  L: number
}

interface LineClearStats {
  single: number    // 1줄
  double: number    // 2줄
  triple: number    // 3줄
  tetris: number    // 4줄
}

type GameOverReason = 'stack_overflow' | 'quit'
```

## 2. 게임 ID 생성

### 2.1 형식
```
g_YYYYMMDD_HHMMSS_random
예: g_20260210_143052_a1b2c3
```

### 2.2 구현
```typescript
export function generateGameId(): string {
  const now = new Date()
  
  const date = now.toISOString()
    .split('T')[0]
    .replace(/-/g, '')
  
  const time = now.toISOString()
    .split('T')[1]
    .split('.')[0]
    .replace(/:/g, '')
  
  const random = Math.random()
    .toString(36)
    .substring(2, 8)
  
  return `g_${date}_${time}_${random}`
}
```

## 3. 데이터 수집 시점

### 3.1 게임 시작
```typescript
{
  gameId: generateGameId(),
  timestamp: new Date().toISOString(),
  score: 0,
  level: 1,
  linesCleared: 0,
  playTime: 0,  // 타이머 시작
  blockStats: { I: 0, O: 0, T: 0, S: 0, Z: 0, J: 0, L: 0 },
  lineClears: { single: 0, double: 0, triple: 0, tetris: 0 },
  totalMoves: 0,
  rotations: 0,
  hardDrops: 0,
  holdUsed: 0,
  gameOverReason: '',
  finalBoardHeight: 0,
  hourOfDay: new Date().getHours(),
  dayOfWeek: new Date().getDay()
}
```

### 3.2 게임 진행 중
```typescript
// 블록 생성 시
blockStats[blockType]++

// 줄 제거 시
if (linesCleared === 1) lineClears.single++
if (linesCleared === 2) lineClears.double++
if (linesCleared === 3) lineClears.triple++
if (linesCleared === 4) lineClears.tetris++

// 조작 시
totalMoves++       // 좌우 이동
rotations++        // 회전
hardDrops++        // 하드 드롭
holdUsed++         // Hold 사용
```

### 3.3 게임 종료
```typescript
{
  ...기존_데이터,
  score: 최종_점수,
  level: 도달_레벨,
  linesCleared: 총_제거_줄수,
  playTime: Math.floor((Date.now() - startTime) / 1000),
  gameOverReason: 'stack_overflow' | 'quit',
  finalBoardHeight: calculateBoardHeight(board)
}
```

## 4. 데이터 검증 규칙

### 4.1 필수 필드
모든 필드는 필수이며 null 불가

### 4.2 타입 검증
```typescript
const validationRules = {
  gameId: (v: string) => v.length >= 10,
  timestamp: (v: string) => !isNaN(Date.parse(v)),
  score: (v: number) => v >= 0 && Number.isInteger(v),
  level: (v: number) => v >= 1 && Number.isInteger(v),
  linesCleared: (v: number) => v >= 0 && Number.isInteger(v),
  playTime: (v: number) => v >= 0 && Number.isInteger(v),
  hourOfDay: (v: number) => v >= 0 && v <= 23,
  dayOfWeek: (v: number) => v >= 0 && v <= 6,
  finalBoardHeight: (v: number) => v >= 0 && v <= 20
}
```

### 4.3 논리적 검증
```typescript
// 줄 제거 합계 = 총 제거 줄수
const totalLineClears = 
  lineClears.single * 1 +
  lineClears.double * 2 +
  lineClears.triple * 3 +
  lineClears.tetris * 4

assert(totalLineClears === linesCleared)

// 레벨 = 줄 / 10 + 1
assert(level === Math.floor(linesCleared / 10) + 1)
```

## 5. 확장 필드 (선택사항)

### 5.1 상세 통계
```typescript
interface ExtendedGameLog extends GameLog {
  // 효율성 지표
  scorePerSecond: number      // score / playTime
  linesPerMinute: number      // (linesCleared / playTime) * 60
  
  // 블록 패턴
  blockSequence: string[]     // 블록 순서 기록
  
  // 조작 패턴
  avgMovesPerBlock: number    // totalMoves / 총블록수
  
  // 위험 레벨
  maxBoardHeight: number      // 게임 중 최대 높이
  closeCallCount: number      // 18줄 이상 도달 횟수
}
```

### 5.2 메타데이터
```typescript
interface GameMetadata {
  version: string             // 게임 버전
  deviceType: 'desktop' | 'mobile' | 'tablet'
  screenResolution: string    // "1920x1080"
  controlMethod: 'keyboard' | 'touch'
}
```

## 6. 예시 데이터

### 6.1 완벽한 게임
```json
{
  "gameId": "g_20260210_143052_a1b2c3",
  "timestamp": "2026-02-10T14:30:52Z",
  "score": 15420,
  "level": 8,
  "linesCleared": 42,
  "playTime": 180,
  "blockStats": {
    "I": 25, "O": 22, "T": 28,
    "S": 19, "Z": 21, "J": 24, "L": 26
  },
  "lineClears": {
    "single": 10,
    "double": 8,
    "triple": 4,
    "tetris": 5
  },
  "totalMoves": 456,
  "rotations": 234,
  "hardDrops": 145,
  "holdUsed": 67,
  "gameOverReason": "stack_overflow",
  "finalBoardHeight": 18,
  "hourOfDay": 14,
  "dayOfWeek": 2
}
```

### 6.2 초보자 게임
```json
{
  "gameId": "g_20260210_150000_x9y8z7",
  "timestamp": "2026-02-10T15:00:00Z",
  "score": 850,
  "level": 2,
  "linesCleared": 8,
  "playTime": 120,
  "blockStats": {
    "I": 5, "O": 4, "T": 6,
    "S": 3, "Z": 4, "J": 5, "L": 5
  },
  "lineClears": {
    "single": 6,
    "double": 1,
    "triple": 0,
    "tetris": 0
  },
  "totalMoves": 89,
  "rotations": 45,
  "hardDrops": 12,
  "holdUsed": 3,
  "gameOverReason": "stack_overflow",
  "finalBoardHeight": 20,
  "hourOfDay": 15,
  "dayOfWeek": 2
}
```
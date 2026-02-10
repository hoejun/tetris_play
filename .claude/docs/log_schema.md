# Tetris Log Schema

## 1. 게임 로그 데이터 구조

### 1.1 GameLog 인터페이스
```typescript
interface GameLog {
  // 기본 정보
  gameId: string;              // 고유 식별자 (UUID)
  timestamp: string;           // ISO 8601 형식
  
  // 게임 결과
  score: number;               // 최종 점수
  level: number;               // 도달 레벨
  linesCleared: number;        // 총 제거한 줄 수
  playTime: number;            // 플레이 시간 (초)
  
  // 블록 통계
  blockStats: {
    I: number;                 // I 블록 사용 횟수
    O: number;                 // O 블록 사용 횟수
    T: number;                 // T 블록 사용 횟수
    S: number;                 // S 블록 사용 횟수
    Z: number;                 // Z 블록 사용 횟수
    J: number;                 // J 블록 사용 횟수
    L: number;                 // L 블록 사용 횟수
  };
  
  // 줄 제거 통계
  lineClears: {
    single: number;            // 1줄 제거 횟수
    double: number;            // 2줄 제거 횟수
    triple: number;            // 3줄 제거 횟수
    tetris: number;            // 4줄 제거 횟수 (테트리스)
  };
  
  // 플레이 패턴
  totalMoves: number;          // 총 이동 횟수
  rotations: number;           // 총 회전 횟수
  hardDrops: number;           // 하드 드롭 횟수
  holdUsed: number;            // Hold 기능 사용 횟수
  
  // 게임 오버 정보
  gameOverReason: string;      // 'stack_overflow' | 'quit'
  finalBoardHeight: number;    // 최종 보드 높이
  
  // 시간 정보
  hourOfDay: number;           // 시간대 (0-23)
  dayOfWeek: number;           // 요일 (0=일요일, 6=토요일)
}
```

### 1.2 Vue Composition API 타입
```typescript
// composables/useGameLog.ts
import { ref, reactive } from 'vue'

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
  
  return { currentLog }
}
```

## 2. Storage 키 구조

### 2.1 개별 게임 로그
- **키**: `tetris:games:{gameId}`
- **값**: GameLog 객체 (JSON 문자열)
- **예시**: `tetris:games:550e8400-e29b-41d4-a716-446655440000`

### 2.2 게임 목록
- **키**: `tetris:game-list`
- **값**: 게임 ID 배열 (JSON 문자열)
- **예시**: `["game-id-1", "game-id-2", ...]`

### 2.3 요약 통계 (선택사항)
- **키**: `tetris:summary`
- **값**: 전체 게임 요약 통계
- **자동 업데이트**: 새 게임 추가 시 갱신

## 3. 데이터 예시

```json
{
  "gameId": "g_20260210_143052_abc123",
  "timestamp": "2026-02-10T14:30:52Z",
  
  "score": 15420,
  "level": 8,
  "linesCleared": 42,
  "playTime": 180,
  
  "blockStats": {
    "I": 25,
    "O": 22,
    "T": 28,
    "S": 19,
    "Z": 21,
    "J": 24,
    "L": 26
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

## 4. 데이터 수집 시점

### 4.1 게임 시작 시
- gameId 생성
- timestamp 기록
- 초기 통계 reactive 객체 생성

### 4.2 게임 진행 중
- 블록 사용 시: blockStats 증가
- 줄 제거 시: lineClears 증가
- 조작 시: totalMoves, rotations 등 증가

### 4.3 게임 종료 시
- 최종 통계 계산
- Storage에 저장
- game-list에 gameId 추가

## 5. 데이터 검증

### 5.1 필수 필드
모든 필드는 필수이며, 누락 시 기본값 사용:
- 숫자: 0
- 문자열: ""
- 객체: 빈 객체 {}

### 5.2 데이터 타입
- gameId: 문자열 (최소 10자)
- timestamp: ISO 8601 형식
- 모든 카운트: 0 이상의 정수
- hourOfDay: 0-23
- dayOfWeek: 0-6

## 6. 저장 정책

### 6.1 저장 용량 관리
- 게임당 약 500-800 bytes
- 최대 1000개 게임까지 저장 (약 0.5-0.8 MB)
- 초과 시 가장 오래된 게임 삭제

### 6.2 백업
- 로컬 스토리지 동시 저장 (선택사항)
- Export 기능으로 JSON 파일 다운로드 가능

## 7. Vue 구현 예시

### 7.1 로그 저장 Composable
```typescript
// composables/useStorage.ts
export async function saveGameLog(log: GameLog) {
  try {
    // 개별 게임 저장
    await window.storage.set(`tetris:games:${log.gameId}`, JSON.stringify(log))
    
    // 게임 목록 업데이트
    const listData = await window.storage.get('tetris:game-list')
    const gameList = listData ? JSON.parse(listData.value) : []
    gameList.push(log.gameId)
    await window.storage.set('tetris:game-list', JSON.stringify(gameList))
    
    return true
  } catch (error) {
    console.error('Failed to save game log:', error)
    return false
  }
}
```

### 7.2 로그 불러오기
```typescript
export async function loadAllGames(): Promise<GameLog[]> {
  try {
    const listData = await window.storage.get('tetris:game-list')
    if (!listData) return []
    
    const gameIds = JSON.parse(listData.value)
    const games = await Promise.all(
      gameIds.map(async (id: string) => {
        const data = await window.storage.get(`tetris:games:${id}`)
        return data ? JSON.parse(data.value) : null
      })
    )
    
    return games.filter(Boolean)
  } catch (error) {
    console.error('Failed to load games:', error)
    return []
  }
}
```

## 8. 확장 가능성

향후 추가 가능한 필드:
- `userId`: 사용자 식별자
- `deviceInfo`: 디바이스 정보
- `detailedMoves`: 이동별 상세 로그
- `heatmap`: 블록 배치 위치 히트맵
# Tetris Admin Dashboard Guide

## 1. 대시보드 개요
테트리스 게임의 플레이 데이터를 분석하고 시각화하는 관리자 페이지입니다.

## 2. 주요 기능

### 2.1 실시간 현황
**위치**: 대시보드 최상단

**표시 항목**:
- 총 게임 수
- 오늘 플레이한 게임 수
- 평균 점수
- 최고 점수
- 현재 활성 플레이어 수 (선택사항)

**업데이트**: 페이지 로드 시 / 새로고침 버튼

### 2.2 시간대별 분석
**차트 타입**: 라인 차트 또는 바 차트

**분석 내용**:
- 시간대별 게임 수 (0-23시)
- 시간대별 평균 점수
- 요일별 플레이 패턴

**필터링**:
- 날짜 범위 선택
- 요일 선택 (평일/주말)

### 2.3 플레이 통계
**차트 타입**: 파이 차트, 바 차트

**분석 내용**:
- 줄 제거 방식 분포 (Single/Double/Triple/Tetris)
- 블록별 사용 빈도
- 레벨별 도달률
- 평균 플레이 타임 분포

### 2.4 난이도 분석
**차트 타입**: 히스토그램, 라인 차트

**분석 내용**:
- 점수 분포 (히스토그램)
- 레벨별 평균 생존 시간
- 게임 오버 원인 통계
- 실력 상승 추세 (시간에 따른 점수 변화)

### 2.5 개인 기록 (선택사항)
**표시 형식**: 테이블 또는 카드

**내용**:
- Top 10 최고 점수
- 개인 최고 기록
- 최근 플레이 기록

## 3. 화면 구성

### 3.1 레이아웃
```
┌─────────────────────────────────────┐
│  Header (제목, 새로고침 버튼)        │
├─────────────────────────────────────┤
│  실시간 현황 카드 (4-6개)            │
├──────────────┬──────────────────────┤
│              │                      │
│  시간대별    │  플레이 통계          │
│  분석 차트   │  (파이/바 차트)       │
│              │                      │
├──────────────┴──────────────────────┤
│  난이도 분석 (점수 분포 등)          │
├─────────────────────────────────────┤
│  개인 기록 테이블                    │
└─────────────────────────────────────┘
```

### 3.2 반응형
- **데스크탑**: 2열 레이아웃
- **태블릿**: 1-2열 레이아웃
- **모바일**: 1열 세로 스크롤

## 4. 데이터 처리

### 4.1 데이터 로딩 (Vue Composable)
```typescript
// composables/useGameData.ts
import { ref, computed } from 'vue'

export function useGameData() {
  const games = ref<GameLog[]>([])
  const loading = ref(false)
  
  async function loadGames() {
    loading.value = true
    try {
      const listData = await window.storage.get('tetris:game-list')
      if (!listData) return
      
      const gameIds = JSON.parse(listData.value)
      const loadedGames = await Promise.all(
        gameIds.map(async (id: string) => {
          const data = await window.storage.get(`tetris:games:${id}`)
          return data ? JSON.parse(data.value) : null
        })
      )
      
      games.value = loadedGames.filter(Boolean)
    } catch (error) {
      console.error('Failed to load games:', error)
    } finally {
      loading.value = false
    }
  }
  
  return { games, loading, loadGames }
}
```

### 4.2 데이터 가공
**사용 라이브러리**: Lodash

**주요 연산**:
- `_.groupBy()`: 시간대/요일별 그룹화
- `_.sumBy()`: 총합 계산
- `_.meanBy()`: 평균 계산
- `_.maxBy()`: 최대값 찾기

### 4.3 Computed 속성으로 차트 데이터 생성
```typescript
// composables/useGameData.ts
export function useGameData() {
  // ... 기존 코드
  
  const hourlyData = computed(() => {
    return _.chain(games.value)
      .groupBy('hourOfDay')
      .map((games, hour) => ({
        hour: parseInt(hour),
        count: games.length,
        avgScore: _.meanBy(games, 'score')
      }))
      .sortBy('hour')
      .value()
  })
  
  const avgScore = computed(() => 
    _.meanBy(games.value, 'score')
  )
  
  const maxScore = computed(() => 
    _.maxBy(games.value, 'score')?.score || 0
  )
  
  return { 
    games, 
    loading, 
    loadGames,
    hourlyData,
    avgScore,
    maxScore
  }
}
```

## 5. 차트 라이브러리

### 5.1 Recharts 사용
**설치**: 별도 설치 불필요 (Artifact 환경에서 사용 가능)

**주요 차트**:
- `LineChart`: 시간대별 추세
- `BarChart`: 블록별 사용 빈도
- `PieChart`: 줄 제거 방식 분포
- `AreaChart`: 점수 분포

### 5.2 Vue 컴포넌트에서 차트 사용
```vue
<template>
  <LineChart :width="600" :height="300" :data="hourlyData">
    <XAxis dataKey="hour" />
    <YAxis />
    <Line type="monotone" dataKey="avgScore" stroke="#8884d8" />
    <Tooltip />
  </LineChart>
</template>

<script setup lang="ts">
import { LineChart, XAxis, YAxis, Line, Tooltip } from 'recharts'
import { useGameData } from '@/composables/useGameData'

const { hourlyData } = useGameData()
</script>
```

## 6. 주요 지표 계산 (Computed)

### 6.1 평균 점수
```typescript
const avgScore = computed(() => _.meanBy(games.value, 'score'))
```

### 6.2 테트리스 달성률
```typescript
const tetrisRate = computed(() => {
  const totalTetris = _.sumBy(games.value, g => g.lineClears.tetris)
  const totalLineClears = _.sumBy(games.value, 'linesCleared')
  return totalLineClears > 0 ? (totalTetris / totalLineClears) * 100 : 0
})
```

### 6.3 효율성 점수 (점수/플레이타임)
```typescript
const avgEfficiency = computed(() => {
  return _.meanBy(games.value, g => g.score / g.playTime)
})
```

### 6.4 난이도 점수
```typescript
const avgDifficulty = computed(() => {
  return _.meanBy(games.value, g => g.level * 10 + g.linesCleared * 2)
})
```

## 7. 필터 및 검색

### 7.1 날짜 필터 (Composable)
```typescript
// composables/useFilters.ts
import { ref, computed } from 'vue'

export function useFilters(games: Ref<GameLog[]>) {
  const dateRange = ref('all') // 'today' | 'week' | 'month' | 'all'
  
  const filteredGames = computed(() => {
    const now = new Date()
    
    return games.value.filter(game => {
      const gameDate = new Date(game.timestamp)
      
      switch (dateRange.value) {
        case 'today':
          return gameDate.toDateString() === now.toDateString()
        case 'week':
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
          return gameDate >= weekAgo
        case 'month':
          const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
          return gameDate >= monthAgo
        default:
          return true
      }
    })
  })
  
  return { dateRange, filteredGames }
}
```

### 7.2 정렬 옵션
```typescript
const sortBy = ref('latest') // 'latest' | 'score' | 'playTime' | 'level'

const sortedGames = computed(() => {
  const sorted = [...filteredGames.value]
  
  switch (sortBy.value) {
    case 'score':
      return _.orderBy(sorted, ['score'], ['desc'])
    case 'playTime':
      return _.orderBy(sorted, ['playTime'], ['desc'])
    case 'level':
      return _.orderBy(sorted, ['level'], ['desc'])
    default:
      return _.orderBy(sorted, ['timestamp'], ['desc'])
  }
})
```

## 8. Export 기능

### 8.1 데이터 내보내기
```typescript
function exportToJSON() {
  const dataStr = JSON.stringify(filteredGames.value, null, 2)
  const dataBlob = new Blob([dataStr], { type: 'application/json' })
  const url = URL.createObjectURL(dataBlob)
  
  const link = document.createElement('a')
  link.href = url
  link.download = `tetris-data-${new Date().toISOString()}.json`
  link.click()
  
  URL.revokeObjectURL(url)
}
```

### 8.2 CSV 내보내기
```typescript
function exportToCSV() {
  const headers = ['gameId', 'timestamp', 'score', 'level', 'linesCleared']
  const csv = [
    headers.join(','),
    ...filteredGames.value.map(game => 
      headers.map(h => game[h]).join(',')
    )
  ].join('\n')
  
  const blob = new Blob([csv], { type: 'text/csv' })
  const url = URL.createObjectURL(blob)
  
  const link = document.createElement('a')
  link.href = url
  link.download = `tetris-data-${new Date().toISOString()}.csv`
  link.click()
  
  URL.revokeObjectURL(url)
}
```

## 9. 성능 최적화

### 9.1 데이터 캐싱
- 로드된 데이터를 ref에 저장
- computed로 파생 데이터 계산 (자동 캐싱)

### 9.2 가상 스크롤
- 게임 수가 많을 경우 가상 스크롤 적용
- vue-virtual-scroller 라이브러리 사용 가능

### 9.3 Lazy Loading
- defineAsyncComponent로 차트 컴포넌트 지연 로딩
```typescript
const LineChartComponent = defineAsyncComponent(() => 
  import('./components/LineChartComponent.vue')
)
```

## 10. 에러 처리

### 10.1 데이터 없음
```vue
<template>
  <div v-if="games.length === 0">
    <p>아직 플레이한 게임이 없습니다.</p>
    <button @click="goToGame">게임 하러 가기</button>
  </div>
</template>
```

### 10.2 로딩 상태
```vue
<template>
  <div v-if="loading">
    <div class="spinner">로딩 중...</div>
  </div>
  <div v-else>
    <!-- 차트 및 데이터 표시 -->
  </div>
</template>
```

### 10.3 저장소 오류
```typescript
const error = ref<string | null>(null)

async function loadGames() {
  error.value = null
  try {
    // ... 로드 로직
  } catch (err) {
    error.value = '데이터를 불러오는데 실패했습니다.'
  }
}
```
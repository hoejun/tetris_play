# TETRIS-admin SKILL

## 목적
테트리스 게임의 플레이 데이터를 로드하여 시각화하고 분석하는 어드민 대시보드를 구현합니다.

## 핵심 기능
- 실시간 현황 표시
- 시간대별 플레이 분석
- 플레이 통계 차트
- 난이도 분석
- 데이터 Export

## 기술 스택
- **프레임워크**: Vue 3 Composition API
- **차트**: Recharts
- **스타일**: Tailwind CSS
- **데이터 가공**: Lodash
- **타입**: TypeScript

## 프로젝트 구조
```
src/
├── views/
│   └── AdminDashboard.vue    # 메인 대시보드
├── components/
│   ├── StatsCard.vue         # 통계 카드
│   ├── TimeAnalysis.vue      # 시간대별 분석
│   ├── PlayStats.vue         # 플레이 통계
│   ├── DifficultyChart.vue   # 난이도 차트
│   └── RecentGames.vue       # 최근 게임 목록
├── composables/
│   ├── useGameData.ts        # 게임 데이터 로드
│   ├── useFilters.ts         # 필터링
│   └── useAnalytics.ts       # 분석 로직
└── utils/
    ├── chartUtils.ts         # 차트 유틸리티
    └── exportUtils.ts        # Export 유틸리티
```

## 핵심 Composable

### 1. useGameData.ts
```typescript
import { ref, computed } from 'vue'
import _ from 'lodash'

export function useGameData() {
  const games = ref<GameLog[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  
  async function loadGames() {
    loading.value = true
    error.value = null
    
    try {
      const listData = await window.storage.get('tetris:game-list')
      if (!listData) {
        games.value = []
        return
      }
      
      const gameIds = JSON.parse(listData.value)
      const loadedGames = await Promise.all(
        gameIds.map(async (id: string) => {
          try {
            const data = await window.storage.get(`tetris:games:${id}`)
            return data ? JSON.parse(data.value) : null
          } catch {
            return null
          }
        })
      )
      
      games.value = loadedGames.filter(Boolean)
    } catch (err) {
      error.value = '데이터를 불러오는데 실패했습니다.'
      console.error(err)
    } finally {
      loading.value = false
    }
  }
  
  // 실시간 통계
  const totalGames = computed(() => games.value.length)
  
  const avgScore = computed(() => 
    games.value.length > 0 
      ? _.meanBy(games.value, 'score') 
      : 0
  )
  
  const maxScore = computed(() => 
    games.value.length > 0
      ? _.maxBy(games.value, 'score')?.score || 0
      : 0
  )
  
  const todayGames = computed(() => {
    const today = new Date().toDateString()
    return games.value.filter(g => 
      new Date(g.timestamp).toDateString() === today
    ).length
  })
  
  return {
    games,
    loading,
    error,
    loadGames,
    totalGames,
    avgScore,
    maxScore,
    todayGames
  }
}
```

### 2. useAnalytics.ts
```typescript
export function useAnalytics(games: Ref<GameLog[]>) {
  // 시간대별 데이터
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
  
  // 블록 사용 통계
  const blockUsage = computed(() => {
    const totals = { I: 0, O: 0, T: 0, S: 0, Z: 0, J: 0, L: 0 }
    
    games.value.forEach(game => {
      Object.keys(totals).forEach(block => {
        totals[block] += game.blockStats[block] || 0
      })
    })
    
    return Object.entries(totals).map(([name, value]) => ({
      name,
      value
    }))
  })
  
  // 줄 제거 방식 분포
  const lineClearDistribution = computed(() => {
    const totals = { single: 0, double: 0, triple: 0, tetris: 0 }
    
    games.value.forEach(game => {
      totals.single += game.lineClears.single
      totals.double += game.lineClears.double
      totals.triple += game.lineClears.triple
      totals.tetris += game.lineClears.tetris
    })
    
    return Object.entries(totals).map(([name, value]) => ({
      name,
      value
    }))
  })
  
  // 점수 분포
  const scoreDistribution = computed(() => {
    const bins = [0, 1000, 3000, 5000, 10000, 20000, Infinity]
    const labels = ['0-1K', '1K-3K', '3K-5K', '5K-10K', '10K-20K', '20K+']
    
    const distribution = Array(bins.length - 1).fill(0)
    
    games.value.forEach(game => {
      for (let i = 0; i < bins.length - 1; i++) {
        if (game.score >= bins[i] && game.score < bins[i + 1]) {
          distribution[i]++
          break
        }
      }
    })
    
    return labels.map((label, i) => ({
      range: label,
      count: distribution[i]
    }))
  })
  
  return {
    hourlyData,
    blockUsage,
    lineClearDistribution,
    scoreDistribution
  }
}
```

## 대시보드 구성

### AdminDashboard.vue
```vue
<template>
  <div class="admin-dashboard">
    <header class="header">
      <h1>테트리스 분석 대시보드</h1>
      <button @click="refresh" :disabled="loading">
        새로고침
      </button>
    </header>
    
    <!-- 로딩 -->
    <div v-if="loading" class="loading">
      <div class="spinner">로딩 중...</div>
    </div>
    
    <!-- 에러 -->
    <div v-else-if="error" class="error">
      {{ error }}
      <button @click="loadGames">재시도</button>
    </div>
    
    <!-- 데이터 없음 -->
    <div v-else-if="totalGames === 0" class="empty">
      <p>아직 플레이한 게임이 없습니다.</p>
      <button @click="goToGame">게임 하러 가기</button>
    </div>
    
    <!-- 대시보드 -->
    <div v-else class="dashboard-content">
      <!-- 실시간 현황 -->
      <div class="stats-grid">
        <StatsCard title="총 게임 수" :value="totalGames" />
        <StatsCard title="오늘 플레이" :value="todayGames" />
        <StatsCard title="평균 점수" :value="Math.round(avgScore)" />
        <StatsCard title="최고 점수" :value="maxScore" />
      </div>
      
      <!-- 차트 -->
      <div class="charts-grid">
        <TimeAnalysis :data="hourlyData" />
        <PlayStats 
          :blockUsage="blockUsage"
          :lineClearDistribution="lineClearDistribution"
        />
      </div>
      
      <!-- 난이도 분석 -->
      <DifficultyChart :data="scoreDistribution" />
      
      <!-- 최근 게임 -->
      <RecentGames :games="recentGames" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useGameData } from '@/composables/useGameData'
import { useAnalytics } from '@/composables/useAnalytics'

const { 
  games, 
  loading, 
  error, 
  loadGames,
  totalGames,
  avgScore,
  maxScore,
  todayGames
} = useGameData()

const { 
  hourlyData, 
  blockUsage, 
  lineClearDistribution,
  scoreDistribution
} = useAnalytics(games)

const recentGames = computed(() => 
  games.value
    .sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )
    .slice(0, 10)
)

function refresh() {
  loadGames()
}

function goToGame() {
  // 게임 페이지로 이동
}

onMounted(() => {
  loadGames()
})
</script>

<style scoped>
.admin-dashboard {
  max-width: 1400px;
  margin: 0 auto;
  padding: 2rem;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
  margin-bottom: 2rem;
}

.charts-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1.5rem;
  margin-bottom: 2rem;
}

@media (max-width: 768px) {
  .charts-grid {
    grid-template-columns: 1fr;
  }
}
</style>
```

## 참고 문서
- [대시보드 레이아웃](./references/dashboard-layout.md)
- [차트 명세](./references/chart-specs.md)
- [분석 공식](./references/analytics-formulas.md)

## 개발 체크리스트
- [ ] 데이터 로드 및 캐싱
- [ ] 실시간 통계 표시
- [ ] 시간대별 차트
- [ ] 블록/줄제거 통계
- [ ] 점수 분포 히스토그램
- [ ] 필터링 기능
- [ ] Export 기능
- [ ] 반응형 디자인
- [ ] 에러 처리
- [ ] 로딩 상태

## 성능 최적화
- computed 속성으로 자동 캐싱
- 차트 컴포넌트 lazy loading
- 대량 데이터 가상 스크롤
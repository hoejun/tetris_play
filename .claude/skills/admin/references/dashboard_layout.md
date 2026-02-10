# 대시보드 레이아웃

## 1. 전체 구조

```
┌────────────────────────────────────────────────┐
│  Header (제목, 새로고침, Export)                │
├────────────────────────────────────────────────┤
│  Stats Cards (4개: 총게임/오늘/평균/최고)       │
├──────────────────┬─────────────────────────────┤
│                  │                             │
│  시간대별 분석    │  플레이 통계                 │
│  (라인 차트)      │  (파이/바 차트)             │
│                  │                             │
├──────────────────┴─────────────────────────────┤
│  난이도 분석 (점수 분포 히스토그램)              │
├────────────────────────────────────────────────┤
│  최근 게임 목록 (테이블)                        │
└────────────────────────────────────────────────┘
```

## 2. Stats Cards

### 2.1 레이아웃
```vue
<div class="stats-grid">
  <StatsCard title="총 게임 수" :value="1234" icon="🎮" />
  <StatsCard title="오늘 플레이" :value="45" icon="📅" />
  <StatsCard title="평균 점수" :value="8520" icon="⭐" />
  <StatsCard title="최고 점수" :value="25600" icon="🏆" />
</div>
```

### 2.2 StatsCard 컴포넌트
```vue
<template>
  <div class="stats-card">
    <div class="icon">{{ icon }}</div>
    <div class="content">
      <div class="title">{{ title }}</div>
      <div class="value">{{ formattedValue }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  title: string
  value: number
  icon?: string
}>()

const formattedValue = computed(() => 
  props.value.toLocaleString()
)
</script>

<style scoped>
.stats-card {
  background: white;
  padding: 1.5rem;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  display: flex;
  gap: 1rem;
  align-items: center;
}

.icon {
  font-size: 2.5rem;
}

.title {
  color: #666;
  font-size: 0.875rem;
  margin-bottom: 0.25rem;
}

.value {
  color: #000;
  font-size: 1.75rem;
  font-weight: bold;
  font-family: monospace;
}
</style>
```

## 3. 시간대별 분석

### 3.1 TimeAnalysis 컴포넌트
```vue
<template>
  <div class="chart-container">
    <h3>시간대별 플레이 패턴</h3>
    <LineChart :width="600" :height="300" :data="data">
      <XAxis dataKey="hour" />
      <YAxis />
      <Tooltip />
      <Line 
        type="monotone" 
        dataKey="count" 
        stroke="#8884d8" 
        name="게임 수"
      />
      <Line 
        type="monotone" 
        dataKey="avgScore" 
        stroke="#82ca9d" 
        name="평균 점수"
      />
    </LineChart>
  </div>
</template>
```

## 4. 플레이 통계

### 4.1 PlayStats 컴포넌트
```vue
<template>
  <div class="chart-container">
    <h3>플레이 통계</h3>
    
    <div class="tabs">
      <button @click="tab = 'blocks'">블록 사용</button>
      <button @click="tab = 'lines'">줄 제거</button>
    </div>
    
    <BarChart v-if="tab === 'blocks'" :data="blockUsage">
      <!-- 블록별 사용 횟수 -->
    </BarChart>
    
    <PieChart v-else :data="lineClearDistribution">
      <!-- 줄 제거 방식 분포 -->
    </PieChart>
  </div>
</template>
```

## 5. 난이도 분석

### 5.1 DifficultyChart 컴포넌트
```vue
<template>
  <div class="chart-container full-width">
    <h3>점수 분포</h3>
    <BarChart :width="1200" :height="300" :data="data">
      <XAxis dataKey="range" />
      <YAxis />
      <Tooltip />
      <Bar dataKey="count" fill="#8884d8" />
    </BarChart>
  </div>
</template>
```

## 6. 최근 게임 목록

### 6.1 RecentGames 컴포넌트
```vue
<template>
  <div class="recent-games">
    <h3>최근 게임</h3>
    <table>
      <thead>
        <tr>
          <th>시간</th>
          <th>점수</th>
          <th>레벨</th>
          <th>줄</th>
          <th>플레이 타임</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="game in games" :key="game.gameId">
          <td>{{ formatTime(game.timestamp) }}</td>
          <td>{{ game.score.toLocaleString() }}</td>
          <td>{{ game.level }}</td>
          <td>{{ game.linesCleared }}</td>
          <td>{{ formatDuration(game.playTime) }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
```

## 7. 반응형 디자인

### 7.1 모바일 (< 768px)
```css
@media (max-width: 768px) {
  .stats-grid {
    grid-template-columns: 1fr 1fr;
  }
  
  .charts-grid {
    grid-template-columns: 1fr;
  }
  
  table {
    font-size: 0.875rem;
  }
}
```

### 7.2 태블릿 (768px - 1024px)
```css
@media (min-width: 768px) and (max-width: 1024px) {
  .charts-grid {
    grid-template-columns: 1fr;
  }
}
```
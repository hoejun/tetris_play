# 차트 명세

## 1. 시간대별 플레이 패턴 (Line Chart)

### 데이터 구조
```typescript
{
  hour: number,      // 0-23
  count: number,     // 게임 수
  avgScore: number   // 평균 점수
}[]
```

### Recharts 구현
```vue
<LineChart :width="600" :height="300" :data="hourlyData">
  <CartesianGrid strokeDasharray="3 3" />
  <XAxis 
    dataKey="hour" 
    label={{ value: '시간', position: 'insideBottom', offset: -5 }}
  />
  <YAxis yAxisId="left" />
  <YAxis yAxisId="right" orientation="right" />
  <Tooltip />
  <Legend />
  <Line 
    yAxisId="left"
    type="monotone" 
    dataKey="count" 
    stroke="#8884d8" 
    name="게임 수"
  />
  <Line 
    yAxisId="right"
    type="monotone" 
    dataKey="avgScore" 
    stroke="#82ca9d" 
    name="평균 점수"
  />
</LineChart>
```

## 2. 블록 사용 빈도 (Bar Chart)

### 데이터 구조
```typescript
{
  name: 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L',
  value: number
}[]
```

### Recharts 구현
```vue
<BarChart :width="500" :height="300" :data="blockUsage">
  <CartesianGrid strokeDasharray="3 3" />
  <XAxis dataKey="name" />
  <YAxis />
  <Tooltip />
  <Bar dataKey="value" fill="#8884d8" />
</BarChart>
```

### 색상 커스터마이징
```vue
<Bar dataKey="value">
  <Cell v-for="(entry, index) in blockUsage" :key="index" :fill="BLOCK_COLORS[entry.name]" />
</Bar>

<script>
const BLOCK_COLORS = {
  I: '#00f0f0',  // 하늘색
  O: '#f0f000',  // 노란색
  T: '#a000f0',  // 보라색
  S: '#00f000',  // 초록색
  Z: '#f00000',  // 빨간색
  J: '#0000f0',  // 파란색
  L: '#f0a000'   // 주황색
}
</script>
```

## 3. 줄 제거 방식 분포 (Pie Chart)

### 데이터 구조
```typescript
{
  name: 'single' | 'double' | 'triple' | 'tetris',
  value: number
}[]
```

### Recharts 구현
```vue
<PieChart :width="400" :height="400">
  <Pie
    data="lineClearDistribution"
    cx="50%"
    cy="50%"
    labelLine={false}
    label={renderCustomizedLabel}
    outerRadius={80}
    fill="#8884d8"
    dataKey="value"
  >
    <Cell v-for="(entry, index) in lineClearDistribution" :key="index" :fill="COLORS[index % COLORS.length]" />
  </Pie>
  <Tooltip />
  <Legend />
</PieChart>

<script>
const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042']

function renderCustomizedLabel({ cx, cy, midAngle, innerRadius, outerRadius, percent }) {
  const radius = innerRadius + (outerRadius - innerRadius) * 0.5
  const x = cx + radius * Math.cos(-midAngle * Math.PI / 180)
  const y = cy + radius * Math.sin(-midAngle * Math.PI / 180)

  return (
    <text x={x} y={y} fill="white" textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central">
      {`${(percent * 100).toFixed(0)}%`}
    </text>
  )
}
</script>
```

## 4. 점수 분포 (Histogram / Bar Chart)

### 데이터 구조
```typescript
{
  range: string,  // '0-1K', '1K-3K', etc.
  count: number
}[]
```

### Recharts 구현
```vue
<BarChart :width="1200} :height="300" :data="scoreDistribution">
  <CartesianGrid strokeDasharray="3 3" />
  <XAxis dataKey="range" />
  <YAxis />
  <Tooltip />
  <Bar dataKey="count" fill="#8884d8" />
</BarChart>
```

## 5. 레벨별 도달률 (Bar Chart)

### 데이터 구조
```typescript
{
  level: number,
  count: number,
  percentage: number
}[]
```

### 데이터 생성
```typescript
const levelReachRate = computed(() => {
  const levels = _.groupBy(games.value, 'level')
  const total = games.value.length
  
  return Object.entries(levels).map(([level, games]) => ({
    level: parseInt(level),
    count: games.length,
    percentage: (games.length / total) * 100
  })).sort((a, b) => a.level - b.level)
})
```

## 6. 요일별 플레이 패턴 (Bar Chart)

### 데이터 구조
```typescript
{
  day: string,  // '일', '월', '화', ...
  count: number
}[]
```

### 데이터 생성
```typescript
const weekdayData = computed(() => {
  const days = ['일', '월', '화', '수', '목', '금', '토']
  const grouped = _.groupBy(games.value, 'dayOfWeek')
  
  return days.map((day, index) => ({
    day,
    count: grouped[index]?.length || 0
  }))
})
```

## 7. 실력 성장 추세 (Line Chart)

### 데이터 구조
```typescript
{
  date: string,
  avgScore: number,
  maxScore: number
}[]
```

### 데이터 생성
```typescript
const growthTrend = computed(() => {
  const byDate = _.groupBy(games.value, g => 
    g.timestamp.split('T')[0]
  )
  
  return Object.entries(byDate).map(([date, games]) => ({
    date,
    avgScore: _.meanBy(games, 'score'),
    maxScore: _.maxBy(games, 'score')?.score
  })).sort((a, b) => a.date.localeCompare(b.date))
})
```

## 8. 차트 공통 스타일

```css
.chart-container {
  background: white;
  padding: 1.5rem;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.chart-container h3 {
  margin-bottom: 1rem;
  color: #333;
  font-size: 1.125rem;
}
```
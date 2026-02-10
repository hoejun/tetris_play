# 키보드 컨트롤 명세

## 1. 기본 조작키

### 1.1 이동 및 회전
| 키 | 동작 | 설명 |
|---|---|---|
| ← | 왼쪽 이동 | 블록을 왼쪽으로 1칸 이동 |
| → | 오른쪽 이동 | 블록을 오른쪽으로 1칸 이동 |
| ↑ | 회전 | 블록을 시계방향 90도 회전 |
| ↓ | 소프트 드롭 | 블록을 빠르게 낙하 (2점/칸) |
| Space | 하드 드롭 | 블록을 즉시 바닥까지 낙하 (2점/칸) |

### 1.2 특수 기능
| 키 | 동작 | 설명 |
|---|---|---|
| C | Hold | 현재 블록을 저장/교체 (게임당 1회만) |
| P 또는 Esc | 일시정지 | 게임 일시정지/재개 |
| R | 재시작 | 게임 재시작 (게임 오버 후) |

## 2. Vue Composable 구현

### 2.1 useKeyboard.ts
```typescript
import { onMounted, onUnmounted } from 'vue'

export function useKeyboard(handlers: KeyHandlers) {
  function handleKeyDown(event: KeyboardEvent) {
    // 브라우저 기본 동작 방지
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.key)) {
      event.preventDefault()
    }
    
    switch (event.key) {
      case 'ArrowLeft':
        handlers.onMoveLeft()
        break
      case 'ArrowRight':
        handlers.onMoveRight()
        break
      case 'ArrowUp':
        handlers.onRotate()
        break
      case 'ArrowDown':
        handlers.onSoftDrop()
        break
      case ' ':
        handlers.onHardDrop()
        break
      case 'c':
      case 'C':
        handlers.onHold()
        break
      case 'p':
      case 'P':
      case 'Escape':
        handlers.onPause()
        break
      case 'r':
      case 'R':
        handlers.onRestart()
        break
    }
  }
  
  onMounted(() => {
    window.addEventListener('keydown', handleKeyDown)
  })
  
  onUnmounted(() => {
    window.removeEventListener('keydown', handleKeyDown)
  })
}

interface KeyHandlers {
  onMoveLeft: () => void
  onMoveRight: () => void
  onRotate: () => void
  onSoftDrop: () => void
  onHardDrop: () => void
  onHold: () => void
  onPause: () => void
  onRestart: () => void
}
```

### 2.2 사용 예시
```typescript
// TetrisGame.vue
import { useKeyboard } from '@/composables/useKeyboard'
import { useGameLogic } from '@/composables/useGameLogic'

const { moveLeft, moveRight, rotate, softDrop, hardDrop, hold, pause, restart } = useGameLogic()

useKeyboard({
  onMoveLeft: moveLeft,
  onMoveRight: moveRight,
  onRotate: rotate,
  onSoftDrop: softDrop,
  onHardDrop: hardDrop,
  onHold: hold,
  onPause: pause,
  onRestart: restart
})
```

## 3. DAS (Delayed Auto Shift)

### 3.1 개념
- 키를 누르고 있으면 자동으로 연속 이동
- DAS Delay: 키를 누르고 첫 반복까지의 지연 시간
- DAS Speed: 반복 이동 속도

### 3.2 구현
```typescript
export function useKeyboardWithDAS(handlers: KeyHandlers) {
  let dasTimer: number | null = null
  let dasInterval: number | null = null
  
  const DAS_DELAY = 170  // ms
  const DAS_SPEED = 50   // ms
  
  function handleKeyDown(event: KeyboardEvent) {
    const key = event.key
    
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      const handler = key === 'ArrowLeft' ? handlers.onMoveLeft : handlers.onMoveRight
      
      // 첫 번째 이동
      handler()
      
      // DAS 시작
      dasTimer = setTimeout(() => {
        dasInterval = setInterval(handler, DAS_SPEED)
      }, DAS_DELAY)
    }
  }
  
  function handleKeyUp(event: KeyboardEvent) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      clearTimeout(dasTimer!)
      clearInterval(dasInterval!)
    }
  }
  
  onMounted(() => {
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
  })
  
  onUnmounted(() => {
    window.removeEventListener('keydown', handleKeyDown)
    window.removeEventListener('keyup', handleKeyUp)
    clearTimeout(dasTimer!)
    clearInterval(dasInterval!)
  })
}
```

## 4. 소프트 드롭 처리

### 4.1 연속 하강
```typescript
let softDropping = false
let softDropInterval: number | null = null

function handleKeyDown(event: KeyboardEvent) {
  if (event.key === 'ArrowDown' && !softDropping) {
    softDropping = true
    softDropInterval = setInterval(() => {
      handlers.onSoftDrop()
    }, 50)  // 20칸/초
  }
}

function handleKeyUp(event: KeyboardEvent) {
  if (event.key === 'ArrowDown') {
    softDropping = false
    clearInterval(softDropInterval!)
  }
}
```

## 5. 입력 버퍼링

### 5.1 입력 큐
```typescript
const inputQueue: string[] = []
let processingInput = false

function queueInput(key: string) {
  inputQueue.push(key)
  processInputQueue()
}

async function processInputQueue() {
  if (processingInput || inputQueue.length === 0) return
  
  processingInput = true
  
  while (inputQueue.length > 0) {
    const key = inputQueue.shift()!
    await handleInput(key)
    await new Promise(resolve => setTimeout(resolve, 16)) // ~60fps
  }
  
  processingInput = false
}
```

## 6. 모바일 터치 컨트롤

### 6.1 버튼 레이아웃
```vue
<template>
  <div class="mobile-controls">
    <div class="dpad">
      <button @touchstart="moveLeft" @touchend="stopMove">←</button>
      <button @touchstart="moveRight" @touchend="stopMove">→</button>
      <button @touchstart="rotate">⟳</button>
      <button @touchstart="softDrop" @touchend="stopDrop">↓</button>
    </div>
    
    <div class="actions">
      <button @click="hardDrop">Drop</button>
      <button @click="hold">Hold</button>
    </div>
  </div>
</template>

<style>
.mobile-controls {
  display: none;
}

@media (max-width: 768px) {
  .mobile-controls {
    display: flex;
    justify-content: space-between;
    padding: 1rem;
  }
}
</style>
```

## 7. 접근성

### 7.1 키보드 포커스
```typescript
onMounted(() => {
  // 게임 시작 시 자동 포커스
  const gameContainer = document.querySelector('.tetris-game')
  gameContainer?.focus()
})
```

### 7.2 스크린 리더 지원
```vue
<template>
  <div 
    class="tetris-game" 
    role="application"
    aria-label="테트리스 게임"
    tabindex="0"
  >
    <div aria-live="polite" class="sr-only">
      점수: {{ score }}, 레벨: {{ level }}
    </div>
  </div>
</template>
```

## 8. 조작 안내 UI

### 8.1 조작법 표시
```vue
<template>
  <div class="controls-guide">
    <h3>조작법</h3>
    <ul>
      <li><kbd>←</kbd> <kbd>→</kbd> 이동</li>
      <li><kbd>↑</kbd> 회전</li>
      <li><kbd>↓</kbd> 소프트 드롭</li>
      <li><kbd>Space</kbd> 하드 드롭</li>
      <li><kbd>C</kbd> Hold</li>
      <li><kbd>P</kbd> 일시정지</li>
    </ul>
  </div>
</template>

<style>
kbd {
  padding: 2px 6px;
  border: 1px solid #ccc;
  border-radius: 3px;
  background: #f5f5f5;
  font-family: monospace;
}
</style>
```

## 9. 디버그 모드

### 9.1 개발자 키
```typescript
function handleKeyDown(event: KeyboardEvent) {
  // ... 기존 코드
  
  // 디버그 모드 (개발 환경에서만)
  if (import.meta.env.DEV) {
    if (event.key === 'd' && event.ctrlKey) {
      toggleDebugMode()
    }
    if (event.key === 'n' && event.ctrlKey) {
      spawnNextBlock()  // 블록 강제 생성
    }
  }
}
```
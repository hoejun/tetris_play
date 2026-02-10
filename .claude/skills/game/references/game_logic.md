# 테트리스 게임 로직 상세

## 1. 게임 보드

### 1.1 보드 구조
```typescript
type Board = number[][]  // 10 x 20 2차원 배열
// 0: 빈 칸
// 1-7: 블록 타입 (I, O, T, S, Z, J, L)
```

### 1.2 보드 생성
```typescript
function createEmptyBoard(): number[][] {
  return Array(20).fill(null).map(() => Array(10).fill(0))
}
```

## 2. 블록 (테트로미노)

### 2.1 블록 타입 정의
```typescript
interface Block {
  type: 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L'
  shape: number[][]    // 블록 형태 (4x4 배열)
  x: number            // 보드 상 X 위치
  y: number            // 보드 상 Y 위치
  rotation: number     // 회전 상태 (0-3)
}
```

### 2.2 블록 형태 (기본 회전)
```typescript
const BLOCK_SHAPES = {
  I: [[0,0,0,0], [1,1,1,1], [0,0,0,0], [0,0,0,0]],
  O: [[0,0,0,0], [0,1,1,0], [0,1,1,0], [0,0,0,0]],
  T: [[0,0,0,0], [0,1,0,0], [1,1,1,0], [0,0,0,0]],
  S: [[0,0,0,0], [0,1,1,0], [1,1,0,0], [0,0,0,0]],
  Z: [[0,0,0,0], [1,1,0,0], [0,1,1,0], [0,0,0,0]],
  J: [[0,0,0,0], [1,0,0,0], [1,1,1,0], [0,0,0,0]],
  L: [[0,0,0,0], [0,0,1,0], [1,1,1,0], [0,0,0,0]]
}
```

## 3. 블록 생성

### 3.1 랜덤 블록 생성 (7-Bag 알고리즘)
```typescript
let blockBag: BlockType[] = []

function generateRandomBlock(): Block {
  if (blockBag.length === 0) {
    // 7개 블록을 섞어서 가방에 넣기
    blockBag = shuffle(['I', 'O', 'T', 'S', 'Z', 'J', 'L'])
  }
  
  const type = blockBag.pop()!
  return {
    type,
    shape: BLOCK_SHAPES[type],
    x: 3,  // 중앙에서 시작
    y: 0,
    rotation: 0
  }
}
```

### 3.2 초기 위치
- X: 3 (10칸 중 중앙)
- Y: 0 (최상단)

## 4. 블록 이동

### 4.1 좌우 이동
```typescript
function moveLeft(block: Block, board: Board): boolean {
  const newBlock = { ...block, x: block.x - 1 }
  if (isValidPosition(newBlock, board)) {
    block.x--
    return true
  }
  return false
}

function moveRight(block: Block, board: Board): boolean {
  const newBlock = { ...block, x: block.x + 1 }
  if (isValidPosition(newBlock, board)) {
    block.x++
    return true
  }
  return false
}
```

### 4.2 하강
```typescript
function moveDown(block: Block, board: Board): boolean {
  const newBlock = { ...block, y: block.y + 1 }
  if (isValidPosition(newBlock, board)) {
    block.y++
    return true
  }
  return false  // 더 이상 내려갈 수 없음
}
```

### 4.3 하드 드롭
```typescript
function hardDrop(block: Block, board: Board): number {
  let dropDistance = 0
  while (moveDown(block, board)) {
    dropDistance++
  }
  return dropDistance  // 보너스 점수 계산용
}
```

## 5. 블록 회전

### 5.1 회전 알고리즘 (SRS - Super Rotation System)
```typescript
function rotateBlock(block: Block, board: Board): boolean {
  const rotated = {
    ...block,
    shape: rotate90Clockwise(block.shape),
    rotation: (block.rotation + 1) % 4
  }
  
  // 기본 회전 시도
  if (isValidPosition(rotated, board)) {
    Object.assign(block, rotated)
    return true
  }
  
  // Wall Kick 시도 (5가지 오프셋)
  for (const offset of getWallKickOffsets(block.type, block.rotation)) {
    const kicked = {
      ...rotated,
      x: rotated.x + offset.x,
      y: rotated.y + offset.y
    }
    
    if (isValidPosition(kicked, board)) {
      Object.assign(block, kicked)
      return true
    }
  }
  
  return false
}
```

### 5.2 90도 회전 (시계방향)
```typescript
function rotate90Clockwise(shape: number[][]): number[][] {
  const n = shape.length
  const rotated = Array(n).fill(null).map(() => Array(n).fill(0))
  
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      rotated[j][n - 1 - i] = shape[i][j]
    }
  }
  
  return rotated
}
```

## 6. 충돌 감지

### 6.1 유효한 위치 확인
```typescript
function isValidPosition(block: Block, board: Board): boolean {
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      if (block.shape[y][x]) {
        const boardX = block.x + x
        const boardY = block.y + y
        
        // 경계 체크
        if (boardX < 0 || boardX >= 10 || boardY >= 20) {
          return false
        }
        
        // 기존 블록과 충돌 체크
        if (boardY >= 0 && board[boardY][boardX]) {
          return false
        }
      }
    }
  }
  return true
}
```

## 7. 블록 고정

### 7.1 블록을 보드에 고정
```typescript
function lockBlock(block: Block, board: Board) {
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      if (block.shape[y][x]) {
        const boardY = block.y + y
        const boardX = block.x + x
        if (boardY >= 0) {
          board[boardY][boardX] = getBlockTypeNumber(block.type)
        }
      }
    }
  }
}
```

## 8. 줄 제거

### 8.1 완성된 줄 찾기
```typescript
function findCompletedLines(board: Board): number[] {
  const completedLines: number[] = []
  
  for (let y = 0; y < 20; y++) {
    if (board[y].every(cell => cell !== 0)) {
      completedLines.push(y)
    }
  }
  
  return completedLines
}
```

### 8.2 줄 제거 및 내리기
```typescript
function clearLines(board: Board, lines: number[]): void {
  // 아래부터 제거 (인덱스 변경 방지)
  lines.sort((a, b) => b - a)
  
  for (const line of lines) {
    // 해당 줄 제거
    board.splice(line, 1)
    // 맨 위에 빈 줄 추가
    board.unshift(Array(10).fill(0))
  }
}
```

## 9. 게임 오버

### 9.1 게임 오버 조건
```typescript
function isGameOver(block: Block, board: Board): boolean {
  // 새 블록이 초기 위치에 놓일 수 없으면 게임 오버
  return !isValidPosition(block, board)
}
```

### 9.2 보드 높이 확인
```typescript
function getBoardHeight(board: Board): number {
  for (let y = 0; y < 20; y++) {
    if (board[y].some(cell => cell !== 0)) {
      return 20 - y
    }
  }
  return 0
}
```

## 10. 게임 루프

### 10.1 메인 게임 루프
```typescript
function gameLoop() {
  const now = Date.now()
  const delta = now - lastTime
  
  if (delta >= getDropInterval()) {
    if (!moveDown(currentBlock, board)) {
      lockBlock(currentBlock, board)
      const cleared = findCompletedLines(board)
      clearLines(board, cleared)
      updateScore(cleared.length)
      
      currentBlock = getNextBlock()
      if (isGameOver(currentBlock, board)) {
        endGame()
        return
      }
    }
    lastTime = now
  }
  
  requestAnimationFrame(gameLoop)
}
```

### 10.2 속도 계산
```typescript
function getDropInterval(): number {
  // 레벨이 높아질수록 빠르게
  return Math.max(100, 1000 - (level - 1) * 50)
}
```
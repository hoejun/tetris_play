<template>
  <div class="tetris-game">
    <div class="game-info">
      <p>← → 좌우 이동 | ↑ 회전 | ↓ 빠른 낙하 | SPACE 즉시 낙하 | P 일시정지</p>
    </div>

    <div class="game-container">
      <!-- 게임 보드 -->
      <div class="canvas-wrapper" :class="{ danger: isDanger }">
        <canvas
          ref="canvasRef"
          :width="CANVAS_WIDTH"
          :height="CANVAS_HEIGHT"
          class="game-canvas"
        />

        <!-- Phase 6: 콤보 디스플레이 -->
        <div v-if="showCombo && combo > 1" class="combo-display">
          COMBO x{{ combo }}!
        </div>

        <!-- Phase 8: 레벨업 디스플레이 -->
        <div v-if="levelUpEffect" class="levelup-display">
          <div class="levelup-content">
            LEVEL UP!
            <div class="levelup-number">{{ level }}</div>
          </div>
        </div>

        <!-- 일시정지 오버레이 -->
        <div v-if="isPaused && !gameOver" class="pause-overlay">
          <div class="pause-content">
            <h2>PAUSED</h2>
            <p class="pause-hint">P 키 또는 버튼을 눌러 계속하기</p>
            <button @click="togglePause" class="pause-button">
              계속하기
            </button>
          </div>
        </div>

        <!-- 게임 오버 오버레이 -->
        <div v-if="gameOver" class="game-over-overlay">
          <div class="game-over-content">
            <h2>GAME OVER</h2>
            <div class="final-stats">
              <p>최종 점수: <span>{{ score }}</span></p>
              <p>도달 레벨: <span>{{ level }}</span></p>
              <p>제거한 줄: <span>{{ linesCleared }}</span></p>
            </div>
            <button @click="restartGame" class="restart-button">
              다시 시작
            </button>
          </div>
        </div>
      </div>

      <!-- 우측 사이드 패널 -->
      <div class="side-panel">
        <!-- 스코어 -->
        <div class="panel-section score-section">
          <h3>SCORE</h3>
          <div class="score-value">{{ score }}</div>
        </div>

        <!-- 레벨 -->
        <div class="panel-section level-section">
          <h3>LEVEL</h3>
          <div class="level-value">{{ level }}</div>
        </div>

        <!-- 다음 블록 -->
        <div class="panel-section next-section">
          <h3>NEXT</h3>
          <canvas
            ref="nextCanvasRef"
            :width="120"
            :height="120"
            class="next-canvas"
          />
        </div>

        <!-- 조작법 -->
        <div class="panel-section controls-section">
          <h3>CONTROLS</h3>
          <div class="controls">
            <p>← → 이동</p>
            <p>↑ 회전</p>
            <p>↓ 빠른 낙하</p>
            <p>SPACE 즉시 낙하</p>
            <p>P 일시정지</p>
          </div>
          <button @click="togglePause" class="control-button" :disabled="gameOver">
            {{ isPaused ? '▶ 계속하기' : '⏸ 일시정지' }}
          </button>
          <button @click="toggleSound" class="control-button secondary">
            {{ soundEnabled ? '🔊 소리 켜짐' : '🔇 소리 꺼짐' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import sounds from '../utils/sounds.js'

const emit = defineEmits(['level-change'])

// 게임 상수
const COLS = 10
const ROWS = 20
const BLOCK_SIZE = 30
const CANVAS_WIDTH = COLS * BLOCK_SIZE
const CANVAS_HEIGHT = ROWS * BLOCK_SIZE

// Canvas ref
const canvasRef = ref(null)
const nextCanvasRef = ref(null)
let ctx = null
let nextCtx = null
let gameInterval = null

// 게임 상태
const score = ref(0)
const level = ref(1)
const linesCleared = ref(0)
const gameOver = ref(false)
const isPaused = ref(false)
const soundEnabled = ref(true)
const clearingLines = ref([]) // 제거 중인 라인들
const particles = ref([]) // 파티클 효과

// Phase 3: 착지 이펙트
const landingEffect = ref(null) // { x, y, frame, maxFrame }

// Phase 4: 화면 흔들림
const screenShake = ref(0)

// Phase 5: 라인 제거 플래시 & 파티클
const flashEffect = ref(0) // 0-1, 화면 플래시 강도
const clearParticles = ref([]) // 라인 제거 파티클

// Phase 6: 콤보 시스템
const combo = ref(0)
const comboTimer = ref(null)
const showCombo = ref(false)

// Phase 8: 레벨업 이펙트
const levelUpEffect = ref(false)

// Phase 9: 스코어 팝업
const scorePopups = ref([]) // { text, x, y, alpha, frame }

// Phase 7: 위험 알림 상태
const isDanger = ref(false)
const dangerWarned = ref(false)

// 게임 보드 (0: 빈 공간, 1: 블록)
const board = ref(Array.from({ length: ROWS }, () => Array(COLS).fill(0)))

// 레벨별 테마 색상 (배경과 매칭)
const getThemeColors = (level) => {
  const themes = {
    ocean: ['#00ffff', '#00d4ff', '#0099ff', '#66ccff', '#99eeff', '#00b8ff', '#33ccff'],
    desert: ['#ffd700', '#ffaa00', '#ff8800', '#ffcc66', '#ffe4b3', '#ff9900', '#ffbb33'],
    space: ['#ff00ff', '#b19cd9', '#ff6ec7', '#da70d6', '#ee82ee', '#cc55ff', '#ff77ff'],
    cyber: ['#00ffff', '#ff00ff', '#ff0080', '#00ff88', '#ffff00', '#00ddff', '#ff00cc'],
    forest: ['#00ff88', '#88ff00', '#00ffaa', '#66ff99', '#ccffdd', '#44ff77', '#aaff66'],
    volcano: ['#ff0000', '#ff4500', '#ff6600', '#ff8800', '#ffaa00', '#ff2200', '#ff7700']
  }

  const themeList = ['ocean', 'desert', 'space', 'cyber', 'forest', 'volcano']
  const themeKey = themeList[Math.floor((level - 1) / 2) % themeList.length]
  return themes[themeKey]
}

// 테트로미노 모양 정의
const TETROMINOS = [
  {
    name: 'I',
    shape: [[1, 1, 1, 1]],
    colorIndex: 0
  },
  {
    name: 'O',
    shape: [
      [1, 1],
      [1, 1]
    ],
    colorIndex: 1
  },
  {
    name: 'T',
    shape: [
      [0, 1, 0],
      [1, 1, 1]
    ],
    colorIndex: 2
  },
  {
    name: 'S',
    shape: [
      [0, 1, 1],
      [1, 1, 0]
    ],
    colorIndex: 3
  },
  {
    name: 'Z',
    shape: [
      [1, 1, 0],
      [0, 1, 1]
    ],
    colorIndex: 4
  },
  {
    name: 'J',
    shape: [
      [1, 0, 0],
      [1, 1, 1]
    ],
    colorIndex: 5
  },
  {
    name: 'L',
    shape: [
      [0, 0, 1],
      [1, 1, 1]
    ],
    colorIndex: 6
  }
]

// 현재 블록과 다음 블록
const tetromino = ref(null)
const nextTetromino = ref(null)

// 랜덤 테트로미노 생성 (테마 색상 적용)
const getRandomTetromino = () => {
  const template = TETROMINOS[Math.floor(Math.random() * TETROMINOS.length)]
  const themeColors = getThemeColors(level.value)
  return {
    shape: template.shape.map(row => [...row]),
    color: themeColors[template.colorIndex],
    colorIndex: template.colorIndex,
    x: Math.floor(COLS / 2) - Math.floor(template.shape[0].length / 2),
    y: 0
  }
}

// Phase 2: Ghost Piece 위치 계산
const getGhostPosition = () => {
  if (!tetromino.value) return null

  let ghostY = tetromino.value.y
  while (!checkCollision(0, ghostY - tetromino.value.y + 1)) {
    ghostY++
  }
  return ghostY
}

// 극도로 화려한 3D 블록 (Tetris Effect 스타일)
const draw3DBlock = (x, y, color, isClearing = false, isGhost = false) => {
  const size = BLOCK_SIZE
  const time = Date.now() * 0.001
  const pulse = Math.max(0.5, Math.sin(time * 2) * 0.15 + 0.85) // 최소 0.5로 제한

  ctx.save()

  if (isGhost) {
    // Ghost 블록 - 단순하게
    ctx.globalAlpha = 0.15
    ctx.fillStyle = color
    ctx.fillRect(x, y, size, size)
    ctx.strokeStyle = color
    ctx.lineWidth = 2
    ctx.strokeRect(x, y, size, size)
    ctx.restore()
    return
  }

  // 1. 거대한 외곽 글로우 (맥동)
  const outerGlowSize = size * 1.5
  const outerGradient = ctx.createRadialGradient(
    x + size / 2, y + size / 2, 0,
    x + size / 2, y + size / 2, outerGlowSize
  )
  outerGradient.addColorStop(0, color + 'AA')
  outerGradient.addColorStop(0.4, color + '55')
  outerGradient.addColorStop(1, color + '00')
  ctx.fillStyle = outerGradient
  ctx.fillRect(x - outerGlowSize / 2, y - outerGlowSize / 2, size + outerGlowSize, size + outerGlowSize)

  // 2. 중간 글로우 레이어
  ctx.shadowBlur = 25 * pulse
  ctx.shadowColor = color
  ctx.fillStyle = color
  ctx.fillRect(x, y, size, size)

  // 3. 메인 블록 그라디언트 (중심이 밝게)
  const mainGradient = ctx.createRadialGradient(
    x + size * 0.3, y + size * 0.3, 0,
    x + size / 2, y + size / 2, size * 0.8
  )
  mainGradient.addColorStop(0, '#ffffff')
  mainGradient.addColorStop(0.3, color)
  mainGradient.addColorStop(0.7, color)
  mainGradient.addColorStop(1, color + 'CC')
  ctx.fillStyle = mainGradient
  ctx.fillRect(x, y, size, size)

  // 4. 상단 하이라이트 (유리 같은 효과)
  const highlightGradient = ctx.createLinearGradient(x, y, x, y + size * 0.4)
  highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.7)')
  highlightGradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.3)')
  highlightGradient.addColorStop(1, 'rgba(255, 255, 255, 0)')
  ctx.fillStyle = highlightGradient
  ctx.fillRect(x + size * 0.1, y, size * 0.8, size * 0.4)

  // 5. 하단 그림자
  const shadowGradient = ctx.createLinearGradient(x, y + size * 0.6, x, y + size)
  shadowGradient.addColorStop(0, 'rgba(0, 0, 0, 0)')
  shadowGradient.addColorStop(1, 'rgba(0, 0, 0, 0.6)')
  ctx.fillStyle = shadowGradient
  ctx.fillRect(x, y + size * 0.6, size, size * 0.4)

  // 6. 네온 테두리 (이중)
  ctx.shadowBlur = 15
  ctx.shadowColor = color
  ctx.strokeStyle = color
  ctx.lineWidth = 3
  ctx.strokeRect(x + 1, y + 1, size - 2, size - 2)

  ctx.shadowBlur = 8
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 1
  ctx.strokeRect(x + 2, y + 2, size - 4, size - 4)

  // 7. 코어 글로우 (중심 밝은 점)
  const coreSize = size * 0.2
  const coreGradient = ctx.createRadialGradient(
    x + size / 2, y + size / 2, 0,
    x + size / 2, y + size / 2, coreSize
  )
  coreGradient.addColorStop(0, '#ffffff')
  coreGradient.addColorStop(0.5, color + 'AA')
  coreGradient.addColorStop(1, color + '00')
  ctx.fillStyle = coreGradient
  ctx.beginPath()
  ctx.arc(x + size / 2, y + size / 2, coreSize * pulse, 0, Math.PI * 2)
  ctx.fill()

  // 8. 클리어링 효과 (폭발)
  if (isClearing) {
    const clearPulse = Math.sin(time * 10) * 0.5 + 0.5
    ctx.shadowBlur = 40
    ctx.shadowColor = '#ffffff'
    ctx.fillStyle = `rgba(255, 255, 255, ${0.8 * clearPulse})`
    ctx.fillRect(x, y, size, size)

    // 추가 글로우 링
    for (let i = 0; i < 3; i++) {
      const ringSize = size * (1 + i * 0.3) * clearPulse
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.5 - i * 0.15})`
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(x + size / 2, y + size / 2, ringSize / 2, 0, Math.PI * 2)
      ctx.stroke()
    }
  }

  ctx.shadowBlur = 0
  ctx.restore()
}

// 게임 보드 그리기
const drawBoard = () => {
  if (!ctx) return

  // Phase 4: 화면 흔들림 적용
  ctx.save()
  if (screenShake.value > 0) {
    const offsetX = (Math.random() - 0.5) * screenShake.value
    const offsetY = (Math.random() - 0.5) * screenShake.value
    ctx.translate(offsetX, offsetY)
  }

  // 배경 그라디언트
  const bgGradient = ctx.createLinearGradient(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

  // Phase 7: 위험 알림 - 붉은 배경
  if (isDanger.value) {
    bgGradient.addColorStop(0, '#200510')
    bgGradient.addColorStop(0.5, '#3a0a25')
    bgGradient.addColorStop(1, '#200510')
  } else {
    bgGradient.addColorStop(0, '#0a0520')
    bgGradient.addColorStop(0.5, '#1a0a35')
    bgGradient.addColorStop(1, '#0a0520')
  }
  ctx.fillStyle = bgGradient
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

  // Phase 7: 위험 알림 - Pulsing 오버레이
  if (isDanger.value) {
    const pulseAlpha = Math.sin(Date.now() / 200) * 0.1 + 0.1
    ctx.fillStyle = `rgba(255, 0, 64, ${pulseAlpha})`
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
  }

  // 화려한 그리드 그리기
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const x = col * BLOCK_SIZE
      const y = row * BLOCK_SIZE

      // 그리드 라인
      if (isDanger.value) {
        ctx.strokeStyle = `rgba(255, 0, 64, ${0.1 + (row / ROWS) * 0.2})`
      } else {
        ctx.strokeStyle = `rgba(0, 240, 240, ${0.1 + (row / ROWS) * 0.2})`
      }
      ctx.lineWidth = 1
      ctx.strokeRect(x, y, BLOCK_SIZE, BLOCK_SIZE)

      // 고정된 블록 그리기
      if (board.value[row][col]) {
        const isClearing = clearingLines.value.includes(row)
        const blockColor = board.value[row][col] === 1 ? '#8844ff' : board.value[row][col]
        draw3DBlock(x, y, blockColor, isClearing)
      }
    }
  }

  // Phase 3: 착지 충격파 그리기
  if (landingEffect.value) {
    const { x, y, frame, maxFrame } = landingEffect.value
    const progress = frame / maxFrame
    const radius = progress * BLOCK_SIZE * 3
    const alpha = 1 - progress

    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha * 0.8})`
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.stroke()

    ctx.strokeStyle = `rgba(0, 240, 240, ${alpha * 0.6})`
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(x, y, radius * 0.7, 0, Math.PI * 2)
    ctx.stroke()
  }

  // Phase 5: 라인 제거 파티클 그리기
  clearParticles.value.forEach(particle => {
    ctx.save()
    ctx.translate(particle.x, particle.y)
    ctx.rotate(particle.rotation)
    ctx.globalAlpha = particle.alpha
    ctx.fillStyle = particle.color
    ctx.shadowBlur = 15
    ctx.shadowColor = particle.color
    ctx.fillRect(-5, -5, 10, 10)
    ctx.restore()
  })

  // Phase 9: 스코어 팝업 그리기
  scorePopups.value.forEach(popup => {
    ctx.save()
    ctx.globalAlpha = popup.alpha
    ctx.font = 'bold 24px Arial'
    ctx.fillStyle = '#00f5ff'
    ctx.shadowBlur = 20
    ctx.shadowColor = '#00f5ff'
    ctx.textAlign = 'center'
    ctx.fillText(popup.text, popup.x, popup.y)
    ctx.restore()
  })

  // Phase 5: 화면 플래시 렌더링
  if (flashEffect.value > 0) {
    ctx.fillStyle = `rgba(255, 255, 255, ${flashEffect.value * 0.5})`
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
  }

  ctx.restore()
}

// Phase 2: Ghost Piece 그리기
const drawGhostPiece = () => {
  if (!ctx || !tetromino.value) return

  const ghostY = getGhostPosition()
  if (ghostY === null || ghostY === tetromino.value.y) return

  const { shape, x, color } = tetromino.value

  shape.forEach((row, rowIndex) => {
    row.forEach((value, colIndex) => {
      if (value) {
        const drawX = (x + colIndex) * BLOCK_SIZE
        const drawY = (ghostY + rowIndex) * BLOCK_SIZE
        draw3DBlock(drawX, drawY, color, false, true) // isGhost = true
      }
    })
  })
}

// 테트로미노 그리기
const drawTetromino = () => {
  if (!ctx || !tetromino.value) return

  const { shape, x, y, color } = tetromino.value

  shape.forEach((row, rowIndex) => {
    row.forEach((value, colIndex) => {
      if (value) {
        const drawX = (x + colIndex) * BLOCK_SIZE
        const drawY = (y + rowIndex) * BLOCK_SIZE
        draw3DBlock(drawX, drawY, color)
      }
    })
  })
}

// 3D 블록 그리기 (다음 블록용)
const draw3DBlockNext = (x, y, size, color) => {
  // 메인 색상
  nextCtx.fillStyle = color
  nextCtx.fillRect(x, y, size, size)

  // 라이트 효과
  const gradient1 = nextCtx.createLinearGradient(x, y, x + size / 2, y + size / 2)
  gradient1.addColorStop(0, 'rgba(255, 255, 255, 0.4)')
  gradient1.addColorStop(1, 'rgba(255, 255, 255, 0)')
  nextCtx.fillStyle = gradient1
  nextCtx.fillRect(x, y, size / 2, size / 2)

  // 쉐도우 효과
  const gradient2 = nextCtx.createLinearGradient(x + size / 2, y + size / 2, x + size, y + size)
  gradient2.addColorStop(0, 'rgba(0, 0, 0, 0)')
  gradient2.addColorStop(1, 'rgba(0, 0, 0, 0.5)')
  nextCtx.fillStyle = gradient2
  nextCtx.fillRect(x + size / 2, y + size / 2, size / 2, size / 2)

  // 테두리
  nextCtx.strokeStyle = 'rgba(255, 255, 255, 0.6)'
  nextCtx.lineWidth = 2
  nextCtx.strokeRect(x, y, size, size)

  // 글로우 효과
  nextCtx.shadowBlur = 10
  nextCtx.shadowColor = color
  nextCtx.strokeStyle = color
  nextCtx.lineWidth = 1
  nextCtx.strokeRect(x, y, size, size)
  nextCtx.shadowBlur = 0
}

// 다음 블록 그리기
const drawNextTetromino = () => {
  if (!nextCtx || !nextTetromino.value) return

  const canvas = nextCanvasRef.value

  // 배경 그라디언트
  const bgGradient = nextCtx.createRadialGradient(
    canvas.width / 2, canvas.height / 2, 0,
    canvas.width / 2, canvas.height / 2, canvas.width / 2
  )
  bgGradient.addColorStop(0, '#1a0a35')
  bgGradient.addColorStop(1, '#0a0520')
  nextCtx.fillStyle = bgGradient
  nextCtx.fillRect(0, 0, canvas.width, canvas.height)

  const { shape, color } = nextTetromino.value
  const blockSize = 25
  const offsetX = (canvas.width - shape[0].length * blockSize) / 2
  const offsetY = (canvas.height - shape.length * blockSize) / 2

  shape.forEach((row, rowIndex) => {
    row.forEach((value, colIndex) => {
      if (value) {
        const x = offsetX + colIndex * blockSize
        const y = offsetY + rowIndex * blockSize
        draw3DBlockNext(x, y, blockSize, color)
      }
    })
  })
}

// 화면 렌더링
const render = () => {
  drawBoard()
  drawGhostPiece() // Phase 2: Ghost piece 먼저 그리기
  drawTetromino()
  drawNextTetromino()
}

// 충돌 감지
const checkCollision = (offsetX = 0, offsetY = 0) => {
  const { shape, x, y } = tetromino.value

  for (let row = 0; row < shape.length; row++) {
    for (let col = 0; col < shape[row].length; col++) {
      if (shape[row][col]) {
        const newX = x + col + offsetX
        const newY = y + row + offsetY

        // 벽 충돌 체크
        if (newX < 0 || newX >= COLS || newY >= ROWS) {
          return true
        }

        // 보드의 다른 블록과 충돌 체크
        if (newY >= 0 && board.value[newY][newX]) {
          return true
        }
      }
    }
  }

  return false
}

// 좌우 이동
const moveTetromino = (direction) => {
  const offset = direction === 'left' ? -1 : 1

  if (!checkCollision(offset, 0)) {
    tetromino.value.x += offset
    sounds.move()
    render()
  }
}

// 블록을 보드에 고정
const lockTetromino = () => {
  const { shape, x, y, color } = tetromino.value

  shape.forEach((row, rowIndex) => {
    row.forEach((value, colIndex) => {
      if (value) {
        const boardY = y + rowIndex
        const boardX = x + colIndex
        if (boardY >= 0 && boardY < ROWS && boardX >= 0 && boardX < COLS) {
          board.value[boardY][boardX] = color // 색상 저장
        }
      }
    })
  })

  // Phase 3: 착지 이펙트
  const centerX = (x + shape[0].length / 2) * BLOCK_SIZE
  const centerY = (y + shape.length / 2) * BLOCK_SIZE
  landingEffect.value = { x: centerX, y: centerY, frame: 0, maxFrame: 30 }

  // 착지 사운드
  sounds.lock()

  // 완성된 줄 제거
  clearLines()
}

// 파티클 생성 (최적화: 최소한만 사용)
const createParticles = (row) => {
  // 성능 최적화를 위해 파티클 제거
  // 깜빡임 효과만으로 충분함
}

// 완성된 줄 제거
const clearLines = () => {
  const linesToClear = []

  // 완성된 줄 찾기
  for (let row = ROWS - 1; row >= 0; row--) {
    if (board.value[row].every(cell => cell !== 0)) {
      linesToClear.push(row)
    }
  }

  if (linesToClear.length > 0) {
    // 사운드 재생
    sounds.clearLine(linesToClear.length)

    // Phase 5: 화면 플래시 (테트리스는 더 강렬하게)
    flashEffect.value = linesToClear.length >= 4 ? 1.5 : 1.0

    // Phase 5: 파티클 생성
    linesToClear.forEach(row => {
      for (let i = 0; i < 30; i++) {
        const col = Math.random() * COLS
        clearParticles.value.push({
          x: col * BLOCK_SIZE + BLOCK_SIZE / 2,
          y: row * BLOCK_SIZE + BLOCK_SIZE / 2,
          vx: (Math.random() - 0.5) * 10,
          vy: (Math.random() - 0.5) * 10 - 5,
          color: ['#00f5ff', '#ff00ff', '#00ff41', '#ffed00'][Math.floor(Math.random() * 4)],
          alpha: 1,
          rotation: Math.random() * Math.PI * 2,
          rotationSpeed: (Math.random() - 0.5) * 0.3
        })
      }
    })

    // Phase 6: 콤보 시스템
    combo.value++
    showCombo.value = true
    setTimeout(() => {
      showCombo.value = false
    }, 1000)

    // 콤보 타이머 리셋
    if (comboTimer.value) {
      clearTimeout(comboTimer.value)
    }
    comboTimer.value = setTimeout(() => {
      combo.value = 0
    }, 3000)

    // 클리어링 애니메이션 (깜빡임만)
    clearingLines.value = linesToClear

    // 애니메이션 후 실제 제거 (100ms로 더 단축)
    setTimeout(() => {
      linesToClear.forEach(() => {
        // 완성된 줄 제거
        board.value.splice(linesToClear[0], 1)
        // 맨 위에 빈 줄 추가
        board.value.unshift(Array(COLS).fill(0))
      })

      clearingLines.value = []

      // 스코어 업데이트
      const points = [0, 100, 300, 500, 800]
      const baseScore = points[linesToClear.length] * level.value
      const comboBonus = combo.value > 1 ? combo.value * 50 : 0
      const totalScore = baseScore + comboBonus

      score.value += totalScore
      linesCleared.value += linesToClear.length

      // Phase 9: 스코어 팝업
      scorePopups.value.push({
        text: `+${totalScore}`,
        x: CANVAS_WIDTH / 2,
        y: CANVAS_HEIGHT / 3,
        alpha: 1,
        frame: 0
      })

      if (comboBonus > 0) {
        scorePopups.value.push({
          text: `COMBO x${combo.value}!`,
          x: CANVAS_WIDTH / 2,
          y: CANVAS_HEIGHT / 3 + 30,
          alpha: 1,
          frame: 0
        })
      }

      // 레벨 업
      const oldLevel = level.value
      const newLevel = Math.floor(linesCleared.value / 10) + 1
      if (newLevel > level.value) {
        level.value = newLevel
        updateGameSpeed()
        sounds.levelUp() // 레벨업 사운드

        // Phase 8: 레벨업 이펙트
        levelUpEffect.value = true
        setTimeout(() => {
          levelUpEffect.value = false
        }, 500)
      }

      render()
    }, 100) // 더 빠르게
  } else {
    // 라인을 제거하지 못했으면 콤보 리셋
    // (일정 시간 후 자동으로 리셋됨)
  }
}

// 게임 속도 업데이트
const updateGameSpeed = () => {
  if (gameInterval) {
    clearInterval(gameInterval)
    const speed = Math.max(100, 1000 - (level.value - 1) * 100)
    gameInterval = setInterval(moveDown, speed)
  }
}

// 새 블록 생성
const spawnNewTetromino = () => {
  tetromino.value = nextTetromino.value
  nextTetromino.value = getRandomTetromino()

  // 게임 오버 체크 (새 블록이 생성될 위치에 이미 블록이 있으면)
  if (checkCollision(0, 0)) {
    gameOver.value = true
    stopGame()
    sounds.gameOver()
  }
}

// 블록 회전 (시계방향 90도)
const rotateTetromino = () => {
  const { shape } = tetromino.value

  // 행렬 전치 후 각 행을 반전시켜 90도 회전
  const rotated = shape[0].map((_, colIndex) =>
    shape.map(row => row[colIndex]).reverse()
  )

  // 임시로 회전된 모양 저장
  const originalShape = tetromino.value.shape
  tetromino.value.shape = rotated

  // 회전 후 충돌 체크
  if (checkCollision(0, 0)) {
    // 충돌하면 원래 모양으로 복구
    tetromino.value.shape = originalShape
  } else {
    // 충돌하지 않으면 사운드 재생 및 렌더링
    sounds.rotate()
    render()
  }
}

// 블록 아래로 이동
const moveDown = () => {
  if (!checkCollision(0, 1)) {
    tetromino.value.y++
  } else {
    // 바닥이나 다른 블록에 닿으면 고정
    lockTetromino()
    spawnNewTetromino()
  }
  render()
}

// Phase 10: 애니메이션 루프 (모든 이펙트 업데이트)
let animationFrameId = null
const updateEffects = () => {
  // Phase 3: 착지 이펙트 업데이트
  if (landingEffect.value) {
    landingEffect.value.frame++
    if (landingEffect.value.frame >= landingEffect.value.maxFrame) {
      landingEffect.value = null
    }
  }

  // Phase 4: 화면 흔들림 감소
  if (screenShake.value > 0) {
    screenShake.value *= 0.9
    if (screenShake.value < 0.1) screenShake.value = 0
  }

  // Phase 5: 플래시 효과 감소
  if (flashEffect.value > 0) {
    flashEffect.value *= 0.85
    if (flashEffect.value < 0.01) flashEffect.value = 0
  }

  // Phase 5: 파티클 업데이트
  clearParticles.value = clearParticles.value.filter(particle => {
    particle.x += particle.vx
    particle.y += particle.vy
    particle.vy += 0.5 // 중력
    particle.rotation += particle.rotationSpeed
    particle.alpha -= 0.02
    return particle.alpha > 0
  })

  // Phase 10: 파티클 개수 제한
  if (clearParticles.value.length > 50) {
    clearParticles.value = clearParticles.value.slice(-50)
  }

  // Phase 9: 스코어 팝업 업데이트
  scorePopups.value = scorePopups.value.filter(popup => {
    popup.frame++
    popup.y -= 2
    popup.alpha -= 0.02
    return popup.alpha > 0
  })

  // Phase 7: 위험 상태 체크
  const wasDanger = isDanger.value
  isDanger.value = false
  for (let row = 0; row < 5; row++) {
    if (board.value[row].some(cell => cell !== 0)) {
      isDanger.value = true
      break
    }
  }

  // 위험 상태 진입 시 경고음 (한 번만)
  if (isDanger.value && !wasDanger && !dangerWarned.value) {
    sounds.warning()
    dangerWarned.value = true
  } else if (!isDanger.value) {
    dangerWarned.value = false
  }

  // 렌더링
  if (!gameOver.value && !isPaused.value) {
    render()
  }

  // 다음 프레임 요청
  animationFrameId = requestAnimationFrame(updateEffects)
}

// 애니메이션 시작
const startAnimation = () => {
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId)
  }
  updateEffects()
}

// 애니메이션 정지
const stopAnimation = () => {
  if (animationFrameId) {
    cancelAnimationFrame(animationFrameId)
    animationFrameId = null
  }
}

// 하드 드롭 (즉시 바닥으로)
const hardDrop = () => {
  let dropDistance = 0
  while (!checkCollision(0, 1)) {
    tetromino.value.y++
    dropDistance++
  }

  // Phase 4: 화면 흔들림
  screenShake.value = Math.min(dropDistance * 0.3, 10)

  // 하드 드롭 사운드
  sounds.hardDrop()

  // 드롭 보너스 점수
  const bonusScore = dropDistance * 2
  score.value += bonusScore

  // Phase 9: 스코어 팝업
  if (bonusScore > 0) {
    scorePopups.value.push({
      text: `+${bonusScore}`,
      x: CANVAS_WIDTH / 2,
      y: CANVAS_HEIGHT / 2,
      alpha: 1,
      frame: 0
    })
  }

  // 즉시 고정
  lockTetromino()
  spawnNewTetromino()
  render()
}

// 게임 루프 시작
const startGame = () => {
  if (gameInterval) {
    clearInterval(gameInterval)
  }
  const speed = Math.max(100, 1000 - (level.value - 1) * 100)
  gameInterval = setInterval(moveDown, speed)
  startAnimation() // Phase 10: 애니메이션 시작
}

// 게임 루프 정지
const stopGame = () => {
  if (gameInterval) {
    clearInterval(gameInterval)
    gameInterval = null
  }
  stopAnimation() // Phase 10: 애니메이션 정지
}

// 일시정지 토글
const togglePause = () => {
  if (gameOver.value) return

  isPaused.value = !isPaused.value

  if (isPaused.value) {
    stopGame()
    sounds.pause()
  } else {
    startGame()
    sounds.resume()
  }
}

// 사운드 토글
const toggleSound = () => {
  soundEnabled.value = !soundEnabled.value
  sounds.toggle(soundEnabled.value)
}

// 게임 재시작
const restartGame = () => {
  // 게임 상태 초기화
  gameOver.value = false
  isPaused.value = false
  score.value = 0
  level.value = 1
  linesCleared.value = 0
  clearingLines.value = []
  particles.value = []

  // 새로운 이펙트 상태 초기화
  landingEffect.value = null
  screenShake.value = 0
  flashEffect.value = 0
  clearParticles.value = []
  combo.value = 0
  if (comboTimer.value) {
    clearTimeout(comboTimer.value)
    comboTimer.value = null
  }
  showCombo.value = false
  levelUpEffect.value = false
  scorePopups.value = []
  isDanger.value = false
  dangerWarned.value = false

  // 보드 초기화
  board.value = Array.from({ length: ROWS }, () => Array(COLS).fill(0))

  // 블록 재생성
  tetromino.value = getRandomTetromino()
  nextTetromino.value = getRandomTetromino()

  // 렌더링
  render()

  // 게임 재시작
  startGame()

  // 초기 레벨 전달
  emit('level-change', level.value)
}

// 키보드 이벤트 핸들러
const handleKeyPress = (event) => {
  // P 키는 일시정지/재개 토글 (게임 오버가 아닐 때만)
  if ((event.key === 'p' || event.key === 'P') && !gameOver.value) {
    event.preventDefault()
    togglePause()
    return
  }

  // 게임 오버 또는 일시정지 상태에서는 입력 무시
  if (gameOver.value || isPaused.value) return

  switch (event.key) {
    case 'ArrowLeft':
      event.preventDefault()
      moveTetromino('left')
      break
    case 'ArrowRight':
      event.preventDefault()
      moveTetromino('right')
      break
    case 'ArrowUp':
      event.preventDefault()
      rotateTetromino()
      break
    case 'ArrowDown':
      event.preventDefault()
      moveDown()
      break
    case ' ':
    case 'Spacebar':
      event.preventDefault()
      hardDrop()
      break
  }
}

// 레벨 변경 감지
watch(level, (newLevel) => {
  emit('level-change', newLevel)
})

// 컴포넌트 마운트
onMounted(() => {
  ctx = canvasRef.value.getContext('2d')
  nextCtx = nextCanvasRef.value.getContext('2d')

  // 초기 블록 생성
  tetromino.value = getRandomTetromino()
  nextTetromino.value = getRandomTetromino()

  render()

  // 키보드 이벤트 리스너 추가
  window.addEventListener('keydown', handleKeyPress)

  // 게임 시작
  startGame()

  // 초기 레벨 전달
  emit('level-change', level.value)
})

// 컴포넌트 언마운트
onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeyPress)
  stopGame()
  if (comboTimer.value) {
    clearTimeout(comboTimer.value)
  }
})
</script>

<style scoped>
.tetris-game {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  position: relative;
  z-index: 1;
}

.game-info {
  background: linear-gradient(135deg, rgba(10, 5, 32, 0.95), rgba(26, 10, 53, 0.95));
  padding: 15px 30px;
  border-radius: 15px;
  border: 2px solid transparent;
  background-clip: padding-box;
  box-shadow:
    0 0 20px rgba(0, 240, 240, 0.3),
    0 4px 15px rgba(0, 0, 0, 0.5),
    inset 0 0 20px rgba(0, 240, 240, 0.05);
  position: relative;
  overflow: hidden;
}

.game-info::before {
  content: '';
  position: absolute;
  inset: 0;
  padding: 2px;
  border-radius: 15px;
  background: linear-gradient(135deg, #00f0f0, #a000f0, #ff006e, #00f0f0);
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  animation: borderSlide 3s linear infinite;
}

@keyframes borderSlide {
  0% {
    background-position: 0% 50%;
  }
  100% {
    background-position: 100% 50%;
  }
}

.game-info p {
  margin: 0;
  font-size: 1.1rem;
  color: #ffffff;
  font-weight: bold;
  text-shadow: 0 0 10px rgba(0, 240, 240, 0.5);
  position: relative;
  z-index: 1;
}

.game-container {
  display: flex;
  gap: 30px;
  align-items: flex-start;
}

.canvas-wrapper {
  position: relative;
}

/* Phase 7: 위험 상태 테두리 */
.canvas-wrapper.danger .game-canvas {
  border-color: #ff0040;
  box-shadow:
    0 0 30px rgba(255, 0, 64, 0.8),
    0 0 60px rgba(255, 0, 64, 0.6),
    0 10px 30px rgba(0, 0, 0, 0.5);
  animation: dangerPulse 0.5s ease-in-out infinite;
}

@keyframes dangerPulse {
  0%, 100% {
    box-shadow:
      0 0 30px rgba(255, 0, 64, 0.8),
      0 0 60px rgba(255, 0, 64, 0.6),
      0 10px 30px rgba(0, 0, 0, 0.5);
  }
  50% {
    box-shadow:
      0 0 50px rgba(255, 0, 64, 1),
      0 0 100px rgba(255, 0, 64, 0.8),
      0 10px 30px rgba(0, 0, 0, 0.5);
  }
}

.game-canvas {
  border: 4px solid transparent;
  border-radius: 8px;
  background: linear-gradient(#0a0520, #0a0520) padding-box,
              linear-gradient(135deg, #00f0f0, #a000f0, #ff006e, #f0f000, #00f0f0) border-box;
  box-shadow:
    0 0 20px rgba(0, 240, 240, 0.4),
    0 0 40px rgba(160, 0, 240, 0.3),
    0 10px 30px rgba(0, 0, 0, 0.5);
  cursor: default;
  animation: borderGlow 3s ease-in-out infinite;
}

@keyframes borderGlow {
  0%, 100% {
    box-shadow:
      0 0 20px rgba(0, 240, 240, 0.4),
      0 0 40px rgba(160, 0, 240, 0.3),
      0 10px 30px rgba(0, 0, 0, 0.5);
  }
  50% {
    box-shadow:
      0 0 30px rgba(0, 240, 240, 0.6),
      0 0 60px rgba(160, 0, 240, 0.5),
      0 10px 30px rgba(0, 0, 0, 0.5);
  }
}

.game-over-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.95);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  animation: fadeIn 0.5s ease-in;
}

@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

.game-over-content {
  text-align: center;
  padding: 40px;
  animation: slideUp 0.5s ease-out;
}

@keyframes slideUp {
  from {
    transform: translateY(30px);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

.game-over-content h2 {
  color: #ff006e;
  font-size: 3rem;
  margin: 0 0 30px 0;
  text-shadow: 0 0 20px rgba(255, 0, 110, 0.8),
               0 0 40px rgba(255, 0, 110, 0.5);
  animation: pulse 1.5s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% {
    text-shadow: 0 0 20px rgba(255, 0, 110, 0.8),
                 0 0 40px rgba(255, 0, 110, 0.5);
  }
  50% {
    text-shadow: 0 0 30px rgba(255, 0, 110, 1),
                 0 0 60px rgba(255, 0, 110, 0.8);
  }
}

.final-stats {
  margin: 30px 0;
}

.final-stats p {
  color: #ffffff;
  font-size: 1.3rem;
  margin: 15px 0;
}

.final-stats span {
  color: #00f0f0;
  font-weight: bold;
  font-size: 1.5rem;
  text-shadow: 0 0 10px rgba(0, 240, 240, 0.5);
}

.restart-button {
  background: linear-gradient(135deg, #00f0f0 0%, #00b8b8 100%);
  color: #000000;
  border: none;
  padding: 15px 40px;
  font-size: 1.2rem;
  font-weight: bold;
  border-radius: 10px;
  cursor: pointer;
  box-shadow: 0 4px 15px rgba(0, 240, 240, 0.4);
  transition: all 0.3s ease;
  margin-top: 20px;
}

.restart-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(0, 240, 240, 0.6);
  background: linear-gradient(135deg, #00ffff 0%, #00d0d0 100%);
}

.restart-button:active {
  transform: translateY(0);
}

/* 일시정지 오버레이 */
.pause-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  backdrop-filter: blur(10px);
  animation: fadeIn 0.3s ease-in;
}

.pause-content {
  text-align: center;
  padding: 40px;
}

.pause-content h2 {
  color: #00f0f0;
  font-size: 3rem;
  margin: 0 0 20px 0;
  text-shadow: 0 0 20px rgba(0, 240, 240, 0.8),
               0 0 40px rgba(0, 240, 240, 0.5);
  animation: pulse 1.5s ease-in-out infinite;
}

.pause-hint {
  color: #ffffff;
  font-size: 1.1rem;
  margin: 20px 0;
  opacity: 0.8;
}

.pause-button {
  background: linear-gradient(135deg, #00f0f0 0%, #00b8b8 100%);
  color: #000000;
  border: none;
  padding: 15px 40px;
  font-size: 1.2rem;
  font-weight: bold;
  border-radius: 10px;
  cursor: pointer;
  box-shadow: 0 4px 15px rgba(0, 240, 240, 0.4);
  transition: all 0.3s ease;
  margin-top: 20px;
}

.pause-button:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(0, 240, 240, 0.6);
  background: linear-gradient(135deg, #00ffff 0%, #00d0d0 100%);
}

.pause-button:active {
  transform: translateY(0);
}

/* 컨트롤 버튼 */
.control-button {
  width: 100%;
  background: linear-gradient(135deg, #00f0f0 0%, #00b8b8 100%);
  color: #000000;
  border: none;
  padding: 12px 20px;
  font-size: 1rem;
  font-weight: bold;
  border-radius: 8px;
  cursor: pointer;
  box-shadow: 0 4px 15px rgba(0, 240, 240, 0.3);
  transition: all 0.3s ease;
  margin-top: 15px;
  position: relative;
  z-index: 2;
}

.control-button:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(0, 240, 240, 0.5);
  background: linear-gradient(135deg, #00ffff 0%, #00d0d0 100%);
}

.control-button:active:not(:disabled) {
  transform: translateY(0);
}

.control-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.control-button.secondary {
  background: linear-gradient(135deg, #a000f0 0%, #8000c0 100%);
  box-shadow: 0 4px 15px rgba(160, 0, 240, 0.3);
}

.control-button.secondary:hover:not(:disabled) {
  background: linear-gradient(135deg, #b000ff 0%, #9000d0 100%);
  box-shadow: 0 6px 20px rgba(160, 0, 240, 0.5);
}

.side-panel {
  display: flex;
  flex-direction: column;
  gap: 20px;
  min-width: 200px;
}

.panel-section {
  background: linear-gradient(135deg, rgba(10, 5, 32, 0.9), rgba(26, 10, 53, 0.9));
  border: 2px solid transparent;
  border-radius: 10px;
  padding: 20px;
  backdrop-filter: blur(10px);
  box-shadow:
    0 0 20px rgba(0, 240, 240, 0.2),
    inset 0 0 20px rgba(0, 240, 240, 0.05);
  position: relative;
  overflow: hidden;
}

.panel-section::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  border-radius: 10px;
  padding: 2px;
  background: linear-gradient(135deg, #00f0f0, #a000f0, #ff006e);
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  opacity: 0.5;
  animation: borderRotate 3s linear infinite;
}

@keyframes borderRotate {
  0% {
    filter: hue-rotate(0deg);
  }
  100% {
    filter: hue-rotate(360deg);
  }
}

.panel-section h3 {
  margin: 0 0 15px 0;
  color: #00f0f0;
  font-size: 1.2rem;
  text-align: center;
  letter-spacing: 3px;
  text-shadow:
    0 0 10px rgba(0, 240, 240, 0.8),
    0 0 20px rgba(0, 240, 240, 0.4);
  position: relative;
  z-index: 1;
}

.score-value,
.level-value {
  text-align: center;
  font-size: 2.5rem;
  font-weight: bold;
  background: linear-gradient(135deg, #00f0f0, #00ffff, #00f0f0);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  filter: drop-shadow(0 0 20px rgba(0, 240, 240, 0.8));
  animation: scoreGlow 2s ease-in-out infinite;
  position: relative;
  z-index: 1;
}

@keyframes scoreGlow {
  0%, 100% {
    filter: drop-shadow(0 0 20px rgba(0, 240, 240, 0.8));
  }
  50% {
    filter: drop-shadow(0 0 30px rgba(0, 240, 240, 1));
  }
}

.next-canvas {
  display: block;
  margin: 0 auto;
  background: #000000;
  border-radius: 5px;
  border: 2px solid transparent;
  background: linear-gradient(#0a0520, #0a0520) padding-box,
              linear-gradient(135deg, #00f0f0, #a000f0) border-box;
  box-shadow:
    0 0 15px rgba(0, 240, 240, 0.3),
    inset 0 0 10px rgba(0, 240, 240, 0.1);
  position: relative;
  z-index: 1;
}

.controls {
  color: #ffffff;
  font-size: 0.9rem;
}

.controls p {
  margin: 8px 0;
  padding: 10px;
  background: linear-gradient(90deg, rgba(0, 240, 240, 0.1), rgba(160, 0, 240, 0.1));
  border-radius: 8px;
  text-align: center;
  border: 1px solid rgba(0, 240, 240, 0.3);
  box-shadow: 0 0 10px rgba(0, 240, 240, 0.1);
  transition: all 0.3s ease;
  position: relative;
  z-index: 1;
}

.controls p:hover {
  background: linear-gradient(90deg, rgba(0, 240, 240, 0.2), rgba(160, 0, 240, 0.2));
  border-color: rgba(0, 240, 240, 0.5);
  box-shadow: 0 0 15px rgba(0, 240, 240, 0.3);
  transform: translateX(5px);
}

/* Phase 6: 콤보 디스플레이 */
.combo-display {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 3rem;
  font-weight: bold;
  color: #ffed00;
  text-shadow:
    0 0 20px rgba(255, 237, 0, 1),
    0 0 40px rgba(255, 237, 0, 0.8),
    0 0 60px rgba(255, 237, 0, 0.6);
  animation: comboSlide 1s ease-out;
  pointer-events: none;
  z-index: 100;
}

@keyframes comboSlide {
  0% {
    transform: translate(-50%, -100%);
    opacity: 0;
  }
  20% {
    opacity: 1;
  }
  80% {
    opacity: 1;
  }
  100% {
    transform: translate(-50%, -50%);
    opacity: 0;
  }
}

/* Phase 8: 레벨업 디스플레이 */
.levelup-display {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(10px);
  animation: levelupFade 0.5s ease-in-out;
  pointer-events: none;
  z-index: 99;
}

.levelup-content {
  text-align: center;
  font-size: 4rem;
  font-weight: bold;
  color: #00f5ff;
  text-shadow:
    0 0 30px rgba(0, 245, 255, 1),
    0 0 60px rgba(0, 245, 255, 0.8),
    0 0 90px rgba(0, 245, 255, 0.6);
  animation: levelupPulse 0.5s ease-in-out;
}

.levelup-number {
  font-size: 6rem;
  margin-top: 20px;
  background: linear-gradient(135deg, #00f5ff, #ff00ff, #00ff41);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  animation: levelupScale 0.5s ease-in-out;
}

@keyframes levelupFade {
  0%, 100% {
    opacity: 0;
  }
  50% {
    opacity: 1;
  }
}

@keyframes levelupPulse {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.2);
  }
}

@keyframes levelupScale {
  0% {
    transform: scale(0);
  }
  50% {
    transform: scale(1.3);
  }
  100% {
    transform: scale(1);
  }
}
</style>

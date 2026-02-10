<template>
  <canvas
    ref="bgCanvasRef"
    class="background-3d"
  />
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'

const props = defineProps({
  level: {
    type: Number,
    default: 1
  }
})

const bgCanvasRef = ref(null)
let bgCtx = null
let animationFrame = null
let particles = []
let themeObjects = []
let backgroundLayers = []
let time = 0

// 테트리스 이펙트 스타일 테마 (극도로 화려하게)
const themes = {
  ocean: {
    name: '신비로운 심해',
    bg: ['#001a4d', '#000a1f', '#000000'],
    colors: ['#00ffff', '#00d4ff', '#0099ff', '#66ccff', '#99eeff'],
    glow: ['#00ffff', '#00d4ff'],
    ambient: 'rgba(0, 180, 255, 0.05)',
    objects: ['whale', 'jellyfish']
  },
  desert: {
    name: '환상의 사막',
    bg: ['#4d2600', '#331a00', '#1a0d00'],
    colors: ['#ffd700', '#ffaa00', '#ff8800', '#ffcc66', '#ffe4b3'],
    glow: ['#ffd700', '#ffaa00'],
    ambient: 'rgba(255, 170, 0, 0.08)',
    objects: ['cactus']
  },
  space: {
    name: '우주의 신비',
    bg: ['#1a0052', '#0d0033', '#000000'],
    colors: ['#ff00ff', '#b19cd9', '#ff6ec7', '#da70d6', '#ee82ee'],
    glow: ['#ff00ff', '#b19cd9'],
    ambient: 'rgba(177, 156, 217, 0.06)',
    objects: ['planet']
  },
  cyber: {
    name: '네온 시티',
    bg: ['#330066', '#1a0033', '#000000'],
    colors: ['#00ffff', '#ff00ff', '#ff0080', '#00ff88', '#ffff00'],
    glow: ['#00ffff', '#ff00ff'],
    ambient: 'rgba(255, 0, 255, 0.07)',
    objects: ['building']
  },
  forest: {
    name: '마법의 숲',
    bg: ['#003320', '#001a10', '#000a08'],
    colors: ['#00ff88', '#88ff00', '#00ffaa', '#66ff99', '#ccffdd'],
    glow: ['#00ff88', '#88ff00'],
    ambient: 'rgba(0, 255, 136, 0.05)',
    objects: ['butterfly']
  },
  volcano: {
    name: '불의 세계',
    bg: ['#4d0000', '#330000', '#1a0000'],
    colors: ['#ff0000', '#ff4500', '#ff6600', '#ff8800', '#ffaa00'],
    glow: ['#ff0000', '#ff4500'],
    ambient: 'rgba(255, 69, 0, 0.1)',
    objects: ['lava']
  }
}

const getTheme = (level) => {
  const themeList = ['ocean', 'desert', 'space', 'cyber', 'forest', 'volcano']
  const themeKey = themeList[Math.floor((level - 1) / 2) % themeList.length]
  return themes[themeKey]
}

// 극도로 화려한 파티클 (여러 레이어)
class MagicalParticle {
  constructor(width, height, theme, layer = 0) {
    this.layer = layer
    this.reset(width, height, theme)
  }

  reset(width, height, theme) {
    this.x = Math.random() * width
    this.y = Math.random() * height
    this.z = 1000 + this.layer * 300

    // 레이어별로 다른 속성
    if (this.layer === 0) { // 가장 빠른 레이어
      this.speed = Math.random() * 4 + 3
      this.size = Math.random() * 6 + 4
    } else if (this.layer === 1) { // 중간 레이어
      this.speed = Math.random() * 2 + 1.5
      this.size = Math.random() * 4 + 2
    } else { // 느린 레이어
      this.speed = Math.random() * 1 + 0.5
      this.size = Math.random() * 3 + 1
    }

    this.color = theme.colors[Math.floor(Math.random() * theme.colors.length)]
    this.glowColor = theme.glow[Math.floor(Math.random() * theme.glow.length)]
    this.rotation = Math.random() * Math.PI * 2
    this.rotationSpeed = (Math.random() - 0.5) * 0.05
    this.alpha = Math.random() * 0.6 + 0.4
    this.pulseSpeed = Math.random() * 0.05 + 0.02
    this.pulsePhase = Math.random() * Math.PI * 2
  }

  update(width, height, theme, time) {
    this.z -= this.speed
    this.rotation += this.rotationSpeed
    this.pulsePhase += this.pulseSpeed

    if (this.z <= 0) {
      this.reset(width, height, theme)
    }
  }

  draw(ctx, width, height, time) {
    const scale = Math.max(0.01, (1000 - this.z) / 1000)
    const x = (this.x - width / 2) * scale + width / 2
    const y = (this.y - height / 2) * scale + height / 2
    const size = Math.max(0.1, this.size * scale)
    const pulse = Math.max(0.5, Math.sin(this.pulsePhase) * 0.3 + 0.7)

    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(this.rotation)
    ctx.globalAlpha = scale * this.alpha * pulse

    // 외곽 글로우 (대형)
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 4)
    gradient.addColorStop(0, this.glowColor + 'AA')
    gradient.addColorStop(0.3, this.glowColor + '44')
    gradient.addColorStop(1, this.glowColor + '00')
    ctx.fillStyle = gradient
    ctx.fillRect(-size * 4, -size * 4, size * 8, size * 8)

    // 중간 글로우
    ctx.shadowBlur = 30 * scale
    ctx.shadowColor = this.glowColor
    ctx.fillStyle = this.color
    ctx.fillRect(-size, -size, size * 2, size * 2)

    // 코어 (밝은 중심)
    ctx.shadowBlur = 10 * scale
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(-size * 0.3, -size * 0.3, size * 0.6, size * 0.6)

    ctx.restore()
  }
}

// 화려한 고래
class MagicalWhale {
  constructor(width, height, theme) {
    this.x = -400
    this.y = height * 0.3 + Math.random() * height * 0.4
    this.z = Math.random() * 600 + 400
    this.speed = 0.4 + Math.random() * 0.3
    this.size = 200 + Math.random() * 100
    this.angle = 0
    this.waveSpeed = 0.015
    this.color = theme.colors[0]
    this.glowColor = theme.glow[0]
    this.trail = []
  }

  update(width, height) {
    this.x += this.speed
    this.angle += this.waveSpeed
    this.y += Math.sin(this.angle) * 0.8

    // 트레일 추가
    this.trail.push({ x: this.x, y: this.y, alpha: 1 })
    if (this.trail.length > 30) this.trail.shift()

    // 트레일 페이드
    this.trail.forEach(t => t.alpha *= 0.95)

    if (this.x > width + 400) {
      this.x = -400
      this.y = height * 0.3 + Math.random() * height * 0.4
      this.trail = []
    }
  }

  draw(ctx, width, height, time) {
    const scale = Math.max(0.01, (1000 - this.z) / 1000)

    // 트레일 그리기
    this.trail.forEach((t, i) => {
      const trailScale = Math.max(0.01, scale * (i / this.trail.length))
      const x = (t.x - width / 2) * trailScale + width / 2
      const y = (t.y - height / 2) * trailScale + height / 2
      const trailSize = Math.max(0.1, this.size * trailScale * 0.3)

      ctx.save()
      ctx.globalAlpha = t.alpha * 0.3 * scale

      const gradient = ctx.createRadialGradient(x, y, 0, x, y, trailSize)
      gradient.addColorStop(0, this.glowColor + '88')
      gradient.addColorStop(1, this.glowColor + '00')
      ctx.fillStyle = gradient
      ctx.fillRect(x - trailSize, y - trailSize, trailSize * 2, trailSize * 2)
      ctx.restore()
    })

    // 메인 고래
    const x = (this.x - width / 2) * scale + width / 2
    const y = (this.y - height / 2) * scale + height / 2
    const size = Math.max(0.1, this.size * scale)

    ctx.save()
    ctx.translate(x, y)
    ctx.globalAlpha = 0.9 * scale

    // 외곽 글로우
    ctx.shadowBlur = 60
    ctx.shadowColor = this.glowColor

    // 몸체 그라디언트
    const bodyGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, size)
    bodyGradient.addColorStop(0, '#ffffff')
    bodyGradient.addColorStop(0.3, this.color)
    bodyGradient.addColorStop(0.7, this.glowColor)
    bodyGradient.addColorStop(1, this.glowColor + '66')

    ctx.fillStyle = bodyGradient
    ctx.beginPath()
    ctx.ellipse(0, 0, size, size * 0.4, 0, 0, Math.PI * 2)
    ctx.fill()

    // 꼬리 글로우
    ctx.shadowBlur = 40
    const tailGradient = ctx.createLinearGradient(-size, 0, -size * 1.5, 0)
    tailGradient.addColorStop(0, this.color)
    tailGradient.addColorStop(1, this.glowColor + '00')

    ctx.fillStyle = tailGradient
    ctx.beginPath()
    ctx.moveTo(-size * 0.8, 0)
    ctx.lineTo(-size * 1.3, -size * 0.4)
    ctx.lineTo(-size * 1.3, size * 0.4)
    ctx.closePath()
    ctx.fill()

    // 눈 (빛나는)
    ctx.shadowBlur = 20
    ctx.shadowColor = '#ffffff'
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(size * 0.5, -size * 0.1, size * 0.08, 0, Math.PI * 2)
    ctx.fill()

    ctx.restore()
  }
}

// 빛나는 해파리
class GlowingJellyfish {
  constructor(width, height, theme) {
    this.x = Math.random() * width
    this.y = -150
    this.z = Math.random() * 700 + 300
    this.speed = 0.3 + Math.random() * 0.3
    this.size = 80 + Math.random() * 60
    this.angle = Math.random() * Math.PI * 2
    this.pulseSpeed = 0.03 + Math.random() * 0.02
    this.pulse = 0
    this.tentacles = 10
    this.color = theme.colors[1]
    this.glowColor = theme.glow[1]
  }

  update(width, height, time) {
    this.y += this.speed
    this.angle += 0.008
    this.pulse += this.pulseSpeed
    this.x += Math.sin(this.angle + time * 0.5) * 0.8

    if (this.y > height + 150) {
      this.y = -150
      this.x = Math.random() * width
    }
  }

  draw(ctx, width, height, time) {
    const scale = Math.max(0.01, (1000 - this.z) / 1000)
    const x = (this.x - width / 2) * scale + width / 2
    const y = (this.y - height / 2) * scale + height / 2
    const size = Math.max(0.1, this.size * scale)
    const pulseSize = Math.max(0.1, size * (1 + Math.sin(this.pulse) * 0.3))

    ctx.save()
    ctx.translate(x, y)
    ctx.globalAlpha = 0.8 * scale

    // 외곽 거대 글로우
    const outerGlow = ctx.createRadialGradient(0, 0, 0, 0, 0, pulseSize * 2)
    outerGlow.addColorStop(0, this.glowColor + '66')
    outerGlow.addColorStop(0.5, this.glowColor + '22')
    outerGlow.addColorStop(1, this.glowColor + '00')
    ctx.fillStyle = outerGlow
    ctx.beginPath()
    ctx.arc(0, 0, pulseSize * 2, 0, Math.PI * 2)
    ctx.fill()

    // 몸체 그라디언트
    const bodyGradient = ctx.createRadialGradient(0, -pulseSize * 0.2, 0, 0, 0, pulseSize)
    bodyGradient.addColorStop(0, '#ffffff')
    bodyGradient.addColorStop(0.4, this.color)
    bodyGradient.addColorStop(0.8, this.glowColor)
    bodyGradient.addColorStop(1, this.glowColor + '00')

    ctx.shadowBlur = 50
    ctx.shadowColor = this.glowColor
    ctx.fillStyle = bodyGradient
    ctx.beginPath()
    ctx.arc(0, 0, pulseSize * 0.8, 0, Math.PI * 2)
    ctx.fill()

    // 빛나는 촉수
    ctx.strokeStyle = this.color
    ctx.lineWidth = 3 * scale
    ctx.shadowBlur = 30

    for (let i = 0; i < this.tentacles; i++) {
      const angle = (Math.PI * 2 / this.tentacles) * i
      const tentacleGradient = ctx.createLinearGradient(0, pulseSize, 0, size * 1.5)
      tentacleGradient.addColorStop(0, this.color)
      tentacleGradient.addColorStop(1, this.glowColor + '00')

      ctx.strokeStyle = tentacleGradient
      ctx.beginPath()
      ctx.moveTo(0, pulseSize * 0.8)

      for (let j = 1; j <= 4; j++) {
        const offsetX = Math.sin(angle + this.pulse + j * 0.5) * size * 0.3
        const offsetY = j * size * 0.4
        ctx.lineTo(offsetX, pulseSize * 0.8 + offsetY)
      }
      ctx.stroke()
    }

    ctx.restore()
  }
}

// 신비로운 선인장
class MagicalCactus {
  constructor(width, height, theme) {
    this.x = Math.random() * width
    this.y = height * 0.75
    this.z = Math.random() * 800 + 200
    this.size = 100 + Math.random() * 80
    this.color = theme.colors[2]
    this.glowColor = theme.glow[0]
    this.pulsePhase = Math.random() * Math.PI * 2
  }

  update(time) {
    this.pulsePhase += 0.02
  }

  draw(ctx, width, height, time) {
    const scale = Math.max(0.01, (1000 - this.z) / 1000)
    const x = (this.x - width / 2) * scale + width / 2
    const y = (this.y - height / 2) * scale + height / 2 + height * 0.05
    const size = Math.max(0.1, this.size * scale)
    const pulse = Math.max(0.5, Math.sin(this.pulsePhase) * 0.2 + 0.8)

    ctx.save()
    ctx.translate(x, y)
    ctx.globalAlpha = 0.9 * scale

    // 글로우 베이스
    ctx.shadowBlur = 40 * pulse
    ctx.shadowColor = this.glowColor

    // 몸체 그라디언트
    const bodyGradient = ctx.createLinearGradient(0, -size, 0, 0)
    bodyGradient.addColorStop(0, this.color)
    bodyGradient.addColorStop(0.5, this.glowColor)
    bodyGradient.addColorStop(1, this.color + 'AA')

    ctx.fillStyle = bodyGradient
    ctx.fillRect(-size * 0.25, -size, size * 0.5, size)

    // 팔 (빛나는)
    ctx.fillRect(-size * 0.5, -size * 0.7, size * 0.35, size * 0.5)
    ctx.fillRect(size * 0.15, -size * 0.8, size * 0.35, size * 0.5)

    // 스파이크 글로우
    for (let i = 0; i < 5; i++) {
      const spikeY = -size + (size / 5) * i
      ctx.fillStyle = '#ffffff'
      ctx.globalAlpha = pulse * 0.6
      ctx.beginPath()
      ctx.arc(-size * 0.2, spikeY, 2, 0, Math.PI * 2)
      ctx.fill()
      ctx.beginPath()
      ctx.arc(size * 0.2, spikeY, 2, 0, Math.PI * 2)
      ctx.fill()
    }

    ctx.restore()
  }
}

// 환상적인 행성
class DreamPlanet {
  constructor(width, height, theme) {
    this.x = Math.random() * width
    this.y = Math.random() * height * 0.7
    this.z = Math.random() * 700 + 300
    this.size = 150 + Math.random() * 120
    this.rotation = Math.random() * Math.PI * 2
    this.rotationSpeed = (Math.random() - 0.5) * 0.003
    this.color = theme.colors[Math.floor(Math.random() * theme.colors.length)]
    this.glowColor = theme.glow[Math.floor(Math.random() * theme.glow.length)]
    this.hasRing = Math.random() > 0.5
    this.pulsePhase = Math.random() * Math.PI * 2
  }

  update(time) {
    this.rotation += this.rotationSpeed
    this.pulsePhase += 0.02
  }

  draw(ctx, width, height, time) {
    const scale = Math.max(0.01, (1000 - this.z) / 1000)
    const x = (this.x - width / 2) * scale + width / 2
    const y = (this.y - height / 2) * scale + height / 2
    const size = Math.max(0.1, this.size * scale)
    const pulse = Math.max(0.5, Math.sin(this.pulsePhase) * 0.2 + 0.8)

    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(this.rotation)
    ctx.globalAlpha = scale

    // 거대한 외곽 글로우
    const outerGlow = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(0.1, size * 2.5))
    outerGlow.addColorStop(0, this.glowColor + '44')
    outerGlow.addColorStop(0.5, this.glowColor + '11')
    outerGlow.addColorStop(1, this.glowColor + '00')
    ctx.fillStyle = outerGlow
    ctx.beginPath()
    ctx.arc(0, 0, size * 2.5, 0, Math.PI * 2)
    ctx.fill()

    // 행성 그라디언트 (3개 레이어)
    const planetGradient = ctx.createRadialGradient(-size * 0.3, -size * 0.3, 0, 0, 0, Math.max(0.1, size))
    planetGradient.addColorStop(0, '#ffffff')
    planetGradient.addColorStop(0.2, this.color)
    planetGradient.addColorStop(0.6, this.glowColor)
    planetGradient.addColorStop(1, this.glowColor + '88')

    ctx.shadowBlur = 60 * pulse
    ctx.shadowColor = this.glowColor
    ctx.fillStyle = planetGradient
    ctx.beginPath()
    ctx.arc(0, 0, size, 0, Math.PI * 2)
    ctx.fill()

    // 대기 효과
    const atmosphereGradient = ctx.createRadialGradient(0, 0, Math.max(0.1, size * 0.9), 0, 0, Math.max(0.2, size * 1.2))
    atmosphereGradient.addColorStop(0, this.color + '00')
    atmosphereGradient.addColorStop(0.5, this.color + '44')
    atmosphereGradient.addColorStop(1, this.color + '00')
    ctx.fillStyle = atmosphereGradient
    ctx.beginPath()
    ctx.arc(0, 0, size * 1.2, 0, Math.PI * 2)
    ctx.fill()

    // 행성 고리 (빛나는)
    if (this.hasRing) {
      ctx.strokeStyle = this.glowColor
      ctx.lineWidth = 8 * scale
      ctx.shadowBlur = 40
      ctx.beginPath()
      ctx.ellipse(0, 0, size * 1.6, size * 0.4, Math.PI * 0.25, 0, Math.PI * 2)
      ctx.stroke()

      ctx.lineWidth = 3 * scale
      ctx.strokeStyle = '#ffffff'
      ctx.shadowBlur = 20
      ctx.stroke()
    }

    ctx.restore()
  }
}

// 네온 빌딩
class NeonBuilding {
  constructor(width, height, theme) {
    this.x = Math.random() * width
    this.y = height * 0.65
    this.z = Math.random() * 800 + 200
    this.width = 80 + Math.random() * 80
    this.height = 250 + Math.random() * 250
    this.color = theme.colors[Math.floor(Math.random() * theme.colors.length)]
    this.glowColor = theme.glow[Math.floor(Math.random() * theme.glow.length)]
    this.windows = []
    this.pulsePhase = Math.random() * Math.PI * 2

    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 12; j++) {
        this.windows.push({
          x: i * this.width / 6,
          y: j * this.height / 12,
          lit: Math.random() > 0.2,
          brightness: Math.random()
        })
      }
    }
  }

  update(time) {
    this.pulsePhase += 0.03
    if (Math.random() > 0.97) {
      const w = this.windows[Math.floor(Math.random() * this.windows.length)]
      w.lit = !w.lit
    }
  }

  draw(ctx, width, height, time) {
    const scale = Math.max(0.01, (1000 - this.z) / 1000)
    const x = (this.x - width / 2) * scale + width / 2
    const y = (this.y - height / 2) * scale + height / 2
    const w = Math.max(0.1, this.width * scale)
    const h = Math.max(0.1, this.height * scale)
    const pulse = Math.max(0.5, Math.sin(this.pulsePhase) * 0.3 + 0.7)

    ctx.save()
    ctx.translate(x, y)
    ctx.globalAlpha = scale

    // 빌딩 글로우
    const buildingGlow = ctx.createLinearGradient(0, -h, 0, 0)
    buildingGlow.addColorStop(0, this.glowColor + '44')
    buildingGlow.addColorStop(1, '#0a0a1a')

    ctx.shadowBlur = 50 * pulse
    ctx.shadowColor = this.glowColor
    ctx.fillStyle = buildingGlow
    ctx.fillRect(-w / 2, -h, w, h)

    // 네온 테두리 (여러 층)
    ctx.strokeStyle = this.glowColor
    ctx.lineWidth = 4 * scale
    ctx.shadowBlur = 40
    ctx.strokeRect(-w / 2, -h, w, h)

    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 1 * scale
    ctx.shadowBlur = 20
    ctx.strokeRect(-w / 2, -h, w, h)

    // 빛나는 창문
    this.windows.forEach(window => {
      if (window.lit) {
        const wx = -w / 2 + window.x * scale
        const wy = -h + window.y * scale
        const windowSize = scale * 4

        ctx.shadowBlur = 15 * window.brightness
        ctx.shadowColor = this.color
        ctx.fillStyle = window.brightness > 0.7 ? '#ffffff' : this.color
        ctx.fillRect(wx, wy, windowSize, windowSize)
      }
    })

    ctx.restore()
  }
}

// 마법 나비
class MagicButterfly {
  constructor(width, height, theme) {
    this.x = Math.random() * width
    this.y = Math.random() * height
    this.z = Math.random() * 700 + 300
    this.speed = 1.2 + Math.random() * 0.8
    this.angle = Math.random() * Math.PI * 2
    this.size = 40
    this.wingFlap = 0
    this.flapSpeed = 0.25
    this.color = theme.colors[0]
    this.glowColor = theme.glow[0]
    this.trail = []
  }

  update(width, height, time) {
    this.angle += (Math.random() - 0.5) * 0.15
    this.x += Math.cos(this.angle) * this.speed
    this.y += Math.sin(this.angle) * this.speed
    this.wingFlap += this.flapSpeed

    // 트레일
    this.trail.push({ x: this.x, y: this.y, alpha: 1 })
    if (this.trail.length > 15) this.trail.shift()
    this.trail.forEach(t => t.alpha *= 0.9)

    if (this.x < 0) this.x = width
    if (this.x > width) this.x = 0
    if (this.y < 0) this.y = height
    if (this.y > height) this.y = 0
  }

  draw(ctx, width, height, time) {
    const scale = Math.max(0.01, (1000 - this.z) / 1000)

    // 트레일
    this.trail.forEach(t => {
      const tx = (t.x - width / 2) * scale + width / 2
      const ty = (t.y - height / 2) * scale + height / 2
      ctx.save()
      ctx.globalAlpha = t.alpha * 0.5 * scale
      const trailGlow = ctx.createRadialGradient(tx, ty, 0, tx, ty, Math.max(0.1, 15 * scale))
      trailGlow.addColorStop(0, this.glowColor + 'AA')
      trailGlow.addColorStop(1, this.glowColor + '00')
      ctx.fillStyle = trailGlow
      ctx.fillRect(tx - 15 * scale, ty - 15 * scale, 30 * scale, 30 * scale)
      ctx.restore()
    })

    const x = (this.x - width / 2) * scale + width / 2
    const y = (this.y - height / 2) * scale + height / 2
    const size = Math.max(0.1, this.size * scale)
    const wingAngle = Math.sin(this.wingFlap) * 0.7

    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(this.angle)
    ctx.globalAlpha = scale

    // 날개 글로우
    ctx.shadowBlur = 40
    ctx.shadowColor = this.glowColor

    // 왼쪽 날개
    ctx.save()
    ctx.rotate(-wingAngle)
    const leftWingGradient = ctx.createRadialGradient(-size * 0.3, 0, 0, -size * 0.3, 0, Math.max(0.1, size))
    leftWingGradient.addColorStop(0, '#ffffff')
    leftWingGradient.addColorStop(0.4, this.color)
    leftWingGradient.addColorStop(1, this.glowColor + '88')
    ctx.fillStyle = leftWingGradient
    ctx.beginPath()
    ctx.ellipse(-size * 0.4, 0, size * 0.6, size, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    // 오른쪽 날개
    ctx.save()
    ctx.rotate(wingAngle)
    const rightWingGradient = ctx.createRadialGradient(size * 0.3, 0, 0, size * 0.3, 0, Math.max(0.1, size))
    rightWingGradient.addColorStop(0, '#ffffff')
    rightWingGradient.addColorStop(0.4, this.color)
    rightWingGradient.addColorStop(1, this.glowColor + '88')
    ctx.fillStyle = rightWingGradient
    ctx.beginPath()
    ctx.ellipse(size * 0.4, 0, size * 0.6, size, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()

    // 몸체 (빛나는)
    ctx.shadowBlur = 20
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(-size * 0.1, -size * 0.4, size * 0.2, size * 0.8)

    ctx.restore()
  }
}

// 격렬한 용암
class IntenseLava {
  constructor(width, height, theme) {
    this.x = Math.random() * width
    this.y = height + 150
    this.z = Math.random() * 700 + 300
    this.speed = 3 + Math.random() * 3
    this.size = 60 + Math.random() * 70
    this.rotation = Math.random() * Math.PI * 2
    this.rotationSpeed = (Math.random() - 0.5) * 0.15
    this.color = theme.colors[Math.floor(Math.random() * 3)]
    this.glowColor = theme.glow[0]
    this.trail = []
  }

  update(width, height, time) {
    this.y -= this.speed
    this.rotation += this.rotationSpeed

    this.trail.push({ x: this.x, y: this.y, alpha: 1, size: this.size })
    if (this.trail.length > 20) this.trail.shift()
    this.trail.forEach(t => t.alpha *= 0.92)

    if (this.y < -150) {
      this.y = height + 150
      this.x = Math.random() * width
      this.trail = []
    }
  }

  draw(ctx, width, height, time) {
    const scale = Math.max(0.01, (1000 - this.z) / 1000)

    // 용암 트레일
    this.trail.forEach(t => {
      const tx = (t.x - width / 2) * scale + width / 2
      const ty = (t.y - height / 2) * scale + height / 2
      const tsize = Math.max(0.1, t.size * scale * 0.6)

      ctx.save()
      ctx.globalAlpha = t.alpha * 0.6 * scale
      const trailGradient = ctx.createRadialGradient(tx, ty, 0, tx, ty, Math.max(0.1, tsize))
      trailGradient.addColorStop(0, '#ffaa00')
      trailGradient.addColorStop(0.5, this.color + 'AA')
      trailGradient.addColorStop(1, this.color + '00')
      ctx.fillStyle = trailGradient
      ctx.beginPath()
      ctx.arc(tx, ty, tsize, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()
    })

    const x = (this.x - width / 2) * scale + width / 2
    const y = (this.y - height / 2) * scale + height / 2
    const size = Math.max(0.1, this.size * scale)

    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(this.rotation)
    ctx.globalAlpha = scale

    // 외곽 폭발 글로우
    const explosionGlow = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(0.1, size * 2))
    explosionGlow.addColorStop(0, '#ffff00')
    explosionGlow.addColorStop(0.3, '#ff8800AA')
    explosionGlow.addColorStop(0.6, '#ff4400AA')
    explosionGlow.addColorStop(1, '#ff000000')
    ctx.fillStyle = explosionGlow
    ctx.beginPath()
    ctx.arc(0, 0, size * 2, 0, Math.PI * 2)
    ctx.fill()

    // 용암 코어
    const lavaGradient = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(0.1, size))
    lavaGradient.addColorStop(0, '#ffffff')
    lavaGradient.addColorStop(0.3, '#ffff00')
    lavaGradient.addColorStop(0.6, this.color)
    lavaGradient.addColorStop(1, this.glowColor)

    ctx.shadowBlur = 60
    ctx.shadowColor = '#ff0000'
    ctx.fillStyle = lavaGradient

    // 불규칙한 모양
    ctx.beginPath()
    for (let i = 0; i < 8; i++) {
      const angle = (Math.PI * 2 / 8) * i
      const radius = size * (0.7 + Math.random() * 0.6)
      const px = Math.cos(angle) * radius
      const py = Math.sin(angle) * radius
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.fill()

    ctx.restore()
  }
}

// 테마 오브젝트 생성
const createThemeObjects = (width, height, theme) => {
  const objects = []

  if (theme.objects.includes('whale')) {
    for (let i = 0; i < 3; i++) {
      objects.push(new MagicalWhale(width, height, theme))
    }
    for (let i = 0; i < 5; i++) {
      objects.push(new GlowingJellyfish(width, height, theme))
    }
  } else if (theme.objects.includes('cactus')) {
    for (let i = 0; i < 8; i++) {
      objects.push(new MagicalCactus(width, height, theme))
    }
  } else if (theme.objects.includes('planet')) {
    for (let i = 0; i < 8; i++) {
      objects.push(new DreamPlanet(width, height, theme))
    }
  } else if (theme.objects.includes('building')) {
    for (let i = 0; i < 8; i++) {
      objects.push(new NeonBuilding(width, height, theme))
    }
  } else if (theme.objects.includes('butterfly')) {
    for (let i = 0; i < 8; i++) {
      objects.push(new MagicButterfly(width, height, theme))
    }
  } else if (theme.objects.includes('lava')) {
    for (let i = 0; i < 8; i++) {
      objects.push(new IntenseLava(width, height, theme))
    }
  }

  return objects
}

const initScene = () => {
  const canvas = bgCanvasRef.value
  if (!canvas) return

  canvas.width = window.innerWidth
  canvas.height = window.innerHeight

  const theme = getTheme(props.level)

  // 3개 레이어의 파티클 (총 600개)
  particles = []
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < 200; i++) {
      particles.push(new MagicalParticle(canvas.width, canvas.height, theme, layer))
    }
  }

  themeObjects = createThemeObjects(canvas.width, canvas.height, theme)
}

const animate = () => {
  if (!bgCtx || !bgCanvasRef.value) return

  const canvas = bgCanvasRef.value
  const theme = getTheme(props.level)
  time += 0.01

  // 다층 그라디언트 배경
  const gradient = bgCtx.createRadialGradient(
    canvas.width / 2, canvas.height / 2, 0,
    canvas.width / 2, canvas.height / 2, canvas.width * 0.8
  )
  gradient.addColorStop(0, theme.bg[0])
  gradient.addColorStop(0.6, theme.bg[1])
  gradient.addColorStop(1, theme.bg[2])

  bgCtx.fillStyle = gradient
  bgCtx.fillRect(0, 0, canvas.width, canvas.height)

  // 주변 광 레이어
  bgCtx.fillStyle = theme.ambient
  bgCtx.fillRect(0, 0, canvas.width, canvas.height)

  // 파티클 (레이어별로 그리기)
  particles.forEach(particle => {
    particle.update(canvas.width, canvas.height, theme, time)
    particle.draw(bgCtx, canvas.width, canvas.height, time)
  })

  // 테마 오브젝트
  themeObjects.forEach(obj => {
    obj.update(canvas.width, canvas.height, time)
    obj.draw(bgCtx, canvas.width, canvas.height, time)
  })

  animationFrame = requestAnimationFrame(animate)
}

const handleResize = () => {
  if (!bgCanvasRef.value) return
  bgCanvasRef.value.width = window.innerWidth
  bgCanvasRef.value.height = window.innerHeight
}

watch(() => props.level, (newLevel) => {
  console.log(`✨ Level ${newLevel} - ${getTheme(newLevel).name}`)

  const fadeOut = setInterval(() => {
    if (bgCtx && bgCanvasRef.value) {
      bgCtx.fillStyle = 'rgba(0, 0, 0, 0.15)'
      bgCtx.fillRect(0, 0, bgCanvasRef.value.width, bgCanvasRef.value.height)
    }
  }, 50)

  setTimeout(() => {
    clearInterval(fadeOut)
    initScene()
  }, 400)
})

onMounted(() => {
  bgCtx = bgCanvasRef.value.getContext('2d')
  handleResize()
  initScene()
  animate()

  window.addEventListener('resize', handleResize)
})

onBeforeUnmount(() => {
  if (animationFrame) {
    cancelAnimationFrame(animationFrame)
  }
  window.removeEventListener('resize', handleResize)
})
</script>

<style scoped>
.background-3d {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  z-index: -1;
  image-rendering: auto;
}
</style>

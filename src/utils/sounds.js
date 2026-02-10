// Web Audio API를 사용한 사운드 생성
class SoundManager {
  constructor() {
    this.audioContext = null
    this.enabled = true
    this.initAudio()
  }

  initAudio() {
    try {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)()
    } catch (e) {
      console.warn('Web Audio API not supported')
      this.enabled = false
    }
  }

  playTone(frequency, duration, type = 'sine', volume = 0.3) {
    if (!this.enabled || !this.audioContext) return

    const oscillator = this.audioContext.createOscillator()
    const gainNode = this.audioContext.createGain()

    oscillator.connect(gainNode)
    gainNode.connect(this.audioContext.destination)

    oscillator.frequency.value = frequency
    oscillator.type = type

    gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime)
    gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + duration)

    oscillator.start(this.audioContext.currentTime)
    oscillator.stop(this.audioContext.currentTime + duration)
  }

  // 블록 이동 소리
  move() {
    this.playTone(200, 0.05, 'square', 0.1)
  }

  // 블록 회전 소리
  rotate() {
    this.playTone(300, 0.08, 'square', 0.15)
  }

  // 블록 착지 소리
  lock() {
    this.playTone(150, 0.1, 'square', 0.2)
  }

  // 하드 드롭 소리
  hardDrop() {
    this.playTone(100, 0.15, 'sawtooth', 0.25)
  }

  // 라인 제거 소리 (줄 수에 따라 다른 소리)
  clearLine(lines) {
    const frequencies = [400, 500, 600, 700]
    frequencies.slice(0, lines).forEach((freq, index) => {
      setTimeout(() => {
        this.playTone(freq, 0.2, 'triangle', 0.3)
      }, index * 50)
    })
  }

  // 레벨 업 소리
  levelUp() {
    [400, 500, 600, 800].forEach((freq, index) => {
      setTimeout(() => {
        this.playTone(freq, 0.15, 'sine', 0.25)
      }, index * 80)
    })
  }

  // 게임 오버 소리
  gameOver() {
    [400, 350, 300, 250, 200].forEach((freq, index) => {
      setTimeout(() => {
        this.playTone(freq, 0.3, 'sawtooth', 0.2)
      }, index * 100)
    })
  }

  // 일시정지 소리
  pause() {
    this.playTone(300, 0.1, 'sine', 0.2)
  }

  // 재개 소리
  resume() {
    this.playTone(400, 0.1, 'sine', 0.2)
  }

  // Phase 7: 위험 경고 소리
  warning() {
    [600, 500].forEach((freq, index) => {
      setTimeout(() => {
        this.playTone(freq, 0.15, 'triangle', 0.3)
      }, index * 100)
    })
  }

  toggle(enabled) {
    this.enabled = enabled
  }
}

export default new SoundManager()

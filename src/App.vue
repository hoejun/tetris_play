<template>
  <div class="app">
    <Background3D :level="gameLevel" />
    <h1>Tetris Game</h1>
    <TetrisGame @level-change="gameLevel = $event" />
  </div>
</template>

<script setup>
import { ref } from 'vue'
import TetrisGame from './components/TetrisGame.vue'
import Background3D from './components/Background3D.vue'

const gameLevel = ref(1)
</script>

<style scoped>
.app {
  text-align: center;
  padding: 20px;
  position: relative;
  z-index: 1;
}

h1 {
  color: white;
  text-shadow: 0 0 20px rgba(0, 240, 240, 0.8),
               2px 2px 4px rgba(0, 0, 0, 0.5);
  margin-bottom: 30px;
  font-size: 3.5rem;
  letter-spacing: 5px;
  font-weight: bold;
  animation: glow 2s ease-in-out infinite alternate;
}

@keyframes glow {
  from {
    text-shadow: 0 0 20px rgba(0, 240, 240, 0.8),
                 2px 2px 4px rgba(0, 0, 0, 0.5);
  }
  to {
    text-shadow: 0 0 30px rgba(0, 240, 240, 1),
                 0 0 40px rgba(0, 240, 240, 0.5),
                 2px 2px 4px rgba(0, 0, 0, 0.5);
  }
}
</style>

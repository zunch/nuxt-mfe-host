<script setup lang="ts">
const { registerMany } = useMicroFrontend()

// Only register on client-side (MFE loading requires browser APIs)
onMounted(() => {
  registerMany([
    {
      name: 'counter-vanilla',
      url: '/widgets/counter-vanilla.js',
      tagName: 'mfe-counter-vanilla'
    },
    {
      name: 'counter-react',
      url: '/widgets/counter-react.js',
      tagName: 'mfe-counter-react'
    },
    {
      name: 'todo-widget',
      url: '/widgets/todo-widget.js',
      tagName: 'mfe-todo-widget'
    },
    {
      name: 'event-logger',
      url: '/widgets/event-logger.js',
      tagName: 'mfe-event-logger'
    },
    {
      name: 'pyscript-calculator',
      url: '/widgets/pyscript-calculator/widget.js',
      tagName: 'pyscript-calculator'
    },
    {
      name: 'pyscript-d3-chart',
      url: '/widgets/pyscript-d3-chart/widget.js',
      tagName: 'pyscript-d3-chart'
    }
  ])
})
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background: #f5f7fa;
  min-height: 100vh;
}
</style>

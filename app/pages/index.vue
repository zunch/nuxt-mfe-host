<script setup lang="ts">
const { emit } = useMfeEventBus()

function resetAllCounters() {
  emit('reset-counters')
}

function setAllCounters(count: number) {
  emit('set-count', { count })
}

function addTodo(text: string) {
  emit('add-todo', { text })
}

function clearTodos() {
  emit('clear-todos')
}

function clearCalculator() {
  emit('clear-calculator')
}

function randomizeChart() {
  emit('chart-randomize')
}
</script>

<template>
  <div class="demo-page">
    <section class="intro">
      <h2>Micro Frontend Demo</h2>
      <p>
        These widgets are independent Web Components loaded dynamically.
        They can be built with any framework (React, Vue, Svelte, vanilla JS, or even Python via PyScript/WebAssembly)
        and communicate via a shared event bus.
      </p>
    </section>

    <section class="controls">
      <h3>Global Controls</h3>
      <div class="control-buttons">
        <button class="btn btn-reset" @click="resetAllCounters">
          Reset All Counters
        </button>
        <button class="btn btn-set" @click="setAllCounters(100)">
          Set All to 100
        </button>
        <button class="btn btn-todo" @click="addTodo('New task from host')">
          Add Todo
        </button>
        <button class="btn btn-clear" @click="clearTodos">
          Clear Todos
        </button>
        <button class="btn btn-python" @click="clearCalculator">
          Clear Calculator
        </button>
        <button class="btn btn-chart" @click="randomizeChart">
          Randomize Chart
        </button>
      </div>
    </section>

    <div class="widget-grid">
      <div class="widget-card">
        <MfeContainer
          name="counter-vanilla"
          :props="{ title: 'Vanilla Counter', 'initial-count': '5' }"
          eager
          @loaded="() => console.log('Vanilla counter loaded')"
        />
      </div>

      <div class="widget-card">
        <MfeContainer
          name="counter-react"
          :props="{ title: 'React Counter', theme: 'purple', 'initial-count': '10' }"
          eager
        />
      </div>

      <div class="widget-card">
        <MfeContainer
          name="todo-widget"
          :props="{ title: 'My Tasks' }"
          eager
        />
      </div>

      <div class="widget-card">
        <MfeContainer
          name="pyscript-calculator"
          :props="{ title: 'Python Calculator' }"
          eager
          @loaded="() => console.log('PyScript calculator loaded')"
        />
      </div>

      <div class="widget-card wide">
        <MfeContainer
          name="pyscript-d3-chart"
          :props="{ title: 'Sales Data Analysis' }"
          eager
          @loaded="() => console.log('D3 chart loaded')"
        />
      </div>

      <div class="widget-card wide">
        <MfeContainer name="event-logger" eager />
      </div>
    </div>
  </div>
</template>

<style scoped>
.demo-page {
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.intro {
  background: white;
  padding: 1.5rem;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.intro h2 {
  color: #2c3e50;
  margin-bottom: 0.5rem;
}

.intro p {
  color: #7f8c8d;
  line-height: 1.6;
}

.controls {
  background: white;
  padding: 1.5rem;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.controls h3 {
  color: #2c3e50;
  margin-bottom: 1rem;
  font-size: 1rem;
}

.control-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.btn {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.875rem;
  transition: transform 0.1s, box-shadow 0.2s;
}

.btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
}

.btn:active {
  transform: translateY(0);
}

.btn-reset {
  background: #e74c3c;
  color: white;
}

.btn-set {
  background: #3498db;
  color: white;
}

.btn-todo {
  background: #9b59b6;
  color: white;
}

.btn-clear {
  background: #95a5a6;
  color: white;
}

.btn-python {
  background: linear-gradient(135deg, #306998 0%, #FFD43B 100%);
  color: white;
}

.btn-chart {
  background: linear-gradient(135deg, #1a1a2e 0%, #f9a03c 100%);
  color: white;
}

.widget-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1.5rem;
}

.widget-card {
  background: white;
  padding: 1rem;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.widget-card.wide {
  grid-column: 1 / -1;
}
</style>

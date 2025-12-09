<script setup lang="ts">
const { getAllRegistered, register, load, getConfig } = useMicroFrontend()

const registeredWidgets = computed(() => getAllRegistered())
const selectedWidget = ref('')
const containerRef = ref<HTMLElement | null>(null)
const mountedElements = ref<HTMLElement[]>([])
const isLoading = ref(false)
const loadError = ref<string | null>(null)

const newWidget = ref({
  name: '',
  url: '',
  tagName: ''
})

function registerNewWidget() {
  if (!newWidget.value.name || !newWidget.value.url) {
    return
  }

  register({
    name: newWidget.value.name,
    url: newWidget.value.url,
    tagName: newWidget.value.tagName || `mfe-${newWidget.value.name}`
  })

  newWidget.value = { name: '', url: '', tagName: '' }
}

async function loadSelectedWidget() {
  if (!selectedWidget.value || !containerRef.value) return

  isLoading.value = true
  loadError.value = null

  try {
    await load(selectedWidget.value)

    const config = getConfig(selectedWidget.value)
    if (config) {
      const element = document.createElement(config.tagName || `mfe-${selectedWidget.value}`)
      containerRef.value.appendChild(element)
      mountedElements.value.push(element)
    }
  } catch (e) {
    loadError.value = e instanceof Error ? e.message : String(e)
  } finally {
    isLoading.value = false
  }
}

function clearContainer() {
  mountedElements.value.forEach(el => el.remove())
  mountedElements.value = []
}
</script>

<template>
  <div class="dynamic-page">
    <section class="section">
      <h2>Dynamisk widget-hantering</h2>
      <p>
        Här kan du registrera nya widgets och ladda dem dynamiskt.
        Alla Web Components som följer standarden fungerar, oavsett ramverk.
      </p>
    </section>

    <div class="columns">
      <section class="section">
        <h3>Registrera ny widget</h3>
        <form class="register-form" @submit.prevent="registerNewWidget">
          <div class="form-group">
            <label for="name">Namn</label>
            <input
              id="name"
              v-model="newWidget.name"
              type="text"
              placeholder="my-widget"
              required
            />
          </div>
          <div class="form-group">
            <label for="url">URL till script</label>
            <input
              id="url"
              v-model="newWidget.url"
              type="text"
              placeholder="https://cdn.example.com/widget.js"
              required
            />
          </div>
          <div class="form-group">
            <label for="tagName">Custom element tag (valfri)</label>
            <input
              id="tagName"
              v-model="newWidget.tagName"
              type="text"
              placeholder="mfe-my-widget"
            />
          </div>
          <button type="submit" class="btn btn-register">
            Registrera
          </button>
        </form>
      </section>

      <section class="section">
        <h3>Registrerade widgets</h3>
        <ul class="widget-list">
          <li v-for="widget in registeredWidgets" :key="widget" class="widget-item">
            {{ widget }}
          </li>
        </ul>
        <p v-if="registeredWidgets.length === 0" class="empty-text">
          Inga widgets registrerade ännu
        </p>
      </section>
    </div>

    <section class="section">
      <h3>Ladda widget</h3>
      <div class="load-controls">
        <select v-model="selectedWidget" class="widget-select">
          <option value="">Välj widget...</option>
          <option v-for="widget in registeredWidgets" :key="widget" :value="widget">
            {{ widget }}
          </option>
        </select>
        <button
          class="btn btn-load"
          :disabled="!selectedWidget || isLoading"
          @click="loadSelectedWidget"
        >
          {{ isLoading ? 'Laddar...' : 'Ladda & montera' }}
        </button>
        <button class="btn btn-clear" @click="clearContainer">
          Rensa
        </button>
      </div>
      <p v-if="loadError" class="error-text">
        {{ loadError }}
      </p>
    </section>

    <section class="section">
      <h3>Monterade widgets</h3>
      <div ref="containerRef" class="widget-container">
        <p v-if="mountedElements.length === 0" class="empty-text">
          Inga widgets monterade. Välj en widget ovan och klicka "Ladda & montera".
        </p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.dynamic-page {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.section {
  background: white;
  padding: 1.5rem;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.section h2 {
  color: #2c3e50;
  margin-bottom: 0.5rem;
}

.section h3 {
  color: #2c3e50;
  margin-bottom: 1rem;
  font-size: 1rem;
}

.section p {
  color: #7f8c8d;
  line-height: 1.6;
}

.columns {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 1.5rem;
}

.register-form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.form-group label {
  font-size: 0.875rem;
  color: #2c3e50;
  font-weight: 500;
}

.form-group input {
  padding: 0.5rem 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 0.875rem;
}

.form-group input:focus {
  outline: none;
  border-color: #667eea;
  box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.2);
}

.btn {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.875rem;
  transition: transform 0.1s, opacity 0.2s;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-register {
  background: #667eea;
  color: white;
}

.btn-load {
  background: #27ae60;
  color: white;
}

.btn-clear {
  background: #e74c3c;
  color: white;
}

.widget-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.widget-item {
  padding: 0.5rem 0.75rem;
  background: #f8f9fa;
  border-radius: 4px;
  margin-bottom: 0.5rem;
  font-family: monospace;
  font-size: 0.875rem;
}

.load-controls {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.widget-select {
  padding: 0.5rem 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 0.875rem;
  min-width: 200px;
}

.widget-container {
  min-height: 200px;
  border: 2px dashed #ddd;
  border-radius: 8px;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.empty-text {
  color: #95a5a6;
  font-style: italic;
  text-align: center;
  padding: 2rem;
}

.error-text {
  color: #e74c3c;
  font-size: 0.875rem;
  margin-top: 0.5rem;
}
</style>

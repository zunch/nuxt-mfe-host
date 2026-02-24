<script setup lang="ts">
import type { MfeConfig } from '~/types/mfe'

interface Props {
  name: string
  props?: Record<string, unknown>
  eager?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  props: () => ({}),
  eager: false
})

const emit = defineEmits<{
  loaded: []
  error: [error: Error]
  mounted: [element: HTMLElement]
}>()

const { state, error, load, mount, getConfig } = useMicroFrontend()

const containerRef = ref<HTMLElement | null>(null)
const mountedElement = ref<HTMLElement | null>(null)
const isVisible = ref(false)

const config = computed<MfeConfig | undefined>(() => getConfig(props.name))

async function loadAndMount() {
  if (!containerRef.value || !config.value) return

  try {
    await load(props.name)
    emit('loaded')

    const element = mount(props.name, containerRef.value, props.props)
    if (element) {
      mountedElement.value = element
      emit('mounted', element)
    }
  } catch (e) {
    emit('error', e instanceof Error ? e : new Error(String(e)))
  }
}

function setupIntersectionObserver() {
  if (!containerRef.value || props.eager) return

  const observer = new IntersectionObserver(
    (entries) => {
      if (entries[0] && (entries[0].isIntersecting || entries[0].intersectionRatio > 0)) {
        isVisible.value = true
        observer.disconnect()
        loadAndMount()
      }
    },
    { threshold: 0.1 }
  )

  observer.observe(containerRef.value)

  onUnmounted(() => observer.disconnect())
}

onMounted(() => {
  if (props.eager) {
    loadAndMount()
  } else {
    setupIntersectionObserver()
  }
})

onUnmounted(() => {
  if (mountedElement.value) {
    mountedElement.value.remove()
  }
})

watch(
  () => props.props,
  (newProps) => {
    if (mountedElement.value && newProps) {
      Object.entries(newProps).forEach(([key, value]) => {
        if (typeof value === 'object') {
          ;(mountedElement.value as HTMLElement & Record<string, unknown>)[key] = value
        } else {
          mountedElement.value!.setAttribute(key, String(value))
        }
      })
    }
  },
  { deep: true }
)
</script>

<template>
  <div class="mfe-container" :data-mfe="name">
    <div v-if="state === 'loading'" class="mfe-loading">
      <slot name="loading">
        <div class="mfe-spinner" />
        <span>Loading {{ name }}...</span>
      </slot>
    </div>

    <div v-else-if="state === 'error'" class="mfe-error">
      <slot name="error" :error="error">
        <div class="mfe-error-content">
          <span class="mfe-error-icon">⚠️</span>
          <p>Failed to load {{ name }}</p>
          <p class="mfe-error-message">{{ error?.message }}</p>
          <button class="mfe-retry-btn" @click="loadAndMount">
            Retry
          </button>
        </div>
      </slot>
    </div>

    <div ref="containerRef" class="mfe-content" />
  </div>
</template>

<style scoped>
.mfe-container {
  position: relative;
  min-height: 50px;
}

.mfe-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 2rem;
  gap: 1rem;
  color: #666;
}

.mfe-spinner {
  width: 32px;
  height: 32px;
  border: 3px solid #e0e0e0;
  border-top-color: #3498db;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.mfe-error {
  padding: 2rem;
}

.mfe-error-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  text-align: center;
}

.mfe-error-icon {
  font-size: 2rem;
}

.mfe-error-message {
  color: #e74c3c;
  font-size: 0.875rem;
}

.mfe-retry-btn {
  margin-top: 1rem;
  padding: 0.5rem 1rem;
  background: #3498db;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.2s;
}

.mfe-retry-btn:hover {
  background: #2980b9;
}

.mfe-content {
  width: 100%;
}
</style>

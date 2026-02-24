import type { MfeConfig, MfeRegistry, MfeLoadState } from '~/types/mfe'

const registry = reactive<MfeRegistry>({})
const loadedScripts = new Set<string>()
const loadingPromises = new Map<string, Promise<void>>()

export function useMicroFrontend() {
  const state = ref<MfeLoadState>('idle')
  const error = ref<Error | null>(null)

  function register(config: MfeConfig): void {
    if (registry[config.name]) {
      console.warn(`[MFE] Widget "${config.name}" already registered, updating config`)
    }
    registry[config.name] = {
      ...config,
      tagName: config.tagName || `mfe-${config.name}`
    }
  }

  function registerMany(configs: MfeConfig[]): void {
    configs.forEach(register)
  }

  function getConfig(name: string): MfeConfig | undefined {
    return registry[name]
  }

  function getAllRegistered(): string[] {
    return Object.keys(registry)
  }

  async function loadScript(url: string): Promise<void> {
    if (loadedScripts.has(url)) {
      return
    }

    if (loadingPromises.has(url)) {
      return loadingPromises.get(url)
    }

    const promise = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script')
      script.type = 'module'
      script.src = url
      script.onload = () => {
        loadedScripts.add(url)
        loadingPromises.delete(url)
        resolve()
      }
      script.onerror = () => {
        loadingPromises.delete(url)
        reject(new Error(`Failed to load script: ${url}`))
      }
      document.head.appendChild(script)
    })

    loadingPromises.set(url, promise)
    return promise
  }

  async function load(name: string): Promise<void> {
    const config = registry[name]
    if (!config) {
      throw new Error(`[MFE] Widget "${name}" not registered`)
    }

    state.value = 'loading'
    error.value = null

    try {
      await loadScript(config.url)
      state.value = 'loaded'
    } catch (e) {
      state.value = 'error'
      error.value = e instanceof Error ? e : new Error(String(e))
      throw error.value
    }
  }

  function mount(
    name: string,
    container: HTMLElement,
    props?: Record<string, unknown>
  ): HTMLElement | null {
    const config = registry[name]
    if (!config) {
      console.error(`[MFE] Widget "${name}" not registered`)
      return null
    }

    const tagName = config.tagName || `mfe-${name}`
    const element = document.createElement(tagName)

    const mergedProps = { ...config.props, ...props }
    Object.entries(mergedProps).forEach(([key, value]) => {
      if (typeof value === 'object') {
        ;(element as HTMLElement & Record<string, unknown>)[key] = value
      } else {
        element.setAttribute(key, String(value))
      }
    })

    container.appendChild(element)
    return element
  }

  function unmount(element: HTMLElement): void {
    element.remove()
  }

  async function loadAndMount(
    name: string,
    container: HTMLElement,
    props?: Record<string, unknown>
  ): Promise<HTMLElement | null> {
    await load(name)
    return mount(name, container, props)
  }

  return {
    state: readonly(state),
    error: readonly(error),
    register,
    registerMany,
    getConfig,
    getAllRegistered,
    load,
    mount,
    unmount,
    loadAndMount
  }
}

export function useMfeEventBus() {
  const { mfeEventBus } = useNuxtApp().$mfe

  function emit(event: string, payload?: unknown): void {
    mfeEventBus.emit(event, payload)
  }

  function on(event: string, callback: (payload: unknown) => void): () => void {
    const unsubscribe = mfeEventBus.on(event, callback)

    onUnmounted(() => {
      unsubscribe()
    })

    return unsubscribe
  }

  function once(event: string, callback: (payload: unknown) => void): void {
    mfeEventBus.once(event, callback)
  }

  return {
    emit,
    on,
    once
  }
}

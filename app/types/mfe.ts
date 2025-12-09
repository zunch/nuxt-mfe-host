export interface MfeConfig {
  name: string
  url: string
  tagName?: string
  props?: Record<string, unknown>
  shadowDom?: boolean
}

export interface MfeRegistry {
  [key: string]: MfeConfig
}

export interface MfeInstance {
  element: HTMLElement | null
  mounted: boolean
  config: MfeConfig
}

export type MfeEventCallback = (payload: unknown) => void

export interface MfeEventBus {
  emit: (event: string, payload?: unknown) => void
  on: (event: string, callback: MfeEventCallback) => () => void
  off: (event: string, callback: MfeEventCallback) => void
  once: (event: string, callback: MfeEventCallback) => void
}

export type MfeLoadState = 'idle' | 'loading' | 'loaded' | 'error'

export interface MfeState {
  state: MfeLoadState
  error: Error | null
}

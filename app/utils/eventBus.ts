import type { MfeEventBus, MfeEventCallback } from '~/types/mfe'

class EventBus implements MfeEventBus {
  private listeners: Map<string, Set<MfeEventCallback>> = new Map()

  emit(event: string, payload?: unknown): void {
    const callbacks = this.listeners.get(event)
    if (callbacks) {
      callbacks.forEach(callback => {
        try {
          callback(payload)
        } catch (error) {
          console.error(`[MFE EventBus] Error in handler for "${event}":`, error)
        }
      })
    }

    // Broadcast to Web Components via CustomEvent
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent(`mfe:${event}`, {
          detail: payload,
          bubbles: true
        })
      )
    }
  }

  on(event: string, callback: MfeEventCallback): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set())
    }
    this.listeners.get(event)!.add(callback)

    return () => this.off(event, callback)
  }

  off(event: string, callback: MfeEventCallback): void {
    const callbacks = this.listeners.get(event)
    if (callbacks) {
      callbacks.delete(callback)
      if (callbacks.size === 0) {
        this.listeners.delete(event)
      }
    }
  }

  once(event: string, callback: MfeEventCallback): void {
    const wrapper: MfeEventCallback = (payload) => {
      this.off(event, wrapper)
      callback(payload)
    }
    this.on(event, wrapper)
  }

  clear(): void {
    this.listeners.clear()
  }
}

export const mfeEventBus = new EventBus()

// Expose globally for Web Components
if (typeof window !== 'undefined') {
  ;(window as Window & { mfeEventBus?: EventBus }).mfeEventBus = mfeEventBus
}

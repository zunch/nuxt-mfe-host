// Vanilla JS Web Component - Counter Widget
class CounterVanilla extends HTMLElement {
  constructor() {
    super()
    this.count = 0
    this.attachShadow({ mode: 'open' })
  }

  static get observedAttributes() {
    return ['initial-count', 'title']
  }

  connectedCallback() {
    this.count = parseInt(this.getAttribute('initial-count') || '0', 10)
    this.render()
    this.setupEventListeners()
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (name === 'initial-count' && oldValue !== newValue) {
      this.count = parseInt(newValue || '0', 10)
      this.render()
    }
    if (name === 'title') {
      this.render()
    }
  }

  setupEventListeners() {
    // Listen for global MFE events
    window.addEventListener('mfe:reset-counters', () => {
      this.count = 0
      this.render()
    })

    window.addEventListener('mfe:set-count', (e) => {
      this.count = e.detail?.count ?? 0
      this.render()
    })
  }

  increment() {
    this.count++
    this.render()
    this.emitCountChanged()
  }

  decrement() {
    this.count--
    this.render()
    this.emitCountChanged()
  }

  emitCountChanged() {
    // Emit via global event bus if available
    if (window.mfeEventBus) {
      window.mfeEventBus.emit('counter-changed', {
        widget: 'counter-vanilla',
        count: this.count
      })
    }

    // Also dispatch a custom event
    this.dispatchEvent(
      new CustomEvent('count-changed', {
        detail: { count: this.count },
        bubbles: true
      })
    )
  }

  render() {
    const title = this.getAttribute('title') || 'Vanilla Counter'

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          font-family: system-ui, sans-serif;
        }
        .counter {
          padding: 1.5rem;
          border: 2px solid #f39c12;
          border-radius: 8px;
          background: linear-gradient(135deg, #fff9e6 0%, #fff3cd 100%);
          text-align: center;
        }
        .counter h3 {
          margin: 0 0 1rem;
          color: #d68910;
          font-size: 1.1rem;
        }
        .badge {
          display: inline-block;
          padding: 0.25rem 0.5rem;
          background: #f39c12;
          color: white;
          border-radius: 4px;
          font-size: 0.75rem;
          margin-bottom: 1rem;
        }
        .count {
          font-size: 3rem;
          font-weight: bold;
          color: #2c3e50;
          margin: 1rem 0;
        }
        .buttons {
          display: flex;
          gap: 0.5rem;
          justify-content: center;
        }
        button {
          padding: 0.5rem 1.5rem;
          font-size: 1.25rem;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          transition: transform 0.1s, background 0.2s;
        }
        button:hover {
          transform: scale(1.05);
        }
        button:active {
          transform: scale(0.95);
        }
        .dec {
          background: #e74c3c;
          color: white;
        }
        .inc {
          background: #27ae60;
          color: white;
        }
      </style>
      <div class="counter">
        <span class="badge">Vanilla JS</span>
        <h3>${title}</h3>
        <div class="count">${this.count}</div>
        <div class="buttons">
          <button class="dec">−</button>
          <button class="inc">+</button>
        </div>
      </div>
    `

    this.shadowRoot.querySelector('.dec').addEventListener('click', () => this.decrement())
    this.shadowRoot.querySelector('.inc').addEventListener('click', () => this.increment())
  }
}

customElements.define('mfe-counter-vanilla', CounterVanilla)

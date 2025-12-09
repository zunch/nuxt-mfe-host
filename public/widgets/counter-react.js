// React-style Web Component (simulated without React dependency)
// In production, this would be bundled from actual React code
class CounterReact extends HTMLElement {
  constructor() {
    super()
    this.state = { count: 0 }
    this.attachShadow({ mode: 'open' })
  }

  static get observedAttributes() {
    return ['initial-count', 'title', 'theme']
  }

  connectedCallback() {
    this.state.count = parseInt(this.getAttribute('initial-count') || '0', 10)
    this.render()
    this.setupEventListeners()
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return

    if (name === 'initial-count') {
      this.setState({ count: parseInt(newValue || '0', 10) })
    } else {
      this.render()
    }
  }

  setState(newState) {
    this.state = { ...this.state, ...newState }
    this.render()
  }

  setupEventListeners() {
    window.addEventListener('mfe:reset-counters', () => {
      this.setState({ count: 0 })
    })

    window.addEventListener('mfe:set-count', (e) => {
      this.setState({ count: e.detail?.count ?? 0 })
    })
  }

  handleIncrement = () => {
    this.setState({ count: this.state.count + 1 })
    this.emitChange()
  }

  handleDecrement = () => {
    this.setState({ count: this.state.count - 1 })
    this.emitChange()
  }

  emitChange() {
    if (window.mfeEventBus) {
      window.mfeEventBus.emit('counter-changed', {
        widget: 'counter-react',
        count: this.state.count
      })
    }

    this.dispatchEvent(
      new CustomEvent('count-changed', {
        detail: { count: this.state.count },
        bubbles: true
      })
    )
  }

  render() {
    const title = this.getAttribute('title') || 'React Counter'
    const theme = this.getAttribute('theme') || 'blue'

    const colors = {
      blue: { primary: '#3498db', gradient: '#e8f4fc, #d4edfc' },
      purple: { primary: '#9b59b6', gradient: '#f3e8f7, #e8d4f0' },
      green: { primary: '#1abc9c', gradient: '#e8f8f5, #d4f0eb' }
    }

    const color = colors[theme] || colors.blue

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }
        .counter {
          padding: 1.5rem;
          border: 2px solid ${color.primary};
          border-radius: 12px;
          background: linear-gradient(135deg, ${color.gradient});
          text-align: center;
        }
        .header {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          margin-bottom: 1rem;
        }
        .badge {
          padding: 0.25rem 0.5rem;
          background: ${color.primary};
          color: white;
          border-radius: 4px;
          font-size: 0.75rem;
        }
        h3 {
          margin: 0;
          color: ${color.primary};
          font-size: 1.1rem;
        }
        .display {
          background: white;
          border-radius: 8px;
          padding: 1rem;
          margin: 1rem 0;
          box-shadow: inset 0 2px 4px rgba(0,0,0,0.1);
        }
        .count {
          font-size: 3rem;
          font-weight: bold;
          color: #2c3e50;
          font-variant-numeric: tabular-nums;
        }
        .controls {
          display: flex;
          gap: 0.75rem;
          justify-content: center;
        }
        button {
          width: 48px;
          height: 48px;
          font-size: 1.5rem;
          border: none;
          border-radius: 50%;
          cursor: pointer;
          transition: all 0.2s;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        button:hover {
          transform: scale(1.1);
          box-shadow: 0 4px 12px rgba(0,0,0,0.2);
        }
        button:active {
          transform: scale(0.95);
        }
        .dec {
          background: #ff6b6b;
          color: white;
        }
        .inc {
          background: #51cf66;
          color: white;
        }
      </style>
      <div class="counter">
        <div class="header">
          <span class="badge">React</span>
          <h3>${title}</h3>
        </div>
        <div class="display">
          <span class="count">${this.state.count}</span>
        </div>
        <div class="controls">
          <button class="dec" aria-label="Decrease">−</button>
          <button class="inc" aria-label="Increase">+</button>
        </div>
      </div>
    `

    this.shadowRoot.querySelector('.dec').addEventListener('click', this.handleDecrement)
    this.shadowRoot.querySelector('.inc').addEventListener('click', this.handleIncrement)
  }
}

customElements.define('mfe-counter-react', CounterReact)

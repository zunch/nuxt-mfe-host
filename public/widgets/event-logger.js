// Event Logger Web Component - Shows MFE communication
class EventLogger extends HTMLElement {
  constructor() {
    super()
    this.events = []
    this.maxEvents = 50
    this.attachShadow({ mode: 'open' })
  }

  connectedCallback() {
    this.render()
    this.setupEventListeners()
  }

  setupEventListeners() {
    // Listen to all MFE events
    const eventTypes = [
      'counter-changed',
      'todos-changed',
      'reset-counters',
      'set-count',
      'add-todo',
      'clear-todos'
    ]

    eventTypes.forEach(eventType => {
      window.addEventListener(`mfe:${eventType}`, (e) => {
        this.logEvent(eventType, e.detail)
      })
    })

    // Also listen directly on event bus if available
    if (window.mfeEventBus) {
      eventTypes.forEach(eventType => {
        window.mfeEventBus.on(eventType, (payload) => {
          this.logEvent(eventType, payload)
        })
      })
    }
  }

  logEvent(type, payload) {
    this.events.unshift({
      id: Date.now(),
      time: new Date().toLocaleTimeString('sv-SE'),
      type,
      payload
    })

    if (this.events.length > this.maxEvents) {
      this.events = this.events.slice(0, this.maxEvents)
    }

    this.render()
  }

  clearEvents() {
    this.events = []
    this.render()
  }

  render() {
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          font-family: 'Monaco', 'Menlo', monospace;
          font-size: 0.8rem;
        }
        .logger {
          padding: 1rem;
          border: 2px solid #2c3e50;
          border-radius: 8px;
          background: #1a1a2e;
          color: #eee;
        }
        .header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 1rem;
          padding-bottom: 0.5rem;
          border-bottom: 1px solid #34495e;
        }
        .title-group {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }
        .badge {
          padding: 0.2rem 0.4rem;
          background: #e74c3c;
          color: white;
          border-radius: 3px;
          font-size: 0.65rem;
          text-transform: uppercase;
        }
        h3 {
          margin: 0;
          color: #3498db;
          font-size: 0.9rem;
          font-weight: normal;
        }
        .clear-btn {
          padding: 0.25rem 0.5rem;
          background: #34495e;
          color: #bdc3c7;
          border: none;
          border-radius: 3px;
          cursor: pointer;
          font-size: 0.7rem;
          transition: background 0.2s;
        }
        .clear-btn:hover {
          background: #e74c3c;
          color: white;
        }
        .events {
          max-height: 200px;
          overflow-y: auto;
        }
        .event {
          padding: 0.5rem;
          margin-bottom: 0.25rem;
          background: #16213e;
          border-radius: 4px;
          border-left: 3px solid #3498db;
        }
        .event-header {
          display: flex;
          justify-content: space-between;
          margin-bottom: 0.25rem;
        }
        .event-type {
          color: #2ecc71;
        }
        .event-time {
          color: #7f8c8d;
          font-size: 0.7rem;
        }
        .event-payload {
          color: #f39c12;
          font-size: 0.75rem;
          word-break: break-all;
        }
        .empty {
          color: #7f8c8d;
          text-align: center;
          padding: 2rem;
          font-style: italic;
        }
        .events::-webkit-scrollbar {
          width: 6px;
        }
        .events::-webkit-scrollbar-track {
          background: #1a1a2e;
        }
        .events::-webkit-scrollbar-thumb {
          background: #34495e;
          border-radius: 3px;
        }
      </style>
      <div class="logger">
        <div class="header">
          <div class="title-group">
            <span class="badge">Live</span>
            <h3>Event Logger</h3>
          </div>
          <button class="clear-btn">Rensa</button>
        </div>
        <div class="events">
          ${this.events.length === 0
            ? '<div class="empty">Väntar på events...</div>'
            : this.events.map(event => `
                <div class="event">
                  <div class="event-header">
                    <span class="event-type">${event.type}</span>
                    <span class="event-time">${event.time}</span>
                  </div>
                  <div class="event-payload">${JSON.stringify(event.payload)}</div>
                </div>
              `).join('')
          }
        </div>
      </div>
    `

    this.shadowRoot.querySelector('.clear-btn').addEventListener('click', () => this.clearEvents())
  }
}

customElements.define('mfe-event-logger', EventLogger)

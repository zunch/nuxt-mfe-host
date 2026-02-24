// PyScript Calculator Widget Loader
// This module loads PyScript runtime and defines a custom element

const PYSCRIPT_VERSION = '2024.1.1'
const PYSCRIPT_CSS = `https://pyscript.net/releases/${PYSCRIPT_VERSION}/core.css`
const PYSCRIPT_JS = `https://pyscript.net/releases/${PYSCRIPT_VERSION}/core.js`

let pyScriptLoaded = false
let pyScriptLoading = null

async function loadPyScript() {
  if (pyScriptLoaded) return
  if (pyScriptLoading) return pyScriptLoading

  pyScriptLoading = new Promise((resolve, reject) => {
    // Load CSS
    if (!document.querySelector(`link[href="${PYSCRIPT_CSS}"]`)) {
      const link = document.createElement('link')
      link.rel = 'stylesheet'
      link.href = PYSCRIPT_CSS
      document.head.appendChild(link)
    }

    // Load JS
    if (!document.querySelector(`script[src="${PYSCRIPT_JS}"]`)) {
      const script = document.createElement('script')
      script.type = 'module'
      script.src = PYSCRIPT_JS
      script.onload = () => {
        pyScriptLoaded = true
        resolve()
      }
      script.onerror = () => reject(new Error('Failed to load PyScript'))
      document.head.appendChild(script)
    } else {
      pyScriptLoaded = true
      resolve()
    }
  })

  return pyScriptLoading
}

// Define the custom element
class PyScriptCalculator extends HTMLElement {
  constructor() {
    super()
    this.attachShadow({ mode: 'open' })
  }

  connectedCallback() {
    this.render()
    this.setupEventBus()
  }

  disconnectedCallback() {
    // Cleanup if needed
  }

  get title() {
    return this.getAttribute('title') || 'Python Calculator'
  }

  render() {
    const widgetBaseUrl = new URL('.', import.meta.url).href

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          font-family: system-ui, -apple-system, sans-serif;
        }
        .calculator {
          padding: 1rem;
          background: linear-gradient(135deg, #306998 0%, #FFD43B 100%);
          border-radius: 8px;
          color: white;
        }
        .calculator-header {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          margin-bottom: 1rem;
        }
        .calculator-header h3 {
          margin: 0;
          font-size: 1rem;
        }
        .python-logo {
          width: 24px;
          height: 24px;
        }
        .badge {
          background: rgba(255,255,255,0.2);
          padding: 0.25rem 0.5rem;
          border-radius: 4px;
          font-size: 0.7rem;
          margin-left: auto;
        }
        .display {
          background: #1e1e1e;
          color: #FFD43B;
          padding: 0.75rem;
          border-radius: 4px;
          font-family: 'Consolas', monospace;
          font-size: 1.25rem;
          text-align: right;
          margin-bottom: 0.75rem;
          min-height: 1.5em;
          word-break: break-all;
        }
        .buttons {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 0.5rem;
        }
        button {
          padding: 0.75rem;
          font-size: 1rem;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          transition: transform 0.1s, opacity 0.2s;
          font-weight: 500;
        }
        button:hover {
          opacity: 0.9;
          transform: scale(1.02);
        }
        button:active {
          transform: scale(0.98);
        }
        .num {
          background: #2d2d2d;
          color: white;
        }
        .op {
          background: #FFD43B;
          color: #306998;
        }
        .clear {
          background: #e74c3c;
          color: white;
        }
        .equals {
          background: #27ae60;
          color: white;
          grid-column: span 2;
        }
        .info {
          margin-top: 0.75rem;
          font-size: 0.75rem;
          opacity: 0.8;
          text-align: center;
        }
        .loading {
          text-align: center;
          padding: 2rem;
        }
        .spinner {
          width: 32px;
          height: 32px;
          border: 3px solid rgba(255,255,255,0.3);
          border-top-color: #FFD43B;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
          margin: 0 auto 1rem;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      </style>

      <div class="calculator">
        <div class="calculator-header">
          <svg class="python-logo" viewBox="0 0 256 255" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <linearGradient id="a" x1="12.959%" x2="79.639%" y1="12.039%" y2="78.201%">
                <stop offset="0%" stop-color="#387EB8"/>
                <stop offset="100%" stop-color="#366994"/>
              </linearGradient>
              <linearGradient id="b" x1="19.128%" x2="90.742%" y1="20.579%" y2="88.429%">
                <stop offset="0%" stop-color="#FFE052"/>
                <stop offset="100%" stop-color="#FFC331"/>
              </linearGradient>
            </defs>
            <path fill="url(#a)" d="M126.916.072c-64.832 0-60.784 28.115-60.784 28.115l.072 29.128h61.868v8.745H41.631S.145 61.355.145 126.77c0 65.417 36.21 63.097 36.21 63.097h21.61v-30.356s-1.165-36.21 35.632-36.21h61.362s34.475.557 34.475-33.319V33.97S194.67.072 126.916.072zM92.802 19.66a11.12 11.12 0 0 1 11.13 11.13 11.12 11.12 0 0 1-11.13 11.13 11.12 11.12 0 0 1-11.13-11.13 11.12 11.12 0 0 1 11.13-11.13z"/>
            <path fill="url(#b)" d="M128.757 254.126c64.832 0 60.784-28.115 60.784-28.115l-.072-29.127H127.6v-8.745h86.441s41.486 4.705 41.486-60.712c0-65.416-36.21-63.096-36.21-63.096h-21.61v30.355s1.165 36.21-35.632 36.21h-61.362s-34.475-.557-34.475 33.32v56.013s-5.235 33.897 62.518 33.897zm34.114-19.586a11.12 11.12 0 0 1-11.13-11.13 11.12 11.12 0 0 1 11.13-11.131 11.12 11.12 0 0 1 11.13 11.13 11.12 11.12 0 0 1-11.13 11.13z"/>
          </svg>
          <h3>${this.title}</h3>
          <span class="badge">PyScript</span>
        </div>

        <div class="display" id="display">0</div>

        <div class="buttons">
          <button class="clear" data-action="clear">C</button>
          <button class="op" data-action="operator" data-value="(">(</button>
          <button class="op" data-action="operator" data-value=")">)</button>
          <button class="op" data-action="operator" data-value="/">÷</button>

          <button class="num" data-action="number" data-value="7">7</button>
          <button class="num" data-action="number" data-value="8">8</button>
          <button class="num" data-action="number" data-value="9">9</button>
          <button class="op" data-action="operator" data-value="*">×</button>

          <button class="num" data-action="number" data-value="4">4</button>
          <button class="num" data-action="number" data-value="5">5</button>
          <button class="num" data-action="number" data-value="6">6</button>
          <button class="op" data-action="operator" data-value="-">−</button>

          <button class="num" data-action="number" data-value="1">1</button>
          <button class="num" data-action="number" data-value="2">2</button>
          <button class="num" data-action="number" data-value="3">3</button>
          <button class="op" data-action="operator" data-value="+">+</button>

          <button class="num" data-action="number" data-value="0">0</button>
          <button class="num" data-action="number" data-value=".">.</button>
          <button class="equals" data-action="equals">=</button>
        </div>

        <p class="info">Calculations powered by Python via WebAssembly</p>
      </div>

      <script type="py" id="py-calc">
from pyscript import document, window

expression = "0"
just_calculated = False

def safe_eval(expr):
    """Safely evaluate a mathematical expression using Python"""
    try:
        # Only allow safe characters
        allowed = set('0123456789.+-*/(). ')
        if not all(c in allowed for c in expr):
            return "Error"

        # Use Python's eval with restricted globals
        result = eval(expr, {"__builtins__": {}}, {})

        # Format result
        if isinstance(result, float):
            if result.is_integer():
                return str(int(result))
            return f"{result:.10g}"
        return str(result)
    except ZeroDivisionError:
        return "Div by 0"
    except:
        return "Error"

def update_display():
    global expression
    # Find display in shadow DOM
    host = document.querySelector('pyscript-calculator')
    if host and host.shadowRoot:
        display = host.shadowRoot.getElementById('display')
        if display:
            display.textContent = expression

def handle_number(value):
    global expression, just_calculated
    if expression == "0" or just_calculated:
        expression = value
        just_calculated = False
    else:
        expression += value
    update_display()

def handle_operator(value):
    global expression, just_calculated
    just_calculated = False
    expression += value
    update_display()

def handle_clear():
    global expression, just_calculated
    expression = "0"
    just_calculated = False
    update_display()

def handle_equals():
    global expression, just_calculated
    expression = safe_eval(expression)
    just_calculated = True
    update_display()

    # Emit event to host
    if hasattr(window, 'mfeEventBus'):
        window.mfeEventBus.emit('calculator-result', {'result': expression, 'source': 'python'})

# Expose functions globally for the button handlers
window.pyCalcNumber = handle_number
window.pyCalcOperator = handle_operator
window.pyCalcClear = handle_clear
window.pyCalcEquals = handle_equals
      </script>
    `

    // Setup button click handlers
    this.shadowRoot.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const action = btn.dataset.action
        const value = btn.dataset.value

        switch(action) {
          case 'number':
            if (window.pyCalcNumber) {
              window.pyCalcNumber(value)
            } else {
              this.fallbackCalc('number', value)
            }
            break
          case 'operator':
            if (window.pyCalcOperator) {
              window.pyCalcOperator(value)
            } else {
              this.fallbackCalc('operator', value)
            }
            break
          case 'clear':
            if (window.pyCalcClear) {
              window.pyCalcClear()
            } else {
              this.fallbackCalc('clear')
            }
            break
          case 'equals':
            if (window.pyCalcEquals) {
              window.pyCalcEquals()
            } else {
              this.fallbackCalc('equals')
            }
            break
        }
      })
    })

    // Initialize PyScript
    this.initPyScript()
  }

  // Fallback JS calculator if PyScript hasn't loaded yet
  fallbackCalc(action, value) {
    const display = this.shadowRoot.getElementById('display')
    let expr = display.textContent

    switch(action) {
      case 'number':
        if (expr === '0' || expr === 'Error') {
          display.textContent = value
        } else {
          display.textContent = expr + value
        }
        break
      case 'operator':
        display.textContent = expr + value
        break
      case 'clear':
        display.textContent = '0'
        break
      case 'equals':
        try {
          const result = Function('"use strict"; return (' + expr + ')')()
          display.textContent = Number.isInteger(result) ? result : result.toFixed(10).replace(/\.?0+$/, '')
        } catch {
          display.textContent = 'Error'
        }
        break
    }
  }

  async initPyScript() {
    try {
      await loadPyScript()
      // PyScript will automatically process the <script type="py"> tag
    } catch (err) {
      console.warn('[PyScript Calculator] PyScript failed to load, using JS fallback', err)
    }
  }

  setupEventBus() {
    // Listen for events from host via CustomEvent (avoids double-firing)
    window.addEventListener('mfe:clear-calculator', () => {
      if (window.pyCalcClear) {
        window.pyCalcClear()
      } else {
        this.fallbackCalc('clear')
      }
    })
  }
}

// Register custom element
if (!customElements.get('pyscript-calculator')) {
  customElements.define('pyscript-calculator', PyScriptCalculator)
}

export { PyScriptCalculator }

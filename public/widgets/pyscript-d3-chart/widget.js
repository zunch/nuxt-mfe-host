// PyScript D3 Chart Widget
// Combines Python data processing with D3.js visualization

const PYSCRIPT_VERSION = '2024.1.1'
const PYSCRIPT_JS = `https://pyscript.net/releases/${PYSCRIPT_VERSION}/core.js`
const D3_JS = 'https://d3js.org/d3.v7.min.js'

let pyScriptLoaded = false
let pyScriptLoading = null
let d3Loaded = false

async function loadScript(url, check) {
  if (check && check()) return

  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${url}"]`)) {
      resolve()
      return
    }
    const script = document.createElement('script')
    script.src = url
    script.onload = resolve
    script.onerror = () => reject(new Error(`Failed to load: ${url}`))
    document.head.appendChild(script)
  })
}

async function loadDependencies() {
  // Load D3 first
  await loadScript(D3_JS, () => window.d3)
  d3Loaded = true

  // Load PyScript
  if (!pyScriptLoaded && !pyScriptLoading) {
    pyScriptLoading = loadScript(PYSCRIPT_JS, () => window.PyScript)
    await pyScriptLoading
    pyScriptLoaded = true
  }
  return pyScriptLoading
}

class PyScriptD3Chart extends HTMLElement {
  constructor() {
    super()
    this.attachShadow({ mode: 'open' })
    this.chartId = `chart-${Math.random().toString(36).substr(2, 9)}`
  }

  connectedCallback() {
    this.render()
    this.setupEventBus()
  }

  get title() {
    return this.getAttribute('title') || 'Python + D3 Chart'
  }

  get chartType() {
    return this.getAttribute('chart-type') || 'bar'
  }

  render() {
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          font-family: system-ui, -apple-system, sans-serif;
        }
        .widget {
          padding: 1rem;
          background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
          border-radius: 8px;
          color: white;
        }
        .header {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          margin-bottom: 1rem;
        }
        .header h3 {
          margin: 0;
          font-size: 1rem;
          flex: 1;
        }
        .badge {
          background: rgba(255,255,255,0.15);
          padding: 0.25rem 0.5rem;
          border-radius: 4px;
          font-size: 0.65rem;
        }
        .badge.python {
          background: linear-gradient(135deg, #306998, #FFD43B);
        }
        .badge.d3 {
          background: #f9a03c;
          color: #1a1a2e;
        }
        .chart-container {
          background: #0f0f1a;
          border-radius: 6px;
          padding: 1rem;
          min-height: 250px;
          position: relative;
        }
        .chart-area {
          width: 100%;
          height: 220px;
        }
        .chart-area svg {
          width: 100%;
          height: 100%;
        }
        .controls {
          display: flex;
          gap: 0.5rem;
          margin-top: 1rem;
          flex-wrap: wrap;
        }
        button {
          padding: 0.4rem 0.8rem;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-size: 0.75rem;
          transition: transform 0.1s, opacity 0.2s;
          background: #3498db;
          color: white;
        }
        button:hover {
          opacity: 0.9;
          transform: scale(1.02);
        }
        button.randomize { background: #9b59b6; }
        button.sort-asc { background: #27ae60; }
        button.sort-desc { background: #e67e22; }
        button.reset { background: #e74c3c; }
        .stats {
          margin-top: 1rem;
          padding: 0.75rem;
          background: rgba(255,255,255,0.05);
          border-radius: 4px;
          font-size: 0.75rem;
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(100px, 1fr));
          gap: 0.5rem;
        }
        .stat {
          text-align: center;
        }
        .stat-value {
          font-size: 1.1rem;
          font-weight: bold;
          color: #3498db;
        }
        .stat-label {
          color: #7f8c8d;
          font-size: 0.65rem;
          text-transform: uppercase;
        }
        .loading {
          display: flex;
          align-items: center;
          justify-content: center;
          height: 220px;
          color: #7f8c8d;
        }
        .spinner {
          width: 24px;
          height: 24px;
          border: 2px solid rgba(255,255,255,0.1);
          border-top-color: #3498db;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
          margin-right: 0.5rem;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        .bar { fill: #3498db; }
        .bar:hover { fill: #2980b9; }
        .axis path, .axis line { stroke: #34495e; }
        .axis text { fill: #95a5a6; font-size: 10px; }
        .grid line { stroke: #2c3e50; stroke-opacity: 0.5; }
      </style>

      <div class="widget">
        <div class="header">
          <span class="badge python">Python</span>
          <span class="badge d3">D3.js</span>
          <h3>${this.title}</h3>
        </div>

        <div class="chart-container">
          <div class="chart-area" id="${this.chartId}">
            <div class="loading">
              <div class="spinner"></div>
              <span>Loading Python + D3...</span>
            </div>
          </div>
        </div>

        <div class="controls">
          <button class="randomize" data-action="randomize">Randomize Data</button>
          <button class="sort-asc" data-action="sort-asc">Sort Ascending</button>
          <button class="sort-desc" data-action="sort-desc">Sort Descending</button>
          <button class="reset" data-action="reset">Reset</button>
        </div>

        <div class="stats">
          <div class="stat">
            <div class="stat-value" id="stat-mean">-</div>
            <div class="stat-label">Mean</div>
          </div>
          <div class="stat">
            <div class="stat-value" id="stat-median">-</div>
            <div class="stat-label">Median</div>
          </div>
          <div class="stat">
            <div class="stat-value" id="stat-std">-</div>
            <div class="stat-label">Std Dev</div>
          </div>
          <div class="stat">
            <div class="stat-value" id="stat-sum">-</div>
            <div class="stat-label">Sum</div>
          </div>
        </div>
      </div>
    `

    this.setupButtons()
    this.initChart()
  }

  setupButtons() {
    this.shadowRoot.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action
        if (window.pyChartAction) {
          window.pyChartAction(action, this.chartId)
        }
      })
    })
  }

  async initChart() {
    try {
      await loadDependencies()

      // Initialize with Python
      const initScript = document.createElement('script')
      initScript.type = 'py'
      initScript.id = `py-d3-${this.chartId}`
      initScript.textContent = this.getPythonCode()
      document.body.appendChild(initScript)

      // Wait for PyScript to initialize and then draw
      setTimeout(() => {
        if (window.pyChartInit) {
          window.pyChartInit(this.chartId)
        }
      }, 2000)

    } catch (err) {
      console.error('[PyScript D3 Chart] Failed to load:', err)
      const chartArea = this.shadowRoot.querySelector('.chart-area')
      if (chartArea) {
        chartArea.innerHTML = '<div class="loading">Failed to load dependencies</div>'
      }
    }
  }

  getPythonCode() {
    return `
from pyscript import window
import random
import math

# Store chart data globally
chart_data = {}

def calculate_stats(data):
    """Calculate statistics using pure Python"""
    if not data:
        return {'mean': 0, 'median': 0, 'std': 0, 'sum': 0}

    n = len(data)
    total = sum(data)
    mean = total / n

    # Median
    sorted_data = sorted(data)
    if n % 2 == 0:
        median = (sorted_data[n//2 - 1] + sorted_data[n//2]) / 2
    else:
        median = sorted_data[n//2]

    # Standard deviation
    variance = sum((x - mean) ** 2 for x in data) / n
    std = math.sqrt(variance)

    return {
        'mean': round(mean, 1),
        'median': round(median, 1),
        'std': round(std, 1),
        'sum': round(total, 1)
    }

def update_stats_display(chart_id, stats):
    """Update the stats display in the shadow DOM"""
    # Find the host element
    host = window.document.querySelector('pyscript-d3-chart')
    if host and host.shadowRoot:
        for key in ['mean', 'median', 'std', 'sum']:
            el = host.shadowRoot.getElementById(f'stat-{key}')
            if el:
                el.textContent = str(stats[key])

def draw_chart(chart_id, data, labels):
    """Draw bar chart using D3.js"""
    d3 = window.d3

    # Find chart container in shadow DOM
    host = window.document.querySelector('pyscript-d3-chart')
    if not host or not host.shadowRoot:
        return

    container = host.shadowRoot.getElementById(chart_id)
    if not container:
        return

    # Clear previous content
    container.innerHTML = ''

    # Chart dimensions
    width = container.clientWidth or 400
    height = 220
    margin = {'top': 20, 'right': 20, 'bottom': 40, 'left': 45}
    inner_width = width - margin['left'] - margin['right']
    inner_height = height - margin['top'] - margin['bottom']

    # Create SVG
    svg = d3.select(container).append('svg').attr('width', width).attr('height', height)
    g = svg.append('g').attr('transform', f"translate({margin['left']},{margin['top']})")

    # Scales
    x = d3.scaleBand().domain(labels).range([0, inner_width]).padding(0.2)
    y = d3.scaleLinear().domain([0, max(data) * 1.1]).range([inner_height, 0])

    # Grid lines
    g.append('g').attr('class', 'grid').selectAll('line').data(y.ticks(5)).enter().append('line').attr('x1', 0).attr('x2', inner_width).attr('y1', lambda d, i, nodes: y(d)).attr('y2', lambda d, i, nodes: y(d))

    # Bars with animation
    bars = g.selectAll('.bar').data(data).enter().append('rect').attr('class', 'bar').attr('x', lambda d, i, nodes: x(labels[i])).attr('width', x.bandwidth()).attr('y', inner_height).attr('height', 0)

    bars.transition().duration(800).attr('y', lambda d, i, nodes: y(d)).attr('height', lambda d, i, nodes: inner_height - y(d))

    # X axis
    g.append('g').attr('class', 'axis').attr('transform', f'translate(0,{inner_height})').call(d3.axisBottom(x))

    # Y axis
    g.append('g').attr('class', 'axis').call(d3.axisLeft(y).ticks(5))

    # Calculate and display stats
    stats = calculate_stats(data)
    update_stats_display(chart_id, stats)

    # Emit event
    if hasattr(window, 'mfeEventBus'):
        window.mfeEventBus.emit('chart-updated', {
            'source': 'pyscript-d3',
            'chartId': chart_id,
            'stats': stats
        })

def init_chart(chart_id):
    """Initialize chart with default data"""
    labels = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']
    data = [28, 55, 43, 91, 81, 53, 19, 67]

    chart_data[chart_id] = {'labels': labels, 'data': data}
    draw_chart(chart_id, data, labels)

def chart_action(action, chart_id):
    """Handle chart actions"""
    if chart_id not in chart_data:
        init_chart(chart_id)
        return

    labels = chart_data[chart_id]['labels']
    data = chart_data[chart_id]['data']

    if action == 'randomize':
        data = [random.randint(10, 100) for _ in range(len(labels))]
    elif action == 'sort-asc':
        # Sort data and labels together
        paired = sorted(zip(data, labels))
        data = [p[0] for p in paired]
        labels = [p[1] for p in paired]
    elif action == 'sort-desc':
        paired = sorted(zip(data, labels), reverse=True)
        data = [p[0] for p in paired]
        labels = [p[1] for p in paired]
    elif action == 'reset':
        labels = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']
        data = [28, 55, 43, 91, 81, 53, 19, 67]

    chart_data[chart_id] = {'labels': labels, 'data': data}
    draw_chart(chart_id, data, labels)

def set_chart_data(chart_id, new_data, new_labels=None):
    """Set chart data from external source"""
    if new_labels is None:
        new_labels = [str(i) for i in range(len(new_data))]

    chart_data[chart_id] = {'labels': new_labels, 'data': new_data}
    draw_chart(chart_id, new_data, new_labels)

# Expose functions globally
window.pyChartInit = init_chart
window.pyChartAction = chart_action
window.pyChartSetData = set_chart_data
`
  }

  setupEventBus() {
    // Listen for data updates
    window.addEventListener('mfe:set-chart-data', (e) => {
      if (window.pyChartSetData && e.detail) {
        const { data, labels } = e.detail
        window.pyChartSetData(this.chartId, data, labels || null)
      }
    })

    window.addEventListener('mfe:chart-randomize', () => {
      if (window.pyChartAction) {
        window.pyChartAction('randomize', this.chartId)
      }
    })
  }
}

if (!customElements.get('pyscript-d3-chart')) {
  customElements.define('pyscript-d3-chart', PyScriptD3Chart)
}

export { PyScriptD3Chart }

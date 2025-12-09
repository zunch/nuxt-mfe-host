// Todo List Web Component
class TodoWidget extends HTMLElement {
  constructor() {
    super()
    this.todos = []
    this.attachShadow({ mode: 'open' })
  }

  static get observedAttributes() {
    return ['title']
  }

  connectedCallback() {
    this.render()
    this.setupEventListeners()
  }

  attributeChangedCallback() {
    this.render()
  }

  setupEventListeners() {
    window.addEventListener('mfe:add-todo', (e) => {
      if (e.detail?.text) {
        this.addTodo(e.detail.text)
      }
    })

    window.addEventListener('mfe:clear-todos', () => {
      this.todos = []
      this.render()
      this.emitChange()
    })
  }

  addTodo(text) {
    this.todos.push({
      id: Date.now(),
      text,
      completed: false
    })
    this.render()
    this.emitChange()
  }

  toggleTodo(id) {
    const todo = this.todos.find(t => t.id === id)
    if (todo) {
      todo.completed = !todo.completed
      this.render()
      this.emitChange()
    }
  }

  deleteTodo(id) {
    this.todos = this.todos.filter(t => t.id !== id)
    this.render()
    this.emitChange()
  }

  emitChange() {
    if (window.mfeEventBus) {
      window.mfeEventBus.emit('todos-changed', {
        widget: 'todo-widget',
        count: this.todos.length,
        completed: this.todos.filter(t => t.completed).length
      })
    }

    this.dispatchEvent(
      new CustomEvent('todos-changed', {
        detail: { todos: this.todos },
        bubbles: true
      })
    )
  }

  handleSubmit(e) {
    e.preventDefault()
    const input = this.shadowRoot.querySelector('input')
    const text = input.value.trim()
    if (text) {
      this.addTodo(text)
      input.value = ''
    }
  }

  render() {
    const title = this.getAttribute('title') || 'Todo List'
    const completedCount = this.todos.filter(t => t.completed).length

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          font-family: system-ui, sans-serif;
        }
        .todo-widget {
          padding: 1.5rem;
          border: 2px solid #9b59b6;
          border-radius: 8px;
          background: linear-gradient(135deg, #f8f4fc 0%, #f0e6f6 100%);
        }
        .header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 1rem;
        }
        .title-group {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }
        .badge {
          padding: 0.25rem 0.5rem;
          background: #9b59b6;
          color: white;
          border-radius: 4px;
          font-size: 0.75rem;
        }
        h3 {
          margin: 0;
          color: #8e44ad;
          font-size: 1.1rem;
        }
        .stats {
          font-size: 0.875rem;
          color: #7f8c8d;
        }
        form {
          display: flex;
          gap: 0.5rem;
          margin-bottom: 1rem;
        }
        input {
          flex: 1;
          padding: 0.5rem 0.75rem;
          border: 1px solid #ddd;
          border-radius: 4px;
          font-size: 0.875rem;
        }
        input:focus {
          outline: none;
          border-color: #9b59b6;
          box-shadow: 0 0 0 2px rgba(155, 89, 182, 0.2);
        }
        button[type="submit"] {
          padding: 0.5rem 1rem;
          background: #9b59b6;
          color: white;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-size: 0.875rem;
          transition: background 0.2s;
        }
        button[type="submit"]:hover {
          background: #8e44ad;
        }
        .todo-list {
          list-style: none;
          padding: 0;
          margin: 0;
          max-height: 200px;
          overflow-y: auto;
        }
        .todo-item {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.5rem;
          background: white;
          border-radius: 4px;
          margin-bottom: 0.5rem;
          transition: opacity 0.2s;
        }
        .todo-item.completed {
          opacity: 0.6;
        }
        .todo-item.completed .todo-text {
          text-decoration: line-through;
        }
        .checkbox {
          width: 20px;
          height: 20px;
          cursor: pointer;
          accent-color: #9b59b6;
        }
        .todo-text {
          flex: 1;
          font-size: 0.875rem;
        }
        .delete-btn {
          padding: 0.25rem 0.5rem;
          background: #e74c3c;
          color: white;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-size: 0.75rem;
          opacity: 0;
          transition: opacity 0.2s;
        }
        .todo-item:hover .delete-btn {
          opacity: 1;
        }
        .empty {
          text-align: center;
          color: #95a5a6;
          padding: 2rem;
          font-style: italic;
        }
      </style>
      <div class="todo-widget">
        <div class="header">
          <div class="title-group">
            <span class="badge">Widget</span>
            <h3>${title}</h3>
          </div>
          <span class="stats">${completedCount}/${this.todos.length} klara</span>
        </div>
        <form>
          <input type="text" placeholder="Lägg till uppgift..." />
          <button type="submit">Lägg till</button>
        </form>
        ${this.todos.length === 0
          ? '<div class="empty">Inga uppgifter ännu</div>'
          : `<ul class="todo-list">
              ${this.todos.map(todo => `
                <li class="todo-item ${todo.completed ? 'completed' : ''}" data-id="${todo.id}">
                  <input type="checkbox" class="checkbox" ${todo.completed ? 'checked' : ''} />
                  <span class="todo-text">${todo.text}</span>
                  <button class="delete-btn">Ta bort</button>
                </li>
              `).join('')}
            </ul>`
        }
      </div>
    `

    this.shadowRoot.querySelector('form').addEventListener('submit', (e) => this.handleSubmit(e))

    this.shadowRoot.querySelectorAll('.checkbox').forEach(checkbox => {
      checkbox.addEventListener('change', (e) => {
        const id = parseInt(e.target.closest('.todo-item').dataset.id, 10)
        this.toggleTodo(id)
      })
    })

    this.shadowRoot.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = parseInt(e.target.closest('.todo-item').dataset.id, 10)
        this.deleteTodo(id)
      })
    })
  }
}

customElements.define('mfe-todo-widget', TodoWidget)

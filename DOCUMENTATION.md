# Nuxt MFE Host — Complete Documentation

A **Micro Frontend (MFE) host application** built with Nuxt 4 and Vue 3. It loads and orchestrates independent widget-based frontends (Web Components) at runtime, enabling teams to build, deploy, and integrate UI pieces independently — regardless of the framework each widget was written in.

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Project Structure](#2-project-structure)
3. [Getting Started](#3-getting-started)
4. [Core Concepts](#4-core-concepts)
   - [Widget Registry](#41-widget-registry)
   - [Script Loading](#42-script-loading)
   - [MfeContainer Component](#43-mfecontainer-component)
   - [Event Bus](#44-event-bus)
5. [Creating a New Widget](#5-creating-a-new-widget)
   - [Minimal Widget Template](#51-minimal-widget-template)
   - [Receiving Props / Attributes](#52-receiving-props--attributes)
   - [Communicating via the Event Bus](#53-communicating-via-the-event-bus)
   - [Emitting Events to the Host](#54-emitting-events-to-the-host)
6. [Registering Widgets](#6-registering-widgets)
   - [Static Registration (app.vue)](#61-static-registration-appvue)
   - [Dynamic Registration (Dynamic page)](#62-dynamic-registration-dynamic-page)
7. [Using MfeContainer in a Page](#7-using-mfecontainer-in-a-page)
8. [Using useMicroFrontend Composable](#8-using-usemicrofrontend-composable)
9. [Using useMfeEventBus Composable](#9-using-usemfeeventbus-composable)
10. [Pages Reference](#10-pages-reference)
    - [Demo Page (/)](#101-demo-page-)
    - [Dynamic Loader Page (/dynamic)](#102-dynamic-loader-page-dynamic)
11. [Included Widgets Reference](#11-included-widgets-reference)
12. [TypeScript Types](#12-typescript-types)
13. [Configuration](#13-configuration)
14. [Build & Deployment](#14-build--deployment)
15. [Extending the System](#15-extending-the-system)
16. [Troubleshooting](#16-troubleshooting)

---

## 1. Architecture Overview

```
┌────────────────────────────────────────────────────────┐
│                  Nuxt 4 Host App                       │
│                                                        │
│  ┌──────────────┐   ┌───────────────────────────────┐  │
│  │   app.vue    │   │    useMicroFrontend()          │  │
│  │  (registry)  │──▶│  register / load / mount       │  │
│  └──────────────┘   └───────────────────────────────┘  │
│                                  │                     │
│  ┌──────────────────────────────-┤                     │
│  │        MfeContainer.vue       │                     │
│  │  (lazy load + mount widget)   │                     │
│  └──────────────────────────────┘                     │
│                                                        │
│  ┌─────────────────────────────────────────────────┐   │
│  │                  EventBus                        │   │
│  │  emit / on / off / once                          │   │
│  │  window.mfeEventBus (global for Web Components)  │   │
│  └─────────────────────────────────────────────────┘   │
└────────────────────────────────────────────────────────┘
         │               │               │
    ┌────┴───┐      ┌────┴───┐      ┌────┴──────┐
    │Widget A│      │Widget B│      │ Widget C  │
    │(JS)    │      │(React) │      │(PyScript) │
    └────────┘      └────────┘      └───────────┘
       Web Components (Shadow DOM, ES Modules)
```

**Key principles:**

- The host owns the shell (layout, routing, navigation).
- Each widget is a self-contained **Web Component** (`customElements.define()`).
- Widgets are loaded as ES module `<script type="module">` tags from any URL.
- Widgets are completely isolated via **Shadow DOM** — they cannot accidentally share or pollute styles.
- Widgets communicate with each other and the host via a shared **Event Bus**.
- The host can pass data into widgets via **HTML attributes** or **DOM properties**.

---

## 2. Project Structure

```
nuxt-mfe-host/
├── app/
│   ├── app.vue                    # Root component; registers all widgets on mount
│   ├── components/
│   │   └── MfeContainer.vue       # Reusable widget wrapper with lazy loading
│   ├── composables/
│   │   └── useMicroFrontend.ts    # Core API: register, load, mount, event bus
│   ├── layouts/
│   │   └── default.vue            # Header + nav + footer shell
│   ├── pages/
│   │   ├── index.vue              # Demo page (all widgets side by side)
│   │   └── dynamic.vue            # Runtime widget loader UI
│   ├── plugins/
│   │   └── mfe.ts                 # Nuxt plugin: provides $mfe globally
│   ├── types/
│   │   └── mfe.ts                 # TypeScript interfaces
│   └── utils/
│       └── eventBus.ts            # EventBus singleton
├── public/
│   └── widgets/                   # Widget JS files served as static assets
│       ├── counter-vanilla.js
│       ├── counter-react.js
│       ├── todo-widget.js
│       ├── event-logger.js
│       ├── pyscript-calculator/
│       │   └── widget.js
│       └── pyscript-d3-chart/
│           └── widget.js
├── nuxt.config.ts
├── package.json
└── tsconfig.json
```

---

## 3. Getting Started

### Prerequisites

- **Node.js** ≥ 18
- **npm** ≥ 9

### Install & Run

```bash
# Clone the repository
git clone <your-repo-url>
cd nuxt-mfe-host

# Install dependencies
npm install

# Start the development server
npm run dev
```

The app will be available at `http://localhost:3000`.

### Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server with hot reload |
| `npm run build` | Build for production |
| `npm run preview` | Preview the production build locally |
| `npm run generate` | Generate a fully static site |
| `npm run typecheck` | Run TypeScript type checking |

---

## 4. Core Concepts

### 4.1 Widget Registry

The registry is a reactive, shared map of widget configurations. Each widget must be registered before it can be loaded or mounted. The registry lives for the lifetime of the application and is shared across all composable instances.

A registry entry looks like this:

```typescript
interface MfeConfig {
  name: string                      // Unique identifier for the widget
  url: string                       // URL of the JS module to load
  tagName?: string                  // HTML custom element tag (default: mfe-<name>)
  props?: Record<string, unknown>   // Default props/attributes to pass
  shadowDom?: boolean               // Whether the widget uses Shadow DOM
}
```

### 4.2 Script Loading

When a widget is loaded, a `<script type="module" src="...">` tag is injected into `<head>`. The system deduplicates automatically — loading the same URL twice has no effect. Loading is promise-based, so multiple callers waiting for the same script share a single network request.

### 4.3 MfeContainer Component

`MfeContainer` is the primary way to embed widgets inside Vue pages and components. It handles:

- **Lazy loading** via `IntersectionObserver` — the widget script is only fetched when the container scrolls into view.
- **Eager loading** via the `eager` prop — loads immediately without waiting for viewport visibility.
- **Loading state** — shows a spinner while the script is fetching.
- **Error state** — shows an error message with a **Retry** button.
- **Cleanup** — unmounts the Web Component when the Vue component is destroyed.
- **Prop reactivity** — watches for changes to `props` and updates the underlying element's attributes/properties.

### 4.4 Event Bus

The event bus enables decoupled communication between the host and widgets, and between widgets themselves. It operates on two layers simultaneously:

| Layer | Mechanism | Used by |
|-------|-----------|---------|
| Internal | `Map<string, Set<callback>>` | Vue components, composables |
| Broadcast | `window.dispatchEvent(new CustomEvent('mfe:<event>'))` | Web Components inside Shadow DOM |

The event bus is exposed globally as `window.mfeEventBus` so that widget scripts can access it without any import.

---

## 5. Creating a New Widget

Widgets are standard **Web Components** written as ES modules. They can be written in vanilla JavaScript, a framework like React/Svelte compiled to Web Components, or even Python via PyScript.

### 5.1 Minimal Widget Template

```javascript
// public/widgets/my-widget.js

class MyWidget extends HTMLElement {
  constructor() {
    super()
    this.attachShadow({ mode: 'open' })
  }

  connectedCallback() {
    this.render()
    this.setupEventBus()
  }

  disconnectedCallback() {
    // Clean up listeners when removed from DOM
  }

  render() {
    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          padding: 1rem;
          font-family: system-ui, sans-serif;
        }
        h2 { color: #333; }
      </style>
      <h2>My Widget</h2>
      <p>Hello from my widget!</p>
    `
  }

  setupEventBus() {
    // Listen for events from the host or other widgets
    window.addEventListener('mfe:some-event', (e) => {
      console.log('Received:', e.detail)
    })
  }
}

customElements.define('my-widget', MyWidget)
```

> **Important:** The `customElements.define()` call registers the tag name. This name must match the `tagName` you specify when registering the widget in the host.

### 5.2 Receiving Props / Attributes

The host can pass data to your widget via HTML attributes. Read them in `connectedCallback` or `attributeChangedCallback`:

```javascript
class MyWidget extends HTMLElement {
  static get observedAttributes() {
    // Declare which attributes trigger attributeChangedCallback
    return ['title', 'initial-count']
  }

  connectedCallback() {
    this.title = this.getAttribute('title') || 'Default Title'
    this.count = parseInt(this.getAttribute('initial-count') || '0', 10)
    this.render()
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue) return
    if (name === 'title') this.title = newValue
    if (name === 'initial-count') this.count = parseInt(newValue, 10)
    this.render()
  }
}
```

For complex data (objects, arrays), the host sets them as **DOM properties** (not attributes). Read them directly from `this`:

```javascript
connectedCallback() {
  // this.data will be set as a property by the host
  const data = this.data || []
  this.render(data)
}
```

### 5.3 Communicating via the Event Bus

To **receive** events sent by the host or other widgets:

```javascript
connectedCallback() {
  // Using window CustomEvent (works inside Shadow DOM)
  this._onReset = () => this.reset()
  window.addEventListener('mfe:reset-widget', this._onReset)

  // Or using the global event bus directly
  if (window.mfeEventBus) {
    this._unsubscribe = window.mfeEventBus.on('reset-widget', () => this.reset())
  }
}

disconnectedCallback() {
  window.removeEventListener('mfe:reset-widget', this._onReset)
  if (this._unsubscribe) this._unsubscribe()
}
```

### 5.4 Emitting Events to the Host

To **send** events from your widget:

```javascript
emitUpdate(value) {
  // Via the global event bus (preferred)
  if (window.mfeEventBus) {
    window.mfeEventBus.emit('my-widget-updated', { value })
  }

  // Or dispatch a raw CustomEvent on the element itself
  this.dispatchEvent(new CustomEvent('my-widget-updated', {
    detail: { value },
    bubbles: true,
    composed: true   // Required to escape Shadow DOM
  }))
}
```

The `composed: true` flag is required to make the event cross the Shadow DOM boundary so that the host can listen on it.

---

## 6. Registering Widgets

### 6.1 Static Registration (app.vue)

Open [app/app.vue](app/app.vue) and add your widget to the `registerMany` call inside `onMounted`:

```typescript
// app/app.vue
onMounted(() => {
  registerMany([
    // ... existing widgets ...
    {
      name: 'my-widget',               // Unique name used in <MfeContainer>
      url: '/widgets/my-widget.js',    // Path under /public
      tagName: 'my-widget',            // Must match customElements.define()
      props: {                         // Optional default attributes
        title: 'Hello World'
      }
    }
  ])
})
```

Place your widget file at `public/widgets/my-widget.js` (or in a subfolder such as `public/widgets/my-widget/widget.js`).

### 6.2 Dynamic Registration (Dynamic page)

Navigate to `/dynamic` in the running app. Use the form to:

1. Enter a **name** (e.g. `my-widget`).
2. Enter the **URL** of the JS module (can be any absolute or relative URL).
3. Enter the **custom element tag** (must match `customElements.define()`).
4. Click **Register Widget**.

You can then select the widget from the dropdown and click **Load & Mount Widget** to test it without restarting the server.

This is ideal for:
- Testing locally hosted widgets from another dev server.
- Loading third-party widgets from a CDN.
- Prototyping before committing a widget to `app.vue`.

---

## 7. Using MfeContainer in a Page

```vue
<!-- app/pages/my-page.vue -->
<template>
  <div>
    <h1>My Page</h1>

    <!-- Basic usage — lazy loads when scrolled into view -->
    <MfeContainer name="my-widget" />

    <!-- Eager load (no Intersection Observer) -->
    <MfeContainer name="my-widget" :eager="true" />

    <!-- Pass props/attributes to the widget -->
    <MfeContainer
      name="my-widget"
      :props="{ title: 'Custom Title', 'initial-count': 42 }"
    />

    <!-- Custom loading slot -->
    <MfeContainer name="my-widget">
      <template #loading>
        <p>Please wait...</p>
      </template>
    </MfeContainer>

    <!-- Custom error slot -->
    <MfeContainer name="my-widget">
      <template #error="{ error }">
        <p>Could not load widget: {{ error.message }}</p>
      </template>
    </MfeContainer>

    <!-- Listen to events emitted by the component wrapper -->
    <MfeContainer
      name="my-widget"
      @loaded="onLoaded"
      @error="onError"
      @mounted="onMounted"
    />
  </div>
</template>

<script setup lang="ts">
function onLoaded() {
  console.log('Widget script loaded successfully')
}

function onError(error: Error) {
  console.error('Widget failed to load:', error)
}

function onMounted(element: HTMLElement) {
  console.log('Widget element mounted:', element)
}
</script>
```

### MfeContainer Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `name` | `string` | **required** | Name used when registering the widget |
| `props` | `Record<string, unknown>` | `{}` | Attributes/properties passed to the element |
| `eager` | `boolean` | `false` | Load immediately instead of waiting for viewport |

### MfeContainer Events

| Event | Payload | Description |
|-------|---------|-------------|
| `loaded` | — | Script has finished loading |
| `error` | `Error` | Loading failed |
| `mounted` | `HTMLElement` | Element was appended to the DOM |

### MfeContainer Slots

| Slot | Props | Description |
|------|-------|-------------|
| `loading` | — | Shown while script is loading |
| `error` | `{ error: Error }` | Shown when loading fails |

---

## 8. Using useMicroFrontend Composable

Use this composable when you need fine-grained control over the MFE lifecycle — for example in a custom dynamic loader.

```typescript
const {
  state,       // Ref<'idle' | 'loading' | 'loaded' | 'error'>
  error,       // Ref<Error | null>
  register,    // (config: MfeConfig) => void
  registerMany,// (configs: MfeConfig[]) => void
  getConfig,   // (name: string) => MfeConfig | undefined
  getAllRegistered, // () => string[]
  load,        // (name: string) => Promise<void>
  mount,       // (name, container, props?) => HTMLElement | null
  unmount,     // (element: HTMLElement) => void
  loadAndMount // (name, container, props?) => Promise<HTMLElement | null>
} = useMicroFrontend()
```

### Example: Manual load and mount

```typescript
const container = ref<HTMLElement | null>(null)

onMounted(async () => {
  const { loadAndMount } = useMicroFrontend()

  if (container.value) {
    const element = await loadAndMount('my-widget', container.value, {
      title: 'Dynamically Mounted'
    })

    if (element) {
      console.log('Mounted:', element.tagName)
    }
  }
})
```

### State Values

| State | Meaning |
|-------|---------|
| `idle` | No load has been attempted |
| `loading` | Script is currently being fetched |
| `loaded` | Script loaded and element is mounted |
| `error` | Loading failed; `error.value` contains the `Error` |

---

## 9. Using useMfeEventBus Composable

Use this composable in Vue components to communicate with widgets or other components.

```typescript
const { emit, on, once } = useMfeEventBus()
```

### Emit an event to all listeners (including widgets)

```typescript
// Send a 'reset' event with no payload
emit('reset-counters')

// Send an event with a payload
emit('set-count', { value: 42 })

// Send to a specific widget (by convention, include a target)
emit('add-todo', { text: 'Buy groceries' })
```

### Listen for events from widgets

```typescript
// Automatically unsubscribed when the component is unmounted
on('counter-changed', (payload) => {
  console.log('Counter updated:', payload)
})
```

### Listen for a single event

```typescript
once('widget-ready', (payload) => {
  console.log('Widget is ready:', payload)
  // Will not fire again after the first event
})
```

> Subscriptions registered via `on()` inside a Vue component are automatically removed when the component is unmounted — no manual cleanup required.

### Listening to events directly (inside a widget)

Widgets (Web Components) should use `window.addEventListener` because they live outside Vue's lifecycle:

```javascript
// Inside a Web Component
window.addEventListener('mfe:reset-counters', (event) => {
  this.reset()
})

// Or via the global bus (if you need the unsubscribe handle)
const unsubscribe = window.mfeEventBus?.on('reset-counters', () => this.reset())
```

All events emitted through `useMfeEventBus` are automatically broadcast as `CustomEvent` on `window` with the prefix `mfe:`, so `emit('reset-counters')` triggers `window` event `mfe:reset-counters`.

---

## 10. Pages Reference

### 10.1 Demo Page (/)

The `/` route renders [app/pages/index.vue](app/pages/index.vue) and serves as a live showcase of all registered widgets.

**Global control buttons** allow the host page to send events that affect all widgets simultaneously:

| Button | Event emitted | Effect |
|--------|--------------|--------|
| Reset All Counters | `reset-counters` | Resets both counter widgets to 0 |
| Set All to 100 | `set-count` `{ value: 100 }` | Sets both counters to 100 |
| Add Todo | `add-todo` `{ text: '...' }` | Adds a task to the todo widget |
| Clear Todos | `clear-todos` | Removes all todos |
| Clear Calculator | `clear-calculator` | Resets the Python calculator |
| Randomize Chart | `chart-randomize` | Generates new random chart data |

All six widgets are displayed in a responsive CSS grid. The Event Logger widget shows a live feed of every event that passes through the bus.

### 10.2 Dynamic Loader Page (/dynamic)

The `/dynamic` route renders [app/pages/dynamic.vue](app/pages/dynamic.vue) and provides a runtime UI for:

1. **Registering** a new widget by name, URL, and tag name.
2. **Listing** all currently registered widgets.
3. **Selecting** a widget and mounting it into a container.
4. **Clearing** the container and unmounting the widget.

This page uses `useMicroFrontend()` directly and is a good reference implementation for building custom loader UIs.

---

## 11. Included Widgets Reference

All widgets are in [public/widgets/](public/widgets/) and are served as static files.

### counter-vanilla.js

| Custom element tag | `mfe-counter-vanilla` |
|--------------------|----------------------|
| Attributes | `initial-count` (number), `title` (string) |
| Listens to | `mfe:reset-counters`, `mfe:set-count` |
| Emits | `mfe:count-changed` with `{ name, count }` |

A pure vanilla JS counter with increment/decrement buttons. Yellow/orange gradient theme.

---

### counter-react.js

| Custom element tag | `mfe-counter-react` |
|--------------------|---------------------|
| Attributes | `initial-count` (number), `title` (string), `theme` (`blue` \| `purple` \| `green`) |
| Listens to | `mfe:reset-counters`, `mfe:set-count` |
| Emits | `mfe:count-changed` with `{ name, count }` |

A React-style counter with a `setState()` pattern (no React dependency). Theme attribute controls the color scheme.

---

### todo-widget.js

| Custom element tag | `mfe-todo-widget` |
|--------------------|-------------------|
| Attributes | None |
| Listens to | `mfe:add-todo` with `{ text }`, `mfe:clear-todos` |
| Emits | `mfe:todos-changed` with `{ count, completed }` |

A full todo list with add, delete, and toggle-completion features. Purple/violet gradient theme.

---

### event-logger.js

| Custom element tag | `mfe-event-logger` |
|--------------------|--------------------|
| Attributes | None |
| Listens to | All `mfe:*` events (passively monitors) |
| Emits | Nothing |

A real-time log of all events passing through the bus. Shows event name, timestamp, and JSON payload. Dark terminal-style UI. Keeps the last 50 events. Useful for debugging.

---

### pyscript-calculator/widget.js

| Custom element tag | `pyscript-calculator` |
|--------------------|-----------------------|
| Attributes | None |
| Listens to | `mfe:clear-calculator` |
| Emits | `mfe:calculator-result` with `{ expression, result }` |

A fully functional calculator whose evaluation logic is written in **Python** running in the browser via **PyScript** (WebAssembly). Falls back to JavaScript if PyScript fails to load. Python logo themed.

> **Note:** First load is slower because PyScript downloads the Python runtime (~10 MB). Subsequent loads use the browser cache.

---

### pyscript-d3-chart/widget.js

| Custom element tag | `pyscript-d3-chart` |
|--------------------|---------------------|
| Attributes | None |
| Listens to | `mfe:chart-randomize` |
| Emits | `mfe:chart-updated` with `{ data, labels, stats }` |

An animated bar chart rendered with **D3.js v7**. Statistical calculations (mean, median, standard deviation, sum) are performed in **Python** via PyScript. Controls: Randomize, Sort ASC, Sort DESC, Reset.

---

## 12. TypeScript Types

All types are in [app/types/mfe.ts](app/types/mfe.ts).

```typescript
// Widget configuration used in registerMany()
interface MfeConfig {
  name: string
  url: string
  tagName?: string
  props?: Record<string, unknown>
  shadowDom?: boolean
}

// Map of name → config (the registry)
interface MfeRegistry {
  [key: string]: MfeConfig
}

// State of a single loaded widget
interface MfeInstance {
  element: HTMLElement | null
  mounted: boolean
  config: MfeConfig
}

// Event bus callback signature
type MfeEventCallback = (payload: unknown) => void

// The event bus interface
interface MfeEventBus {
  emit: (event: string, payload?: unknown) => void
  on: (event: string, callback: MfeEventCallback) => () => void  // returns unsubscribe fn
  off: (event: string, callback: MfeEventCallback) => void
  once: (event: string, callback: MfeEventCallback) => void
}

// Load lifecycle state
type MfeLoadState = 'idle' | 'loading' | 'loaded' | 'error'
```

---

## 13. Configuration

### nuxt.config.ts

```typescript
export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',
  devtools: { enabled: true },

  future: {
    compatibilityVersion: 4  // Nuxt 4 directory structure
  },

  typescript: {
    strict: true,
    typeCheck: true
  },

  vue: {
    compilerOptions: {
      // Prevent Vue from warning about unknown custom element tags
      // (any tag with a hyphen is treated as a custom element)
      isCustomElement: (tag) => tag.includes('-')
    }
  }
})
```

The `isCustomElement` setting is critical. Without it, Vue will log warnings for every Web Component tag such as `<mfe-counter-vanilla>` and `<pyscript-calculator>`.

---

## 14. Build & Deployment

### Production Build

```bash
npm run build
```

Output goes to `.output/`. The static widget files in `public/widgets/` are copied into `.output/public/widgets/` automatically.

### Static Site Generation

```bash
npm run generate
```

Generates a fully static site in `.output/public/`. Suitable for hosting on CDN/GitHub Pages. Note that widgets are fetched at runtime and still need to be accessible from wherever the static site is hosted.

### Serving Widgets from a Separate Origin

Widgets can be loaded from any URL — including a completely different server or CDN. Change the `url` field in the widget config:

```typescript
registerMany([
  {
    name: 'my-widget',
    url: 'https://cdn.example.com/widgets/my-widget.js',
    tagName: 'my-widget'
  }
])
```

Ensure the remote server sends appropriate **CORS headers** (`Access-Control-Allow-Origin: *`) so the browser allows loading the module.

---

## 15. Extending the System

### Adding a New Page with Widgets

1. Create `app/pages/my-page.vue`.
2. Import nothing — `MfeContainer` and `useMicroFrontend` are auto-imported by Nuxt.
3. Use `<MfeContainer name="my-widget" />` directly.

### Adding a Widget Registry Entry Without app.vue

Call `register()` or `registerMany()` from any component's `onMounted` hook. Because the registry is a module-level reactive object, entries added anywhere are visible everywhere.

```typescript
// In any component or composable
const { register } = useMicroFrontend()
onMounted(() => {
  register({ name: 'special-widget', url: '/widgets/special.js', tagName: 'special-widget' })
})
```

### Passing Reactive Props to a Widget

Bind a reactive object to the `props` prop of `MfeContainer`. When the object changes, `MfeContainer` will automatically update the mounted element's attributes and properties:

```vue
<template>
  <MfeContainer name="my-widget" :props="widgetProps" />
</template>

<script setup lang="ts">
const widgetProps = reactive({ count: 0, label: 'Hello' })

// Changing widgetProps.count will be reflected on the element automatically
setInterval(() => widgetProps.count++, 1000)
</script>
```

### Customizing the Event Bus

You can access the raw event bus from `$mfe` (injected by the Nuxt plugin):

```typescript
const { $mfe } = useNuxtApp()
$mfe.mfeEventBus.emit('custom-event', { foo: 'bar' })
```

Or use `window.mfeEventBus` from non-Vue contexts (e.g. widget scripts, plain JS).

---

## 16. Troubleshooting

### Widget is not displayed

- **Check registration:** Make sure `register()` or `registerMany()` was called with the correct `name` before `MfeContainer` tries to load it. Registration happens in `onMounted` in `app.vue`, so it runs after the first client render.
- **Check the URL:** Open DevTools → Network and look for a failed request to the widget JS file. Ensure the file exists in `public/widgets/`.
- **Check the tag name:** `tagName` in the registry must exactly match the string passed to `customElements.define()` inside the widget file.

### Vue warning: "Unknown custom element"

Add the custom element tag to the `isCustomElement` check in `nuxt.config.ts`, or simply ensure the tag name contains a hyphen (which is the rule already configured).

### PyScript widget loads slowly

PyScript downloads the Python WASM runtime on first load. This is expected (~10 MB). The browser caches it after the first visit. Consider adding a loading message in the widget or using a `<template #loading>` slot.

### Events not received by widget

- Confirm the widget listens on `window` for `mfe:<event-name>`, not just `<event-name>`.
- Shadow DOM does **not** block `window` events — they are still received inside Shadow DOM.
- Make sure `disconnectedCallback` removes the listener to avoid memory leaks.

### CORS error when loading a remote widget

The server hosting the widget must return `Access-Control-Allow-Origin: *` (or your host origin) on the JS file response. This is a server-side configuration, not something that can be fixed in the host app.

### Widget mounts multiple times

This can happen if `loadAndMount` is called more than once for the same container (e.g. due to a watcher firing twice). Guard with a flag or check that the container is empty before mounting:

```typescript
if (container.value && container.value.children.length === 0) {
  await loadAndMount('my-widget', container.value)
}
```

### TypeScript error: Property does not exist on HTMLElement

When setting DOM properties on a custom element, cast it:

```typescript
const el = element as HTMLElement & { myProp: string }
el.myProp = 'value'
```

---

*Generated for Nuxt MFE Host v1.0.0 — Nuxt 4 / Vue 3 / TypeScript 5.6*

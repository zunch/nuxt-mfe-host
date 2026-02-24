<template>
  <div class="layout">
    <header class="header">
      <div class="header-content">
        <h1>Nuxt MFE Host</h1>
        <p>Micro Frontend Demo with Web Components</p>
      </div>
      <nav class="nav">
        <NuxtLink to="/">Demo</NuxtLink>
        <NuxtLink to="/dynamic">Dynamic</NuxtLink>
      </nav>
    </header>
    <main class="main">
      <slot />
    </main>
    <footer class="footer">
      <p>Nuxt 4 + Web Components MFE Architecture</p>
    </footer>
  </div>
</template>

<style scoped>
.layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.header {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 1.5rem 2rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 1rem;
}

.header-content h1 {
  font-size: 1.5rem;
  font-weight: 600;
}

.header-content p {
  font-size: 0.875rem;
  opacity: 0.9;
}

.nav {
  display: flex;
  gap: 1rem;
}

.nav a {
  color: white;
  text-decoration: none;
  padding: 0.5rem 1rem;
  border-radius: 4px;
  transition: background 0.2s;
}

.nav a:hover {
  background: rgba(255, 255, 255, 0.2);
}

.nav a.router-link-active {
  background: rgba(255, 255, 255, 0.3);
}

.main {
  flex: 1;
  padding: 2rem;
  max-width: 1400px;
  margin: 0 auto;
  width: 100%;
}

.footer {
  background: #2c3e50;
  color: #95a5a6;
  text-align: center;
  padding: 1rem;
  font-size: 0.875rem;
}
</style>

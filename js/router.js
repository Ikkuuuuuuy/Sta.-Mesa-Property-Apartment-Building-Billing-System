// ============================================================
// router.js — Simple hash-based SPA router
// ============================================================

class Router {
  constructor() {
    this.routes = {};
    this.currentRoute = null;
    this.container = null;
    window.addEventListener('hashchange', () => this.handleRoute());
  }

  /**
   * Set the container element where pages are rendered.
   */
  setContainer(el) {
    this.container = el;
  }

  /**
   * Register a route.
   * @param {string} path — e.g. 'dashboard', 'rooms', 'billing'
   * @param {Function} handler — async function that returns HTML string or renders into container
   */
  on(path, handler) {
    this.routes[path] = handler;
  }

  /**
   * Navigate to a route.
   */
  navigate(path) {
    window.location.hash = `#/${path}`;
  }

  /**
   * Get the current route path.
   */
  getPath() {
    const hash = window.location.hash.slice(2) || 'dashboard';
    return hash.split('?')[0];
  }

  /**
   * Get query parameters from the hash.
   */
  getParams() {
    const hash = window.location.hash.slice(2) || '';
    const queryStr = hash.split('?')[1] || '';
    const params = {};
    if (queryStr) {
      queryStr.split('&').forEach(pair => {
        const [key, value] = pair.split('=');
        params[decodeURIComponent(key)] = decodeURIComponent(value || '');
      });
    }
    return params;
  }

  /**
   * Handle route change.
   */
  async handleRoute() {
    const path = this.getPath();
    const handler = this.routes[path];

    if (!handler) {
      this.navigate('dashboard');
      return;
    }

    // Update active nav link
    document.querySelectorAll('.nav-link').forEach(link => {
      link.classList.toggle('active', link.dataset.route === path);
    });

    // Animate page transition
    if (this.container) {
      this.container.classList.add('page-exit');
      await new Promise(r => setTimeout(r, 150));
      this.container.innerHTML = '';
      this.container.classList.remove('page-exit');
      this.container.classList.add('page-enter');
    }

    this.currentRoute = path;
    await handler(this.container, this.getParams());

    if (this.container) {
      await new Promise(r => setTimeout(r, 50));
      this.container.classList.remove('page-enter');
    }
  }

  /**
   * Start the router (trigger initial route).
   */
  start() {
    if (!window.location.hash) {
      window.location.hash = '#/dashboard';
    } else {
      this.handleRoute();
    }
  }
}

const router = new Router();
export { router };

// ==========================================
// PAWCARE - Client-Side Hash Router
// ==========================================

const routes = {};
let currentRoute = null;
let notFoundHandler = null;

export function registerRoute(path, handler) {
  routes[path] = handler;
}

export function registerNotFound(handler) {
  notFoundHandler = handler;
}

export function navigate(path) {
  const cleanPath = path.replace(/^#+/, '');
  const targetHash = '#' + (cleanPath.startsWith('/') ? cleanPath : '/' + cleanPath);
  if (window.location.hash === targetHash) {
    window.dispatchEvent(new Event('hashchange'));
  } else {
    window.location.hash = targetHash;
  }
}

export function getCurrentRoute() {
  let hash = window.location.hash.replace(/^#+/, '');
  if (!hash.startsWith('/')) {
    hash = '/' + hash;
  }
  return hash || '/';
}

function decodePart(value) {
  try {
    return decodeURIComponent(value || '');
  } catch {
    return value || '';
  }
}

function parseQuery(queryString, target) {
  if (!queryString) return;
  for (const pair of queryString.split('&')) {
    if (!pair) continue;
    const [rawKey, ...rest] = pair.split('=');
    const key = decodePart(rawKey);
    if (key) target[key] = decodePart(rest.join('='));
  }
}

export function startRouter(onRouteChange) {
  function handleRoute() {
    const path = getCurrentRoute();
    const basePath = path.split('?')[0].replace(/\/+$/, '') || '/';

    // Find matching route
    let handler = routes[basePath];
    let params = {};

    if (!handler) {
      // Try pattern matching (e.g., /product/:id)
      for (const [routePath, routeHandler] of Object.entries(routes)) {
        const routeParts = routePath.split('/');
        const pathParts = basePath.split('/');

        if (routeParts.length === pathParts.length) {
          let match = true;
          const tempParams = {};

          for (let i = 0; i < routeParts.length; i++) {
            if (routeParts[i].startsWith(':')) {
              tempParams[routeParts[i].slice(1)] = decodePart(pathParts[i]);
            } else if (routeParts[i] !== pathParts[i]) {
              match = false;
              break;
            }
          }

          if (match) {
            handler = routeHandler;
            params = tempParams;
            break;
          }
        }
      }
    }

    // Parse query params
    parseQuery(path.split('?')[1], params);

    if (handler) {
      currentRoute = basePath;
      if (onRouteChange) onRouteChange(basePath);
      handler(params);
    } else {
      currentRoute = basePath;
      if (onRouteChange) onRouteChange(basePath);
      if (notFoundHandler) {
        notFoundHandler(params);
      } else {
        navigate('/');
      }
    }
  }

  window.addEventListener('hashchange', handleRoute);
  handleRoute();
}

export function getQueryParams() {
  const path = getCurrentRoute();
  const params = {};
  parseQuery(path.split('?')[1], params);
  return params;
}

export function getActiveRoute() {
  return currentRoute;
}

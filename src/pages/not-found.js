// ==========================================
// PAWCARE - 404 Not Found page
// ==========================================

export function renderNotFound() {
  return `
    <section class="not-found-page">
      <div class="not-found-card">
        <div class="not-found-code" aria-hidden="true">404</div>
        <h1>Oops! This page wandered off</h1>
        <p>The page you are looking for doesn't exist or may have been moved. Let's get you back to the pack.</p>
        <div class="not-found-actions">
          <a class="btn btn-primary" href="#/"><i class="fas fa-home"></i> Back to Home</a>
          <a class="btn btn-outline" href="#/shop"><i class="fas fa-shopping-bag"></i> Visit Shop</a>
        </div>
      </div>
    </section>
  `;
}

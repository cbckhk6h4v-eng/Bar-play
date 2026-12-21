/* Runs first on index.html and manager.html (kept out of the pages so the
   Content-Security-Policy can block every inline script).
   - Opens the right app when the link has no #: bartender (#bar) or manager (#manager).
   - Applies the saved light/dark theme before the page draws.
   - Labels table cells for the stacked phone layout. */
if (!location.hash) history.replaceState(null, '', /manager(\.html)?$/i.test(location.pathname) ? '#manager' : '#bar');
try { const t = localStorage.getItem('bp-theme'); if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; } catch (e) {}
new MutationObserver(() => {
  for (const c of document.querySelectorAll('.stack td:not([data-l])')) {
    let i = 0, p = c;
    while ((p = p.previousElementSibling)) i += p.colSpan;
    c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || '';
  }
}).observe(document, {childList: true, subtree: true});

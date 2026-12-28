/* Runs first on index.html and manager.html (kept out of the pages so the
   Content-Security-Policy can block every inline script).
   - Opens the right app when the link has no #: bartender (#bar) or manager (#manager).
   - Marks the page as iPhone, Android or neither (data-os), for platform.css. ?os=ios or ?os=android previews one.
   - Applies the saved light/dark theme before the page draws.
   - Labels table cells for the stacked phone layout. */
{
  const q = /[?&]os=(ios|android|web)\b/.exec(location.search), ua = navigator.userAgent;
  document.documentElement.dataset.os = q ? q[1] : /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(ua) ? 'android' : 'web';
}
if (!location.hash) history.replaceState(null, '', /manager(\.html)?$/i.test(location.pathname) ? '#manager' : '#bar');
try { const t = localStorage.getItem('bp-theme'); if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; } catch (e) {}
new MutationObserver(() => {
  for (const c of document.querySelectorAll('.stack td:not([data-l])')) {
    let i = 0, p = c;
    while ((p = p.previousElementSibling)) i += p.colSpan;
    c.dataset.l = c.closest('table').rows[0].cells[i]?.textContent || '';
  }
}).observe(document, {childList: true, subtree: true});

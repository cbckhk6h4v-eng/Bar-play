/* Device-only stand-in for Claude's shared storage.
   On claude.ai the page gets window.claude and saves to the shared team database.
   Hosted anywhere else (GitHub Pages), this keeps the same calls working by saving
   to this browser's localStorage, so the venue menu, settings, prices and sign-offs
   stay on this phone between visits. Nothing is shared between phones. */
(() => {
  if (window.claude) return;
  const KEY = 'spec-localdb';
  let store = {};
  try { store = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} };
  const clone = v => (v == null ? v : JSON.parse(JSON.stringify(v)));
  const listeners = new Set();
  const parentOf = path => path.split('/').slice(0, -1).join('/');

  const docSnap = path => ({
    id: path.split('/').pop(),
    exists: Object.prototype.hasOwnProperty.call(store, path),
    data: () => clone(store[path]),
    metadata: {fromCache: true}
  });
  const colSnap = col => {
    const docs = Object.keys(store).filter(p => parentOf(p) === col).sort().map(docSnap);
    return {docs, size: docs.length, empty: !docs.length, metadata: {fromCache: true}};
  };
  const notify = path => {
    for (const l of listeners) {
      if (l.kind === 'doc' && l.path === path) l.fn(docSnap(path));
      if (l.kind === 'col' && l.path === parentOf(path)) l.fn(colSnap(l.path));
    }
  };
  const watch = (kind, path, fn, snap) => {
    const l = {kind, path, fn};
    listeners.add(l);
    setTimeout(() => { if (listeners.has(l)) fn(snap()); }, 0);
    return () => listeners.delete(l);
  };

  const db = {
    doc: path => ({
      get: async () => docSnap(path),
      set: async v => { store[path] = clone(v); save(); notify(path); },
      delete: async () => { delete store[path]; save(); notify(path); },
      onSnapshot: fn => watch('doc', path, fn, () => docSnap(path))
    }),
    collection: path => ({
      get: async () => colSnap(path),
      onSnapshot: fn => watch('col', path, fn, () => colSnap(path))
    })
  };

  window.claude = {
    local: true,
    use: async name => {
      if (name === 'db') return db;
      throw new Error(name + ' is not available outside Claude');
    }
  };
})();

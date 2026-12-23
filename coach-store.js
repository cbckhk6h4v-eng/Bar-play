/* Coach data store: the ONE place the coach features (daily drill, rush hour,
   pour log, shift sheet, video clips) read and write their data.

   Today it saves to this browser's localStorage, so everything stays on this phone.
   To share it between phones, swap the backend once, here or from another script:

     CoachStore.use({
       read(key, scope)          -> the value, or undefined (must be synchronous: keep a cache)
       write(key, value, scope)  -> save it (may be async; errors are logged, never thrown at the UI)
     });

   and, when another phone changes a value, call CoachStore.receive(key, value)
   so the open page redraws.

   Every key has a scope:
     'team' = one copy for the whole venue (shift sheet, video clips, house bar calls)
     'me'   = one copy per person (drill progress, pour log, rush hour bests)

   Video files picked from the phone are kept in this browser's IndexedDB through
   CoachStore.media. A shared backend would upload them and store a URL instead. */
(() => {
  const SCOPES = {shift: 'team', videos: 'team', calls: 'team', drill: 'me', pours: 'me', rush: 'me', starter: 'me', service: 'me', zero: 'me'};
  const PREFIX = 'spec-c-';
  const clone = v => (v == null ? v : JSON.parse(JSON.stringify(v)));

  const localBackend = {
    name: 'local',
    read(key) { try { const v = localStorage.getItem(PREFIX + key); return v ? JSON.parse(v) : undefined; } catch (e) { return undefined; } },
    write(key, value) { try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); } catch (e) {} }
  };

  let backend = localBackend;
  const listeners = new Set();
  const notify = (key, value) => { for (const fn of listeners) { try { fn(key, clone(value)); } catch (e) { console.error(e); } } };
  const scopeOf = key => SCOPES[key] || 'me';

  const store = {
    scopes: {...SCOPES},
    get backendName() { return backend.name || 'custom'; },
    get(key, fallback) { const v = backend.read(key, scopeOf(key)); return v === undefined ? clone(fallback) : clone(v); },
    set(key, value) {
      try { const r = backend.write(key, clone(value), scopeOf(key)); if (r && r.catch) r.catch(e => console.error('CoachStore write failed', key, e)); }
      catch (e) { console.error('CoachStore write failed', key, e); }
      notify(key, value);
    },
    update(key, fallback, fn) { const v = store.get(key, fallback); const out = fn(v) ?? v; store.set(key, out); return out; },
    receive(key, value) { notify(key, value); },
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    use(next) { backend = next || localBackend; notify('*', null); },
    localBackend
  };

  /* Video files picked from this phone. */
  const DB = 'spec-coach-media', OS = 'clips';
  let dbp = null;
  const open = () => dbp || (dbp = new Promise((res, rej) => {
    if (!window.indexedDB) return rej(new Error('No IndexedDB'));
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(OS);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
  const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction(OS, mode); const r = fn(t.objectStore(OS)); t.oncomplete = () => res(r?.result); t.onerror = () => rej(t.error); }); };
  store.media = {
    put: (id, blob) => tx('readwrite', s => s.put(blob, id)),
    get: id => tx('readonly', s => s.get(id)),
    delete: id => tx('readwrite', s => s.delete(id))
  };

  window.CoachStore = store;
})();

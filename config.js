/* Team sync settings for the GitHub Pages apps.
   Paste your Supabase project URL and publishable (anon) key between the quotes.
   Both are meant to be public: the rules in supabase/schema.sql decide who can
   read and write what. Leave them empty and the apps save on each phone only.
   The pages only let the app talk to https://<project>.supabase.co addresses
   (the Content-Security-Policy in index.html and manager.html). If you ever use a
   custom domain for Supabase, add it to connect-src there too.
   Never put the secret (service_role) key here. */
window.SPEC_SYNC = {
  url: 'https://tglkyjmvicmsvwvrmhsd.supabase.co',
  key: 'sb_publishable_4nXMHwEUhpVkILnhennkhw_oR0APEIi'
};

/* Team sync switched on from inside the app (Bar Play Manager › Settings › Team sync)
   is saved on that phone. Staff phones pick the same project up from the invite
   link (?sb=<project>&sk=<key>), but only when this phone has none set yet, and only
   for a *.supabase.co project. Details typed above always win. */
(() => {
  const C = window.SPEC_SYNC, KEY = 'bp-sync-config';
  const okUrl = u => /^https:\/\/[a-z0-9-]{6,40}\.supabase\.co$/.test(u || '');
  const okKey = k => /^[\w.-]{20,700}$/.test(k || '');
  let saved = null;
  try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
  const q = new URLSearchParams(location.search);
  if (q.has('sb') || q.has('sk')) {
    const url = `https://${q.get('sb')}.supabase.co`, key = q.get('sk');
    if (!C.url && okUrl(url) && okKey(key) && !(saved && saved.url !== url)) {
      saved = {url, key};
      try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {}
    }
    q.delete('sb'); q.delete('sk');
    history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
  }
  if (C.url && C.key) C.source = 'file';
  else if (saved && okUrl(saved.url) && okKey(saved.key)) { C.url = saved.url; C.key = saved.key; C.source = 'phone'; }
  // Added to invite links, so a staff phone switches on sync and joins in one tap.
  C.share = C.source === 'phone' ? `&sb=${encodeURIComponent(C.url.slice(8).split('.')[0])}&sk=${encodeURIComponent(C.key)}` : '';
})();

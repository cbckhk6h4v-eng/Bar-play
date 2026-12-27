/* Rolling Bar Play out: install, team sync and staff feedback.
   - Settings › Install: installs the app (Android/desktop button, iPhone steps),
     shows whether it works offline, and asks the phone to keep the offline copy.
   - Settings › Team sync: switch sync on from the manager app by pasting the
     Supabase URL and publishable key (checked first), with no code to edit.
     Staff phones pick the same settings up from the invite link (config.js).
   - Report (#report, both apps): staff send a problem, an idea or a wrong spec,
     with the screen they were on. Managers read them in Team › Feedback
     (#feedback) and tick them off. "Trial mode" puts a Feedback button on every
     screen of the bartender app, for a test shift.
   Data: feedback/<person> {items: [...]} (written by that person, read by managers;
   'own' in supabase/schema.sql) and feedbackstatus/main {done: {}, trial} (team). */
{
const X = window.SCX;
if (X) {
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const mode = () => document.documentElement.dataset.mode || 'bar';
const head = (t, p) => `<div class="hero"><div class="wrap"><h2>${t}</h2><p>${p}</p></div></div>`;
const toast = msg => { const t = $('#toast'); if (!t) return; t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, 3200); };
const when = t => new Date(t).toLocaleString('en-GB', {day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'});
const CFG = window.SPEC_SYNC || {};
const SYNC_KEY = 'bp-sync-config';
// The version is the saved copy the phone is really running (VERSION in sw.js), so it can't fall behind.
let version = '';
window.caches?.keys().then(ks => { const n = ks.map(k => +(/^spec-v(\d+)/.exec(k) || [])[1]).filter(Boolean); if (n.length) { version = ' Version ' + Math.max(...n) + '.'; redrawSettings(); } }).catch(() => {});

/* =================================================================
   Install
   ================================================================= */
let promptEvt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptEvt = e; redrawSettings(); });
addEventListener('appinstalled', () => { promptEvt = null; toast('Bar Play is on your Home Screen.'); redrawSettings(); });
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const ios = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const offlineReady = () => !!navigator.serviceWorker?.controller;
if (standalone() && navigator.storage?.persist) navigator.storage.persist().catch(() => {});
const installPanel = () => {
  const name = mode() === 'manager' ? 'Bar Play Manager' : 'Bar Play';
  let how;
  if (standalone()) how = `<p class="su-ok">Installed. ${esc(name)} opens from your Home Screen like any other app.</p>`;
  else if (promptEvt) how = `<p>Put ${esc(name)} on your Home Screen: it opens full screen, with its own icon, and works with no signal.</p><button class="btn" type="button" data-su="install">Install ${esc(name)}</button>`;
  else if (ios()) how = `<p>Put ${esc(name)} on your Home Screen: it opens full screen with its own icon and works with no signal.</p><ol class="su-steps"><li>Open this page in <b>Safari</b>.</li><li>Tap <b>Share</b> <span aria-hidden="true">⎙</span> at the bottom of the screen.</li><li>Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.</li></ol>`;
  else how = `<p>Use your browser's menu and choose <b>Install app</b> or <b>Add to Home screen</b>.</p>`;
  return `<div class="panel" id="su-install"><h3>Install the app</h3>${how}
   <p class="muted">${offlineReady() ? 'Offline copy saved on this phone: specs, photos and guides open behind the bar with no signal.' : 'The offline copy saves the first time the app loads with a signal. Open it once more to finish.'}${version}</p></div>`;
};

/* =================================================================
   Team sync: switch it on without editing code
   ================================================================= */
const okUrl = u => /^https:\/\/[a-z0-9-]{6,40}\.supabase\.co$/.test(u);
const okKey = k => /^[\w.-]{20,700}$/.test(k);
let check = null; // {busy, lines: [[ok, text]], saved}
const syncPanel = () => {
  const st = window.SpecSync?.status?.() || {mode: 'off'};
  const on = !!(CFG.url && CFG.key);
  const mgr = mode() === 'manager';
  const statusLine = on ? `<p class="su-ok">Team sync is ${st.mode === 'local' ? 'ready: this phone has not joined a team yet' : esc(st.label?.toLowerCase() || 'on')}${st.venue ? ` for <b>${esc(st.venue)}</b>` : ''}.</p><div class="actions"><button class="btn" type="button" data-su="team">${st.mode === 'local' ? (mgr ? 'Set up your bar or sign in' : 'Join with an invite code') : 'Team and invite codes'}</button></div>` : '';
  if (on && CFG.source === 'file') return `<div class="panel" id="su-sync"><h3>Team sync</h3>${statusLine}${mgr ? '<p class="muted">Switched on for every phone in config.js.</p>' : ''}</div>`;
  if (on) return `<div class="panel" id="su-sync"><h3>Team sync</h3>${statusLine}
    <p class="muted">Switched on from this phone. Staff phones switch on from the invite link you share from the team panel, so nobody types these details.</p>
    ${mgr ? `<details><summary>Make it permanent for every phone</summary><p>Paste these two lines into <b>config.js</b> on GitHub (pencil icon, then Commit changes). Then any phone that opens the app is ready to join, even without the link.</p><pre class="su-pre">url: '${esc(CFG.url)}',\nkey: '${esc(CFG.key)}'</pre><button class="btn alt" type="button" data-su="copycfg">Copy the two lines</button></details>` : ''}
    <details><summary>Switch it off on this phone</summary><p class="muted">Stops syncing here. Everything already on the team stays on the team.</p><button class="btn alt" type="button" data-su="disconnect">Switch off on this phone</button></details></div>`;
  const form = `<form class="su-form" data-suform><label>Project URL<input name="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://abcdefgh.supabase.co" required></label>
    <label>Publishable (anon) key<input name="key" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="sb_publishable_… or eyJ…" required></label>
    <button class="btn" type="submit" ${check?.busy ? 'disabled' : ''}>${check?.busy ? 'Checking…' : 'Check and switch on'}</button></form>
    ${check?.lines ? `<ul class="su-check">${check.lines.map(([ok, t]) => `<li class="${ok ? 'ok' : 'no'}">${ok ? '✓' : '✕'} ${t}</li>`).join('')}</ul>` : ''}`;
  if (!mgr) return `<div class="panel" id="su-sync"><h3>Team sync</h3><p>Not switched on yet, so your scores stay on this phone. Your manager will send you a link that switches it on and adds you to the team.</p><details><summary>I have the project details</summary>${form}</details></div>`;
  return `<div class="panel" id="su-sync"><h3>Team sync</h3>
   <p>Share the menu, prices, the shift sheet, staff scores and sign-offs between every phone. It takes about ten minutes and is free.</p>
   <ol class="su-steps">
    <li>Make a free project at <a href="https://supabase.com/dashboard" target="_blank" rel="noopener">supabase.com</a>. Any name and region (London is closest).</li>
    <li>Open <b>SQL Editor</b>, tap <b>New query</b>, paste the setup script and tap <b>Run</b>. <button class="btn alt su-mini" type="button" data-su="copysql">Copy the setup script</button></li>
    <li><b>Authentication › Sign In / Providers</b>: switch on <b>Allow anonymous sign-ins</b>, so staff join with a code and no email.</li>
    <li><b>Project Settings › API Keys</b>: copy the project URL and the <b>publishable</b> key into the boxes below. Never the secret key.</li>
   </ol>${form}</div>`;
};
const runCheck = async (url, key) => {
  url = url.trim().replace(/\/+$/, ''); key = key.trim();
  if (/^[a-z0-9-]{6,40}$/.test(url)) url = `https://${url}.supabase.co`;
  const lines = [];
  check = {busy: true}; redrawSettings();
  try {
    if (!okUrl(url)) { lines.push([false, 'That URL does not look like a Supabase project URL. It looks like <b>https://abcdefgh.supabase.co</b>.']); return; }
    if (!okKey(key)) { lines.push([false, 'That key does not look right. Copy the <b>publishable</b> key from Project Settings › API Keys.']); return; }
    if (/^sb_secret_/.test(key) || /service_role/.test(atobSafe(key.split('.')[1]))) { lines.push([false, 'That is the <b>secret</b> key. Never put it in the app: use the publishable (anon) key.']); return; }
    const h = {apikey: key, Authorization: 'Bearer ' + key};
    let r = await fetch(url + '/auth/v1/settings', {headers: h}).catch(() => null);
    if (!r) { lines.push([false, navigator.onLine ? 'Could not reach that project. Check the URL.' : 'No signal. Try again when you are online.']); return; }
    if (!r.ok) { lines.push([false, 'The project did not accept that key. Copy the publishable key again.']); return; }
    lines.push([true, 'Project and key work.']);
    const s = await r.json().catch(() => ({}));
    const anon = s?.external?.anonymous_users;
    lines.push([anon !== false, anon === false ? 'Anonymous sign-ins are off. Switch on <b>Allow anonymous sign-ins</b> (step 3) or staff cannot join.' : 'Anonymous sign-ins are on.']);
    r = await fetch(url + '/rest/v1/collection_rules?select=col&limit=1', {headers: h}).catch(() => null);
    const body = r ? await r.json().catch(() => ({})) : {};
    const missing = r && (r.status === 404 || /PGRST205|42P01/.test(body?.code || ''));
    lines.push([!missing, missing ? 'The setup script has not been run yet (step 2).' : 'The setup script has been run.']);
    if (missing) return;
    try { localStorage.setItem(SYNC_KEY, JSON.stringify({url, key})); } catch (e) { lines.push([false, 'This phone would not save the settings (private browsing?).']); return; }
    check = {busy: false, lines: [...lines, [true, 'Switched on. Reloading…']]}; redrawSettings();
    setTimeout(() => { location.hash = 'settings'; location.reload(); }, 900);
    return;
  } finally { if (check?.busy) { check = {busy: false, lines}; redrawSettings(); } }
};
function atobSafe(s) { try { return atob((s || '').replace(/-/g, '+').replace(/_/g, '/')); } catch (e) { return ''; } }

/* =================================================================
   Feedback from staff, for real-world testing
   ================================================================= */
let db = null, me = null, FB = {}, FS = {done: {}, trial: false}, lastView = 'drinks';
const myId = () => X.api?.me || window.SpecSync?.team?.()?.id || 'this-phone';
const myName = () => X.api?.P?.profile?.name || window.SpecSync?.team?.()?.name || '';
(async () => {
  try {
    db = await window.claude?.use?.('db');
    if (!db) return;
    db.collection('feedback').onSnapshot(s => { FB = {}; s.docs.forEach(d => { FB[d.id] = d.data(); }); redraw(); }, () => {});
    db.doc('feedbackstatus/main').onSnapshot(s => { FS = {done: {}, trial: false, ...(s.exists ? s.data() : {})}; trialBtn(); redraw(); }, () => {});
  } catch (e) { console.warn(e); }
})();
const KINDS = [['problem', 'Something went wrong'], ['spec', 'A spec is wrong'], ['idea', 'An idea'], ['good', 'Something I liked']];
let sent = 0;
const myItems = () => (FB[myId()]?.items || []).slice().reverse();
const reportView = () => {
  const mine = myItems();
  $('#v-report').innerHTML = head('Report a problem or idea', 'Anything that trips you up on shift, a spec that is wrong, or something you wish the app did. It goes straight to your manager.') + `<div class="wrap pad">
   <form class="panel su-form" data-fbform>
    <div class="su-kinds" role="radiogroup" aria-label="What is it?">${KINDS.map(([k, l], i) => `<label><input type="radio" name="kind" value="${k}" ${i ? '' : 'checked'}><span>${l}</span></label>`).join('')}</div>
    <label>What happened?<textarea name="text" rows="5" maxlength="2000" required placeholder="e.g. The Pornstar spec says 25ml passion fruit but we use 35ml. Or: Rush hour is too fast on level 2."></textarea></label>
    <label>Which screen? <input name="where" value="${esc(lastView)}" maxlength="80"></label>
    <button class="btn" type="submit">Send</button>
    ${sent ? '<p class="su-ok">Sent. Thank you, that helps.</p>' : ''}
    ${!window.SpecSync?.joined ? '<p class="muted">Not on a team yet, so this is saved on this phone. Your manager sees it once team sync is on.</p>' : ''}
   </form>
   ${mine.length ? `<div class="panel"><h3>What you have sent</h3><ul class="su-fb">${mine.slice(0, 20).map(x => `<li><span class="su-kind ${esc(x.kind)}">${esc((KINDS.find(k => k[0] === x.kind) || KINDS[0])[1])}</span> ${esc(x.text)}<small>${esc(when(x.at))}${FS.done[x.id] ? ' · <b>Sorted</b>' : ''}</small></li>`).join('')}</ul></div>` : ''}</div>`;
};
const feedbackView = () => {
  const all = Object.entries(FB).flatMap(([who, d]) => (d.items || []).map(x => ({...x, who}))).sort((a, b) => b.at - a.at);
  const open = all.filter(x => !FS.done[x.id]), done = all.filter(x => FS.done[x.id]);
  const row = x => `<li><span class="su-kind ${esc(x.kind)}">${esc((KINDS.find(k => k[0] === x.kind) || KINDS[0])[1])}</span> ${esc(x.text)}
    <small>${esc(x.by || 'A bartender')} · ${esc(when(x.at))}${x.where ? ` · on ${esc(x.where)}` : ''}${x.device ? ` · ${esc(x.device)}` : ''}</small>
    <button type="button" class="btn alt su-mini" data-fbdone="${esc(x.id)}">${FS.done[x.id] ? 'Reopen' : 'Sorted'}</button></li>`;
  $('#v-feedback').innerHTML = head('Staff feedback', 'Problems, wrong specs and ideas from your team. Tick each one off when it is sorted; the bartender sees it.') + `<div class="wrap pad">
   <div class="panel"><h3>Trial mode</h3><p>Testing the app with a few staff for a shift? Trial mode puts a <b>Feedback</b> button on every screen of the bartender app, so they can report a problem the moment it happens.</p>
    <label class="su-switch"><input type="checkbox" data-fbtrial ${FS.trial ? 'checked' : ''}> <span>Trial mode ${FS.trial ? 'on' : 'off'}</span></label>
    <p class="muted">Ask each person to find a drink, make three from Shift mode and report anything slow or confusing.</p></div>
   <div class="panel"><h3>Open (${open.length})</h3>${open.length ? `<ul class="su-fb">${open.map(row).join('')}</ul>` : '<p class="muted">Nothing open.</p>'}</div>
   ${done.length ? `<details class="panel"><summary>Sorted (${done.length})</summary><ul class="su-fb">${done.map(row).join('')}</ul></details>` : ''}
   ${!window.SpecSync?.joined ? '<p class="muted">Team sync is off, so this only shows reports sent from this phone. Switch it on in Settings.</p>' : ''}</div>`;
};
const device = () => { const u = navigator.userAgent; const m = /iPhone OS ([\d_]+)/.exec(u) || /Android ([\d.]+)/.exec(u); return (/iPhone/.test(u) ? 'iPhone iOS ' : /Android/.test(u) ? 'Android ' : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : 'Browser') + (m ? m[1].replace(/_/g, '.') : '') + (standalone() ? ', installed' : ''); };
const sendReport = async f => {
  const text = f.text.value.trim(); if (!text) return;
  const item = {id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), kind: f.kind.value, text: text.slice(0, 2000), where: f.where.value.trim().slice(0, 80), at: Date.now(), by: myName().slice(0, 60), device: device(), v: APP_VERSION};
  const id = myId(), items = [...(FB[id]?.items || []), item].slice(-50);
  FB[id] = {items};
  try { await db?.doc('feedback/' + id).set({items}); } catch (e) { console.warn(e); toast('Saved on this phone. It sends when you are back online.'); }
  sent++; reportView(); toast('Sent to your manager.');
};
const setStatus = fn => { const next = {done: {...FS.done}, trial: !!FS.trial}; fn(next); FS = next; db?.doc('feedbackstatus/main').set(next).catch(e => { console.warn(e); toast('Only managers can change this.'); }); redraw(); trialBtn(); };
// The floating Feedback button in trial mode (bartender app only).
const fab = document.createElement('a');
fab.className = 'su-fab'; fab.href = '#report'; fab.textContent = 'Feedback'; fab.hidden = true;
document.body.appendChild(fab);
function trialBtn() { fab.hidden = !(FS.trial && mode() === 'bar' && !['report', 'shiftmode'].includes(cur)); }

/* ---------- settings panels, views and routing ---------- */
window.BP_SETTINGS = [...(window.BP_SETTINGS || []), () => installPanel(), () => syncPanel(), () => `<div class="panel"><h3>Feedback</h3><p>Found a problem or a wrong spec, or have an idea?</p><a class="btn alt" href="#report">Report a problem or idea</a>${mode() === 'manager' ? ' <a class="btn alt" href="#feedback">Read team feedback</a>' : ''}</div>`];
function redrawSettings() { if (location.hash === '#settings' && $('#v-settings') && !$('#v-settings').contains(document.activeElement?.closest?.('form'))) X.route('settings'); }
for (const v of ['report', 'feedback']) if (!$('#v-' + v)) { const s = document.createElement('section'); s.id = 'v-' + v; s.hidden = true; document.querySelector('main').appendChild(s); }
let cur = null;
const VR = {report: reportView, feedback: () => (mode() === 'manager' ? feedbackView() : X.route('report'))};
function redraw() { if (cur && VR[cur] && !$('#v-' + cur).contains(document.activeElement?.closest?.('form'))) VR[cur](); }
const orig = {route: X.route, nav: X.nav};
X.views = [...(X.views || []), 'report', 'feedback'];
X.route = h => {
  if (h !== 'report' && h !== 'settings' && h !== 'feedback') lastView = h;
  if (h === 'feedback' && mode() !== 'manager') h = 'report';
  if (VR[h]) { cur = h; sent = 0; VR[h](); trialBtn(); return h; }
  cur = null; trialBtn();
  return orig.route(h);
};
X.nav = v => {
  orig.nav(v);
  const nav = $('header nav');
  if (mode() === 'manager' && !nav.querySelector('a[data-v="feedback"]')) { const a = document.createElement('a'); a.href = '#feedback'; a.dataset.v = 'feedback'; a.textContent = 'Feedback'; nav.appendChild(a); }
  const fb = nav.querySelector('a[data-v="feedback"]');
  if (fb) { const n = Object.values(FB).flatMap(d => d.items || []).filter(x => !FS.done[x.id]).length; fb.textContent = n ? `Feedback (${n})` : 'Feedback'; }
  if (v === 'report' || v === 'feedback') nav.querySelector(`a[data-v="${v}"]`)?.setAttribute('aria-current', 'page');
  trialBtn();
};

/* ---------- events ---------- */
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-su],[data-fbdone]'); if (!b) return;
  if (b.dataset.fbdone) { const id = b.dataset.fbdone; return setStatus(s => { if (s.done[id]) delete s.done[id]; else s.done[id] = Date.now(); }); }
  const k = b.dataset.su;
  if (k === 'install' && promptEvt) { promptEvt.prompt(); const r = await promptEvt.userChoice.catch(() => null); if (r?.outcome === 'accepted') promptEvt = null; redrawSettings(); }
  if (k === 'team') window.SpecSync?.open?.();
  if (k === 'copycfg') copy(`url: '${CFG.url}',\nkey: '${CFG.key}'`, b);
  if (k === 'copysql') { try { const r = await fetch('supabase/schema.sql', {cache: 'no-store'}); copy(await r.text(), b); } catch (err) { toast('Could not load the script. Open supabase/schema.sql in the repo instead.'); } }
  if (k === 'disconnect') { try { localStorage.removeItem(SYNC_KEY); } catch (err) {} location.reload(); }
});
const copy = async (t, b) => { try { await navigator.clipboard.writeText(t); b.dataset.label ||= b.textContent; b.textContent = 'Copied'; setTimeout(() => { b.textContent = b.dataset.label; }, 2000); } catch (e) { toast('Copy blocked. Select the text and copy it by hand.'); } };
document.addEventListener('submit', e => {
  if (e.target.matches('[data-suform]')) { e.preventDefault(); runCheck(e.target.url.value, e.target.key.value); }
  if (e.target.matches('[data-fbform]')) { e.preventDefault(); sendReport(e.target); }
});
document.addEventListener('change', e => { if (e.target.matches('[data-fbtrial]')) { const on = e.target.checked; setStatus(s => { s.trial = on; }); toast(on ? 'Trial mode on: staff see a Feedback button.' : 'Trial mode off.'); } });
window.SpecSync?.onStatus?.(() => { if (location.hash === '#settings') redrawSettings(); });
}
}

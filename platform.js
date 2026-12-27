/* Phone behaviour shared by both apps. Loaded before the features that use it. Styles live in platform.css.
   - BPAsk(question, {ok, bad}): asks yes or no in the phone's own style. Resolves true or false.
   - BPOver(close): call when something opens over the page. The phone's Back then closes it first
     (Chrome and Android web views). Returns a function to call once it is closed another way.
   - BPSheet(dialog): lets a bottom sheet be dragged down to close. */
{
window.BPAsk = (text, {ok = 'OK', no = 'Cancel', bad = false} = {}) => new Promise(done => {
  const d = document.createElement('dialog'), p = document.createElement('p'), row = document.createElement('div');
  d.className = 'ask'; d.setAttribute('role', 'alertdialog');
  p.id = 'ask-text'; p.textContent = text; d.setAttribute('aria-labelledby', p.id);
  const button = (label, cls, value) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = label; b.addEventListener('click', () => d.close(value)); return b; };
  row.append(button(no, 'no', ''), button(ok, bad ? 'bad' : 'yes', 'yes'));
  d.append(p, row);
  d.addEventListener('close', () => { d.remove(); done(d.returnValue === 'yes'); });
  document.body.appendChild(d);
  d.showModal();
});

window.BPOver = close => {
  if (!('CloseWatcher' in window)) return () => {};
  let w = null;
  try { w = new CloseWatcher(); } catch (e) { return () => {}; }
  w.onclose = () => { w = null; close(); };
  return () => { w?.destroy(); w = null; };
};

window.BPSheet = d => {
  let y = null, dy = 0;
  const still = () => matchMedia('(min-width:601px)').matches || d.classList.contains('lock');
  const reset = () => { y = null; dy = 0; d.style.transform = ''; };
  d.addEventListener('touchstart', e => { y = e.touches.length === 1 && d.scrollTop <= 0 && !still() && !e.target.closest('input') ? e.touches[0].clientY : null; dy = 0; }, {passive: true});
  d.addEventListener('touchmove', e => { if (y === null) return; dy = e.touches[0].clientY - y; if (dy < 0 || d.scrollTop > 0) return reset(); if (dy > 8) { e.preventDefault(); d.style.transform = `translateY(${dy}px)`; } }, {passive: false});
  d.addEventListener('touchend', () => { const shut = y !== null && dy > 110; reset(); if (shut) d.close(); });
  d.addEventListener('touchcancel', reset);
};
}

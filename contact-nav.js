/* V1.8: desktop hover/click and keyboard; mobile uses native details. */
(() => {
  'use strict';
  const drop = document.getElementById('contact-drop');
  const toggle = document.getElementById('contact-toggle');
  const menu = document.getElementById('contact-subnav');
  if (!drop || !toggle || !menu) return;
  const setOpen = open => {
    drop.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };
  let pinned = false;
  const close = () => { pinned = false; setOpen(false); };
  drop.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') setOpen(true); });
  const closeOnExit = () => { if (!pinned && !menu.contains(document.activeElement)) close(); };
  drop.addEventListener('mouseleave', closeOnExit);
  document.addEventListener('mousemove', e => {
    if (drop.classList.contains('open') && !drop.contains(e.target)) closeOnExit();
  }, {passive:true});
  toggle.addEventListener('click', () => {
    if (pinned) close(); else { pinned = true; setOpen(true); }
  });
  drop.addEventListener('focusout', e => { if (!drop.contains(e.relatedTarget)) close(); });
  document.addEventListener('pointerdown', e => { if (!drop.contains(e.target)) close(); });
  drop.addEventListener('keydown', e => {
    if (e.key === 'Escape' && drop.classList.contains('open')) { e.preventDefault(); close(); toggle.focus(); }
    else if (e.key === 'ArrowDown' && e.target === toggle) { e.preventDefault(); setOpen(true); menu.querySelector('a')?.focus(); }
  });
  window.matchMedia('(max-width:900px)').addEventListener('change', close);
})();

/* Modern Era Plus | Seasonal decoration. No audio, dependencies or external assets. */
(() => {
  'use strict';
  const month = new Intl.DateTimeFormat('en', { month:'numeric', timeZone:'Asia/Kuching' }).format(new Date());
  // December only; remove this condition to display manually outside the season.
  if (month !== '12' || document.getElementById('mep-christmas')) return;
  const header = document.querySelector('.site-header');
  const main = document.querySelector('main');
  if (!header || !main) return;
  const root = document.documentElement;
  const svgNS = 'http://www.w3.org/2000/svg';
  const art = {
    red: '<path d="M25 0v10" stroke="#e2cb92" stroke-width="1.2"/><rect x="21.5" y="9" width="7" height="5" rx="1" fill="#d8b86f"/><circle cx="25" cy="26" r="12" fill="#c9474d" stroke="#f0b3a0" stroke-width=".8"/><path d="M14 26q11 8 22 0M16 19q9 6 18 0" fill="none" stroke="#f9dfa0" stroke-width="1.4"/><ellipse cx="21" cy="20" rx="2" ry="3" fill="#ffe4cb" opacity=".65"/>',
    gold: '<path d="M25 0v12" stroke="#e2cb92" stroke-width="1.2"/><path d="M25 11l4 10 11 1-8 7 2 11-9-6-9 6 2-11-8-7 11-1z" fill="#e5c274" stroke="#ffe5a6" stroke-width="1" stroke-linejoin="round"/><path d="M25 16v14l-9 7 9-5 9 5-7-8 9-5-10 1z" fill="#b88b41" opacity=".65"/>',
    teal: '<path d="M25 0v11" stroke="#e2cb92" stroke-width="1.2"/><rect x="21.5" y="10" width="7" height="5" rx="1" fill="#e4c47d"/><ellipse cx="25" cy="26" rx="10" ry="12" fill="#58aaa1" stroke="#aee3d3" stroke-width=".9"/><path d="M25 17v18M16 26h18M19 20l12 12M19 32l12-12" stroke="#f9e9c2" stroke-width="1.2"/>',
    sprig: '<path d="M4 34Q25 20 46 8" stroke="#b7cc9d" stroke-width="1.8" fill="none"/><g stroke="#77ac8f" stroke-width="1.7" stroke-linecap="round"><path d="M12 29l-3-9m4 8 10 0m-4-4-2-11m3 10 11-1m-5-3-1-10m2 9 11-2m-4-3 0-9m1 9 9-2"/></g><g fill="#d96260"><circle cx="24" cy="31" r="3"/><circle cx="29" cy="28" r="3"/><circle cx="30" cy="34" r="2.5"/></g>'
  };
  function ornament(kind) {
    const svg = document.createElementNS(svgNS,'svg');
    svg.setAttribute('viewBox','0 0 50 47');
    svg.setAttribute('aria-hidden','true'); svg.setAttribute('focusable','false');
    svg.innerHTML = art[kind];
    return svg;
  }
  function flake(parent, i, count, small=false) {
    const s = document.createElement('span'); s.className='mep-xmas-flake'; s.setAttribute('aria-hidden','true');
    const rnd = n => ((Math.sin((i+1)*91.371+n*41.27)*43758.5453)%1+1)%1;
    s.style.setProperty('--x',`${8+rnd(1)*76}%`);
    s.style.setProperty('--s',`${(small?1.6:2.1)+rnd(2)*(small?1.9:2.7)}px`);
    s.style.setProperty('--o',`${.36+rnd(3)*.48}`);
    const duration = small ? 3+rnd(4)*4 : 11+rnd(4)*12;
    s.style.setProperty('--d',`${duration}s`);
    s.style.setProperty('--delay',`${-duration*(i+.4)/count}s`);
    s.style.setProperty('--drift',`${(rnd(5)-.5)*(small?9:6)}px`);
    s.style.setProperty('--still',`${8+rnd(6)*84}%`);
    parent.append(s);
  }
  const band=document.createElement('div'); band.id='mep-christmas';
  const left=document.createElement('div'); left.className='mep-xmas-decor'; left.setAttribute('aria-hidden','true');
  const right=document.createElement('div'); right.className='mep-xmas-decor mep-xmas-right'; right.setAttribute('aria-hidden','true');
  [ 'red','gold','sprig' ].forEach(kind=>left.append(ornament(kind)));
  [ 'sprig','teal','gold' ].forEach(kind=>right.append(ornament(kind)));
  for (let i=0;i<10;i++) { flake(left,i,10,true); flake(right,i+10,20,true); }
  const greeting=document.createElement('span'); greeting.className='mep-xmas-greeting'; greeting.textContent='Merry Christmas';
  const toggle=document.createElement('button'); toggle.type='button'; toggle.className='mep-xmas-toggle';
  let paused=false;
  try { paused=sessionStorage.getItem('mep-christmas-paused')==='1'; } catch (_) {}
  function updatePause() {
    root.classList.toggle('mep-xmas-paused',paused);
    toggle.textContent=paused?'\u25b6':'\u2161';
    toggle.setAttribute('aria-label',paused?'Resume snowfall':'Pause snowfall');
    toggle.title=paused?'Resume snowfall':'Pause snowfall';
  }
  toggle.addEventListener('click',()=>{ paused=!paused; updatePause(); try { sessionStorage.setItem('mep-christmas-paused',paused?'1':'0'); } catch (_) {} });
  updatePause();
  band.append(left,greeting,right,toggle);
  header.insertAdjacentElement('afterend',band);
  // The two edge lanes are clipped to the visible MAIN only, never over the
  // sticky header, footer, text column, photos or 3D controls.
  const lanes=['left','right'].map((side)=>{
    const el=document.createElement('div'); el.id='mep-xmas-'+side; el.className='mep-xmas-lane'; el.setAttribute('aria-hidden','true');
    for(let i=0;i<14;i++) flake(el,i+(side==='right'?14:0),28);
    document.body.append(el); return el;
  });
  let pending=false, widths=[0,0];
  function measure() {
    const viewport=document.documentElement.clientWidth;
    // Account for the existing site's CSS zoom (0.75) and responsive padding.
    const zoom=parseFloat(getComputedStyle(root).zoom)||1;
    let l=Infinity,r=Infinity;
    for (const el of main.querySelectorAll('.container')) {
      const b=el.getBoundingClientRect(); if (!b.width || !b.height) continue;
      const s=getComputedStyle(el);
      l=Math.min(l,b.left+(parseFloat(s.paddingLeft)||0)*zoom);
      r=Math.min(r,viewport-b.right+(parseFloat(s.paddingRight)||0)*zoom);
    }
    const mobile=matchMedia('(max-width:900px)').matches;
    const cap=mobile?9:54;
    widths=[l,r].map(v=>Number.isFinite(v)?Math.max(0,Math.min(cap, v/zoom-8)):0);
    position();
  }
  function position() {
    const zoom=parseFloat(getComputedStyle(root).zoom)||1;
    const b=main.getBoundingClientRect();
    const top=Math.max(0,header.getBoundingClientRect().bottom,b.top);
    const bottom=Math.min(window.innerHeight,b.bottom);
    const h=Math.max(0,bottom-top)/zoom;
    lanes.forEach((el,i)=>{
      el.style.setProperty('--mep-width',`${widths[i]}px`);
      el.style.setProperty('--mep-top',`${top/zoom}px`);
      el.style.setProperty('--mep-height',`${h}px`);
      // A stable full-viewport travel distance avoids animation jumping on scroll.
      el.style.setProperty('--mep-fall',`${window.innerHeight/zoom+10}px`);
    });
  }
  function onScroll() { if (!pending) { pending=true; requestAnimationFrame(()=>{pending=false;position();}); } }
  addEventListener('scroll',onScroll,{passive:true});
  addEventListener('resize',measure,{passive:true});
  if ('ResizeObserver' in window) { const ro=new ResizeObserver(measure); ro.observe(header); ro.observe(main); }
  addEventListener('load',measure,{once:true});
  document.addEventListener('visibilitychange',()=>root.classList.toggle('mep-xmas-hidden',document.hidden));
  measure();
})();

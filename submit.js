/* Modern Era / MEP-01 - isolated experience. GSAP + ScrollTrigger are local. */
(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const root = $('experience'), stage = $('stage'), host = $('canvas-host');
  const product = $('product'), status = $('render-status'), hint = $('hint');
  const story = JSON.parse($('story-data').textContent);
  const copy = $('story-copy'), title = $('story-title'), desc = $('story-desc');
  const chapters = Array.from(document.querySelectorAll('[data-progress]'));
  const gs = window.gsap, ST = window.ScrollTrigger;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (x,a,b) => Math.max(a, Math.min(b,x));
  const TAU = Math.PI * 2;
  // iPadOS may report a desktop Mac user agent. Only Apple touch devices use this path.
  const isIOS = /iPad|iPhone|iPod/i.test(navigator.userAgent) ||
    (/Mac/i.test(navigator.platform || '') && navigator.maxTouchPoints > 1);
  const mobileGestures=isIOS || /Android/i.test(navigator.userAgent);
  let gestureLocked=false, gestureAnchor=0, gestureUnlockTimer=0;
  if(isIOS) root.classList.add('ios-gestures');
  if(mobileGestures){
    root.classList.add('mobile-model');
    host.setAttribute('aria-label','Interactive Modern Era can. Drag up, down, left or right to rotate; pinch to zoom; tap to spin. Scroll outside the model.');
    hint.textContent='Drag in any direction · Pinch to zoom · Scroll outside';
  }
  const state = {yaw:0, tilt:0.12, roll:-0.12, zoom:1, focus:0, progress:0};
  const manual = {yaw:0, pitch:0, zoom:1, spin:0, rock:0};
  let phase = -1, timeline, trigger, spinTween, zoomTween, copyTween;
  let three = null, lastScroll = 0, lastFrame = 0, active = true;
  const fallback = $('preview'), ctx = fallback.getContext('2d');
  const label = new Image(); label.src = 'assets/models/modern-label-preview.jpg?v=1.5';
  const preview = {w:1,h:1,dpr:1};
  // V1.1: opt-in mobile shake detection; no click or desktop spray shortcut.
  const shakeUI=$('shake-hint'), shakeButton=$('shake-enable'), shakeStatus=$('shake-status');
  const mobileMotion=(navigator.maxTouchPoints>0 && matchMedia('(pointer: coarse)').matches) || /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  const shakeFX={rock:0,zoom:1,up:0};
  let shakeOn=false, lastShake=-Infinity, lastPeak=-Infinity, peaks=0, previousVector=null, lastSample=-Infinity, sensorTimer=0, sensorSeen=false;
  let shakeTween=null, burstAt=0, burstPending=false, burstParticles=[], burstBackend=null, lastPhysics=0;
  const PARTICLE_COUNT=112;
  function stopSpray(){
    if(shakeTween){shakeTween.kill();shakeTween=null;}
    shakeFX.rock=0;shakeFX.zoom=1;shakeFX.up=0;burstAt=0;burstPending=false;burstParticles=[];burstBackend=null;lastPhysics=0;
    if(three&&three.water)three.water.points.visible=false;
  }
  function startSpray(){
    if(!shakeOn||document.hidden||!active||burstAt)return;
    const now=performance.now(); if(now-lastShake<3200)return;
    lastShake=now;burstAt=now;burstPending=true;burstParticles=[];burstBackend=null;lastPhysics=0;
    shakeStatus.textContent='Shake detected / splash!';
    if(gs&&!motion.matches){
      shakeTween=gs.timeline().to(shakeFX,{zoom:.74,up:.28,duration:.26,ease:'power2.out'},0)
        .to(shakeFX,{rock:.10,duration:.075,yoyo:true,repeat:5,ease:'sine.inOut'},0)
        .to(shakeFX,{rock:0,duration:.14,ease:'power2.out'},.46)
        .to(shakeFX,{zoom:1,up:0,duration:.60,ease:'power2.inOut'},2.05);
    }
  }
  function motionEvent(e){
    if(!shakeOn||document.hidden||!active||gestureLocked)return;
    const valid=v=>v&&[v.x,v.y,v.z].every(n=>typeof n==='number'&&Number.isFinite(n));
    let v=e.acceleration, magnitude;
    const now=performance.now();
    if(valid(v)) magnitude=Math.hypot(v.x,v.y,v.z);
    else if(valid(e.accelerationIncludingGravity)){
      v=e.accelerationIncludingGravity;
      // A change in the gravity-inclusive vector rejects most static tilts.
      magnitude=previousVector&&now-lastSample<350 ? Math.hypot(v.x-previousVector.x,v.y-previousVector.y,v.z-previousVector.z) : 0;
      previousVector={x:v.x,y:v.y,z:v.z};
    }else return;
    if(!sensorSeen){sensorSeen=true;clearTimeout(sensorTimer);shakeStatus.textContent='Shake your phone to spray';}
    lastSample=now;
    if(now-lastShake<3200)return;
    if(now-lastPeak>650)peaks=0;
    if(magnitude>=13 && now-lastPeak>=95){
      lastPeak=now;peaks++;
      if(peaks>=2){peaks=0;startSpray();}
    }
  }
  function setShake(on){
    shakeOn=on;shakeButton.setAttribute('aria-pressed',String(on));shakeButton.textContent=on?'Shake on':'Enable shake';
    previousVector=null;lastSample=-Infinity;lastPeak=-Infinity;peaks=0;sensorSeen=false;clearTimeout(sensorTimer);
    window.removeEventListener('devicemotion',motionEvent);
    if(on){
      window.addEventListener('devicemotion',motionEvent,{passive:true});
      shakeStatus.textContent='Shake your phone to spray';
      sensorTimer=setTimeout(()=>{if(shakeOn&&!sensorSeen)shakeStatus.textContent='Waiting for motion sensor / check browser settings';},5000);
    }else{stopSpray();shakeStatus.textContent='Shake mode off';}
  }
  async function enableShake(){
    if(shakeOn){setShake(false);return;}
    if(!window.isSecureContext){shakeStatus.textContent='Shake requires HTTPS';return;}
    const API=window.DeviceMotionEvent;
    if(!API){shakeStatus.textContent='Motion sensor unavailable';return;}
    shakeButton.disabled=true;
    try{
      if(typeof API.requestPermission==='function'){
        const permission=await API.requestPermission();
        if(permission!=='granted'){shakeStatus.textContent='Motion permission not granted';return;}
      }
      setShake(true);
    }catch(_){shakeStatus.textContent='Motion unavailable / check browser settings';}
    finally{shakeButton.disabled=false;}
  }
  if(mobileMotion){
    shakeUI.hidden=false;
    if(!window.isSecureContext){shakeButton.hidden=true;shakeStatus.textContent='Shake requires HTTPS';}
    else if(!window.DeviceMotionEvent){shakeButton.hidden=true;shakeStatus.textContent='Motion sensor unavailable';}
    else if(typeof window.DeviceMotionEvent.requestPermission==='function')shakeStatus.textContent='Tap once to allow motion';
    else setShake(true);
    shakeButton.addEventListener('click',enableShake);
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden){stopSpray();peaks=0;previousVector=null;lastPeak=-Infinity;lastSample=-Infinity;if(shakeOn)shakeStatus.textContent='Shake your phone to spray';}});
  function prepareWater(THREE,scene){
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(PARTICLE_COUNT*3),3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('color',new THREE.BufferAttribute(new Float32Array(PARTICLE_COUNT*3),3).setUsage(THREE.DynamicDrawUsage));
    const sprite=document.createElement('canvas');sprite.width=sprite.height=64;
    const c=sprite.getContext('2d'),g=c.createRadialGradient(23,20,1,32,32,30);
    g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(218,250,255,.95)');g.addColorStop(.62,'rgba(105,214,255,.55)');g.addColorStop(.86,'rgba(85,177,230,.7)');g.addColorStop(1,'rgba(130,220,255,0)');
    c.fillStyle=g;c.fillRect(0,0,64,64);const texture=new THREE.CanvasTexture(sprite);texture.colorSpace=THREE.SRGBColorSpace;
    const material=new THREE.PointsMaterial({size:.088,map:texture,transparent:true,depthWrite:false,vertexColors:true,sizeAttenuation:true,alphaTest:.025,opacity:.95});
    const points=new THREE.Points(geometry,material);points.frustumCulled=false;points.visible=false;scene.add(points);
    return {points,geometry,THREE};
  }
  function seedParticles(t,live){
    burstPending=false;burstBackend=live?'3d':'2d';lastPhysics=t;
    const count=motion.matches?48:PARTICLE_COUNT;
    const angle=state.roll+manual.rock+shakeFX.rock;
    // World-space nozzle follows the actual normalized can and its current orientation.
    const origin=live?three.rotor.localToWorld(new three.water.THREE.Vector3(0,1.56,0)):{x:Math.sin(angle)*1.56,y:Math.cos(angle)*1.56,z:0};
    for(let i=0;i<count;i++){
      const a=Math.random()*TAU,r=Math.random()*.065,v=.38+Math.random()*1.10;
      burstParticles.push({x:origin.x+Math.cos(a)*r,y:origin.y,z:origin.z+Math.sin(a)*r,vx:Math.cos(a)*v,vy:1.65+Math.random()*1.4,vz:Math.sin(a)*v,life:.9+Math.random()*.72,age:0,delay:Math.random()*.19,size:.035+Math.random()*.045});
    }
  }
  function updateWater(t,live){
    if(!burstAt)return;
    const elapsed=(t-burstAt)/1000;
    if(!gs&&!motion.matches){shakeFX.zoom=1-.26*Math.min(1,elapsed/.26)*Math.max(0,Math.min(1,(2.65-elapsed)/.6));shakeFX.up=(1-shakeFX.zoom)*1.08;shakeFX.rock=elapsed<.5?Math.sin(elapsed*55)*.10*(1-elapsed/.5):0;}
    if(burstPending&&elapsed>=.28)seedParticles(t,live);
    if(burstBackend && burstBackend!==(live?'3d':'2d')){stopSpray();shakeStatus.textContent='Shake your phone to spray';return;}
    const dt=lastPhysics?Math.min(.05,Math.max(0,(t-lastPhysics)/1000)):0;lastPhysics=t;
    if(!burstPending){
      burstParticles.forEach(p=>{p.age+=dt;if(p.age<p.delay||p.age-p.delay>p.life)return;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=5.7*dt;p.vx*=Math.exp(-.4*dt);p.vz*=Math.exp(-.4*dt);});
      if(live){const {geometry,points}=three.water;const pos=geometry.attributes.position,col=geometry.attributes.color;let n=0;
        burstParticles.forEach(p=>{const age=p.age-p.delay;if(age<0||age>p.life)return;const f=Math.min(1,(p.life-age)/.28);pos.setXYZ(n,p.x,p.y,p.z);col.setXYZ(n,.56*f,.86*f,f);n++;});
        geometry.setDrawRange(0,n);pos.needsUpdate=true;col.needsUpdate=true;points.visible=n>0;
      }
    }
    if(elapsed>2.75){stopSpray();if(shakeOn)shakeStatus.textContent='Shake your phone to spray';}
  }
  function drawPreviewWater(cx,cy,height){
    if(burstBackend!=='2d')return;const scale=height/3.2;
    burstParticles.forEach(p=>{const age=p.age-p.delay;if(age<0||age>p.life)return;const x=cx+p.x*scale,y=cy-p.y*scale,r=Math.max(1,p.size*scale);const a=Math.min(1,(p.life-age)/.28);
      ctx.save();ctx.globalAlpha=a;ctx.strokeStyle='rgba(132,222,255,.58)';ctx.lineWidth=r*.65;ctx.beginPath();ctx.moveTo(x-p.vx*scale*.022,y+p.vy*scale*.022);ctx.lineTo(x,y);ctx.stroke();const g=ctx.createRadialGradient(x-r*.3,y-r*.4,0,x,y,r);g.addColorStop(0,'#ffffff');g.addColorStop(.42,'#c1f1ff');g.addColorStop(1,'rgba(68,177,235,.16)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();ctx.restore();});
  }

  function resize(){
    const w = Math.max(1,host.clientWidth), h = Math.max(1,host.clientHeight);
    const dpr = Math.min(devicePixelRatio || 1, 2);
    preview.w = w; preview.h = h; preview.dpr = dpr;
    fallback.width = Math.round(w*dpr); fallback.height = Math.round(h*dpr);
    if(three){
      three.renderer.setPixelRatio(Math.min(devicePixelRatio || 1,1.75));
      three.renderer.setSize(w,h,false);
      three.camera.aspect = w/h;
      three.camera.updateProjectionMatrix();
    }
  }
  new ResizeObserver(resize).observe(host); resize();
  function phaseAt(p){return p < .18 ? 0 : p < .43 ? 1 : p < .81 ? 2 : 3;}
  function showPhase(next, immediate=false){
    if(next === phase) return;
    phase = next;
    const d = story[next];
    $('chapter').textContent=d.chapter;
    $('view-label').textContent=d.view;
    title.innerHTML=d.title; desc.textContent=d.desc;
    chapters.forEach((b,i)=>{if(i===next)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current');});
    if(gs && !motion.matches && !immediate){
      if(copyTween) copyTween.kill();
      gs.killTweensOf([title,desc]);
      copyTween=gs.timeline().fromTo(title,{opacity:0,y:11,clipPath:'inset(0 100% 0 0)'},{opacity:1,y:0,clipPath:'inset(0 0% 0 0)',duration:.65,ease:'power3.out',clearProps:'clipPath,transform'}).fromTo(desc,{opacity:0,y:7},{opacity:1,y:0,duration:.5,ease:'power2.out',clearProps:'transform'},'-=.38');
    } else { title.style.opacity='1'; desc.style.opacity='1'; }
  }
  function updateStory(p){
    p=clamp(p,0,1);
    $('progress-fill').style.transform=`scaleX(${p})`;
    $('percent').textContent=String(Math.round(p*100)).padStart(2,'0')+'%';
    showPhase(phaseAt(p));
  }
  function clearManual(){
    if(spinTween) spinTween.kill(); if(zoomTween) zoomTween.kill();
    manual.yaw=0;manual.pitch=0;manual.zoom=1;manual.spin=0;manual.rock=0;
  }
  function scrollToProgress(p){
    clearManual();
    const max=Math.max(0,root.offsetHeight-stage.offsetHeight);
    window.scrollTo({top:root.offsetTop+max*p,behavior:motion.matches?'auto':'smooth'});
  }
  function initTimeline(){
    if(gs && ST){
      gs.registerPlugin(ST);
      if(mobileGestures) ST.config({ignoreMobileResize:true});
      timeline=gs.timeline({paused:true,defaults:{ease:'none'},onUpdate:()=>updateStory(state.progress)});
      timeline.to(state,{yaw:0.85,tilt:0.20,roll:-0.24,zoom:1.07,progress:.18,duration:.18})
        .to(state,{yaw:Math.PI,tilt:0,roll:0,zoom:1.15,focus:.10,progress:.43,duration:.25})
        .to(state,{yaw:Math.PI,tilt:0,roll:0,zoom:1.65,focus:.16,progress:.60,duration:.17,ease:'power2.inOut'})
        .to(state,{progress:.78,duration:.18})
        .to(state,{yaw:TAU,tilt:.12,roll:-.12,zoom:1,focus:0,progress:1,duration:.22,ease:'power1.inOut'});
      trigger=ST.create({trigger:root,start:'top top',end:()=>'+='+Math.max(1,root.offsetHeight-stage.offsetHeight),animation:timeline,scrub:(mobileGestures||motion.matches)?true:.38,invalidateOnRefresh:true,onUpdate(self){
        if(gestureLocked)return;
        if(Math.abs(self.progress-lastScroll)>.0015){clearManual();lastScroll=self.progress;}
      }});
    } else {
      // If the local animation files are missing, the same chapter navigation remains usable.
      const frames=[[0,0,.12,-.12,1,0],[.18,.85,.2,-.24,1.07,0],[.43,Math.PI,0,0,1.15,.1],[.60,Math.PI,0,0,1.65,.16],[.78,Math.PI,0,0,1.65,.16],[1,TAU,.12,-.12,1,0]];
      const onScroll=()=>{if(gestureLocked)return;const p=clamp((scrollY-root.offsetTop)/Math.max(1,root.offsetHeight-stage.offsetHeight),0,1);if(Math.abs(p-lastScroll)>.0015){clearManual();lastScroll=p;}let i=1;while(i<frames.length-1&&p>frames[i][0])i++;const a=frames[i-1],b=frames[i],t=(p-a[0])/(b[0]-a[0]);['yaw','tilt','roll','zoom','focus'].forEach((k,j)=>state[k]=a[j+1]+(b[j+1]-a[j+1])*t);state.progress=p;updateStory(p);};
      window.addEventListener('scroll',onScroll,{passive:true});window.addEventListener('resize',onScroll);onScroll();
    }
  }
  showPhase(0,true);initTimeline();
  if(gs && !motion.matches) gs.fromTo([$('story'),product],{opacity:0},{opacity:1,duration:.95,stagger:.12,ease:'power2.out',clearProps:'opacity'});
  function spin(){
    if(spinTween) spinTween.kill();
    manual.yaw+=manual.spin;manual.spin=0;manual.rock=0;
    if(motion.matches){manual.yaw+=Math.PI;return;}
    if(gs){
      spinTween=gs.timeline({onComplete:()=>{manual.yaw+=manual.spin;manual.yaw=((manual.yaw%TAU)+TAU)%TAU;manual.spin=0;manual.rock=0;}})
        .to(manual,{spin:TAU,duration:1.55,ease:'power3.inOut'},0)
        .to(manual,{rock:.26,duration:.31,ease:'sine.out'},0)
        .to(manual,{rock:-.20,duration:.40,ease:'sine.inOut'},.31)
        .to(manual,{rock:.10,duration:.29,ease:'sine.inOut'},.71)
        .to(manual,{rock:0,duration:.36,ease:'power2.out'},1);
    } else manual.yaw+=Math.PI;
  }
  function zoomBy(f){
    if(zoomTween)zoomTween.kill();const z=clamp(manual.zoom*f,.65,2.2);
    if(gs&&!motion.matches)zoomTween=gs.to(manual,{zoom:z,duration:.28,ease:'power2.out'});else manual.zoom=z;
  }
  $('spin').addEventListener('click',spin);
  $('zoom-in').addEventListener('click',()=>zoomBy(1.22));
  $('zoom-out').addEventListener('click',()=>zoomBy(1/1.22));
  $('reset').addEventListener('click',()=>{stopSpray();if(shakeOn)shakeStatus.textContent='Shake your phone to spray';scrollToProgress(0);});
  chapters.forEach(b=>b.addEventListener('click',()=>scrollToProgress(Number(b.dataset.progress))));
  host.addEventListener('keydown',e=>{
    if(['ArrowLeft','ArrowRight','+','-','Enter',' '].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')manual.yaw-=.22;else if(e.key==='ArrowRight')manual.yaw+=.22;else if(e.key==='+')zoomBy(1.2);else if(e.key==='-')zoomBy(1/1.2);else spin();}
  });
  // Horizontal touch drag does not steal the normal vertical page scroll.
  const pointers=new Map();let moved=false, pinch=0, pinchZoom=1, down=null;
  const distance=()=>{const p=[...pointers.values()];return p.length<2?0:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);};
  host.addEventListener('pointerdown',e=>{
    if(mobileGestures&&e.pointerType==='touch')return;
    if(e.pointerType==='mouse'&&e.button!==0)return;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size===1){down={x:e.clientX,y:e.clientY};moved=false;pinch=0;}
    if(pointers.size===2){moved=true;pinch=distance();pinchZoom=manual.zoom;}
    try{host.setPointerCapture(e.pointerId);}catch(_){}
  });
  host.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId))return;
    const old=pointers.get(e.pointerId),dx=e.clientX-old.x,dy=e.clientY-old.y;
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(pointers.size>=2&&pinch>0){if(zoomTween)zoomTween.kill();manual.zoom=clamp(pinchZoom*distance()/pinch,.65,2.2);moved=true;return;}
    if(!down)return;
    if(Math.hypot(e.clientX-down.x,e.clientY-down.y)>7)moved=true;
    if(moved){if(e.pointerType==='mouse'||Math.abs(e.clientX-down.x)>Math.abs(e.clientY-down.y)*.75){manual.yaw+=dx*.012;if(e.pointerType==='mouse')manual.pitch=clamp(manual.pitch+dy*.007,-.55,.55);}}
  });
  function release(e){if(!pointers.has(e.pointerId))return;pointers.delete(e.pointerId);if(pointers.size===0){if(e.type==='pointerup'&&!moved)spin();down=null;pinch=0;}else moved=true;}
  host.addEventListener('pointerup',release);host.addEventListener('pointercancel',release);host.addEventListener('lostpointercapture',release);
  // V1.3: touch gestures are confined to the model on iOS and Android.
  // Preserve the V1.2 iOS anchor and remaining-finger guard; use them for drag too.
  // The mouse path and normal page scrolling outside the model are unchanged.
  if(mobileGestures){
    let mode='idle', startX=0,startY=0,lastX=0,lastY=0,baseDistance=0,baseZoom=1;
    let pair=[];
    const cancel=e=>{if(e.cancelable)e.preventDefault();};
    const getPair=e=>pair.map(id=>Array.from(e.touches).find(t=>t.identifier===id));
    const separation=(a,b)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
    function restoreAnchor(){
      if(gestureLocked&&Math.abs(window.scrollY-gestureAnchor)>.5)window.scrollTo({top:gestureAnchor,behavior:'instant'});
    }
    function unlock(){
      clearTimeout(gestureUnlockTimer);gestureUnlockTimer=0;
      if(!gestureLocked)return;
      restoreAnchor();
      if(trigger){trigger.enable(false,false);lastScroll=trigger.progress;trigger.update();lastScroll=trigger.progress;}
      else lastScroll=clamp((scrollY-root.offsetTop)/Math.max(1,root.offsetHeight-stage.offsetHeight),0,1);
      gestureLocked=false;
    }
    function lockView(){
      clearTimeout(gestureUnlockTimer);gestureUnlockTimer=0;
      if(gestureLocked)return;
      gestureAnchor=window.scrollY;gestureLocked=true;
      // Stop any in-flight smooth scroll at the displayed chapter.
      window.scrollTo({top:gestureAnchor,behavior:'instant'});
      if(trigger)trigger.disable(false,false);
      if(zoomTween)zoomTween.kill();
      if(spinTween)spinTween.kill();manual.yaw+=manual.spin;manual.spin=0;manual.rock=0;
      peaks=0;previousVector=null;lastPeak=-Infinity;lastSample=-Infinity;
    }
    function lockPinch(e){
      lockView();
      const a=e.touches[0],b=e.touches[1];pair=[a.identifier,b.identifier];
      baseDistance=Math.max(1,separation(a,b));baseZoom=manual.zoom;mode='pinch';
    }
    host.addEventListener('touchstart',e=>{
      cancel(e);
      if(e.touches.length>=2){lockPinch(e);return;}
      if(gestureLocked&&gestureUnlockTimer)unlock();
      if(gestureLocked)return;
      const t=e.touches[0];if(!t)return;
      lockView();startX=lastX=t.clientX;startY=lastY=t.clientY;mode='pending';
    },{passive:false});
    host.addEventListener('touchmove',e=>{
      cancel(e);
      if(e.touches.length>=2){
        if(mode!=='pinch')lockPinch(e);
        let [a,b]=getPair(e);if(!a||!b){lockPinch(e);[a,b]=getPair(e);}
        if(a&&b){const d=separation(a,b);manual.zoom=clamp(baseZoom*d/baseDistance,.65,2.2);}
        restoreAnchor();return;
      }
      // After pinch, never interpret a remaining finger as drag or tap.
      if(mode==='pinch'||mode==='blocked')return;
      const t=e.touches[0];if(!t||mode==='idle')return;
      const dx=t.clientX-lastX,dy=t.clientY-lastY;
      if(mode==='pending'&&Math.hypot(t.clientX-startX,t.clientY-startY)>7)mode='drag';
      if(mode==='drag'){
        manual.yaw+=dx*.012;
        manual.pitch=clamp(manual.pitch+dy*.007,-.55,.55);
      }
      lastX=t.clientX;lastY=t.clientY;restoreAnchor();
    },{passive:false});
    function endTouch(e){
      cancel(e);
      if(e.touches.length){mode='blocked';pair=[];return;}
      const tap=mode==='pending'&&e.type==='touchend';
      mode='idle';pair=[];restoreAnchor();clearTimeout(gestureUnlockTimer);
      if(gestureLocked)gestureUnlockTimer=setTimeout(unlock,120);
      if(tap)spin();
    }
    host.addEventListener('touchend',endTouch,{passive:false});
    host.addEventListener('touchcancel',endTouch,{passive:false});
    ['gesturestart','gesturechange','gestureend'].forEach(type=>host.addEventListener(type,cancel,{passive:false}));
    window.addEventListener('scroll',restoreAnchor,{passive:true});
    document.addEventListener('pointerdown',e=>{if(gestureUnlockTimer&&!host.contains(e.target))unlock();},{capture:true,passive:true});
    const abort=()=>{mode='idle';pair=[];unlock();};
    window.addEventListener('orientationchange',abort);
    window.addEventListener('pagehide',abort);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)abort();});
  }
  // Ctrl/trackpad pinch is an optional direct zoom; normal wheel remains the scroll story.
  host.addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();zoomBy(Math.exp(-e.deltaY*.007));}},{passive:false});
  function previewDraw(t){
    if(!ctx)return;
    const {w,h,dpr}=preview;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    const yaw=state.yaw+manual.yaw+manual.spin, angle=state.roll+manual.rock+shakeFX.rock;
    const mix=clamp((1-shakeFX.zoom)/.26,0,1);
    const z=clamp(state.zoom*manual.zoom*(1-mix)+.74*mix,.65,3.1);
    const height=Math.min(h*.80,w*.93*1.59)*z, width=height/1.59;
    const cx=w*.5, cy=h*.48+state.focus*height*.31+shakeFX.up*height*.32;
    const left=-width/2, top=-height/2, cap=height*.045;
    ctx.save();ctx.translate(cx,cy);ctx.rotate(angle);if(mobileGestures)ctx.scale(1,Math.cos(manual.pitch));
    ctx.shadowBlur=24;ctx.shadowColor='rgba(0,10,30,.4)';ctx.fillStyle='#133650';ctx.beginPath();ctx.roundRect(left,top,width,height,Math.max(1,width*.085));ctx.fill();ctx.shadowBlur=0;
    ctx.save();ctx.beginPath();ctx.roundRect(left,top+cap*.7,width,height-cap*1.4,width*.07);ctx.clip();
    if(label.complete&&label.naturalWidth){
      const iw=label.naturalWidth,ih=label.naturalHeight;
      const strips=Math.min(400,Math.max(100,Math.ceil(width*dpr/2)));
      for(let i=0;i<strips;i++){
        const x=(i+.5)/strips*2-1;
        // The original label front is U=.25, back is U=.75. Sample the cylinder's actual UVs.
        const u=((.25-yaw/TAU+Math.asin(x)/TAU)%1+1)%1;
        const sw=Math.max(1,iw/strips*.65);
        ctx.drawImage(label,Math.min(iw-sw,u*iw),0,sw,ih,left+i*width/strips,top,width/strips+1,height);
      }
    }else{ctx.fillStyle='#237eb6';ctx.fillRect(left,top,width,height);ctx.fillStyle='#fff';ctx.font='bold '+width*.14+'px Arial';ctx.textAlign='center';ctx.fillText('Modern Era',0,0);}
    const shade=ctx.createLinearGradient(left,0,-left,0);shade.addColorStop(0,'rgba(0,10,26,.45)');shade.addColorStop(.26,'rgba(210,242,255,.10)');shade.addColorStop(.52,'rgba(255,255,255,.03)');shade.addColorStop(.84,'rgba(0,14,33,.12)');shade.addColorStop(1,'rgba(0,8,25,.52)');ctx.fillStyle=shade;ctx.fillRect(left,top,width,height);ctx.restore();
    const silver=ctx.createLinearGradient(left,0,-left,0);silver.addColorStop(0,'#4e6982');silver.addColorStop(.32,'#d5e7f3');silver.addColorStop(.66,'#91afc5');silver.addColorStop(1,'#40566e');ctx.fillStyle=silver;
    ctx.beginPath();ctx.ellipse(0,top+cap*.55,width*.44,cap*.70,0,0,TAU);ctx.fill();ctx.fillRect(-width*.44,top+cap*.3,width*.88,cap*.42);
    ctx.strokeStyle='#526f86';ctx.lineWidth=Math.max(1,width*.009);ctx.beginPath();ctx.ellipse(0,top+cap*.45,width*.30,cap*.43,0,0,TAU);ctx.stroke();ctx.beginPath();ctx.ellipse(0,top+cap*.4,width*.115,cap*.24,0,0,TAU);ctx.stroke();
    ctx.fillStyle=silver;ctx.beginPath();ctx.ellipse(0,top+height-cap*.35,width*.435,cap*.48,0,0,TAU);ctx.fill();ctx.restore();
    drawPreviewWater(cx,cy,height);
  }
  async function setupThree(){
    let renderer, environment, pmrem;
    try{
      const [THREE,{GLTFLoader}]=await Promise.all([import('three'),import('three/addons/loaders/GLTFLoader.js')]);
      renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
      renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
      renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
      const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,1,.05,100);
      const model=await new GLTFLoader().loadAsync('assets/models/modern.glb?v=1.5');
      const object=model.scene;
      object.updateMatrixWorld(true);
      const box=new THREE.Box3().setFromObject(object),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
      if(!Number.isFinite(size.y)||size.y<=0)throw new Error('Invalid model bounds');
      const scale=3.2/size.y;object.scale.multiplyScalar(scale);object.position.sub(center.multiplyScalar(scale));
      const rotor=new THREE.Group();rotor.add(object);scene.add(rotor);
      scene.add(new THREE.HemisphereLight(0xe4f5ff,0x354e75,2.0));
      const light=(color,intensity,x,y,z)=>{const l=new THREE.DirectionalLight(color,intensity);l.position.set(x,y,z);scene.add(l);};
      light(0xe9faff,2.4,4,5,5);light(0x95caff,1.8,-5,2,3);light(0xa9ecff,3,2,4,-6);
      // Generated reflection studio: no external HDR or other asset required.
      const studio=new THREE.Scene();studio.background=new THREE.Color(0x51647c);
      const panel=(x,y,z,sx,sy,sz,color)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),new THREE.MeshBasicMaterial({color}));o.position.set(x,y,z);studio.add(o);};
      panel(-5,2,2,.15,8,3,0xf1f9ff);panel(5,1,3,.15,7,2,0xc3e7ff);panel(0,6,0,7,.15,5,0xffffff);panel(0,1,-6,5,7,.15,0x87b9ff);
      pmrem=new THREE.PMREMGenerator(renderer);environment=pmrem.fromScene(studio,.04);scene.environment=environment.texture;pmrem.dispose();studio.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
      object.traverse(o=>{if(o.isMesh){const mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(m=>{if(m.map){m.map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());m.map.needsUpdate=true;}m.envMapIntensity=1;});}});
      const water=prepareWater(THREE,scene);
      three={renderer,scene,camera,rotor,environment,water};
      renderer.domElement.setAttribute('aria-hidden','true');host.appendChild(renderer.domElement);
      renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();three=null;renderer.domElement.remove();fallback.hidden=false;status.textContent='2D PREVIEW / GPU LOST';});
      fallback.hidden=true;status.textContent='LIVE 3D / READY';resize();
    }catch(e){console.warn('Modern Era: 3D unavailable, showing label preview.',e);if(renderer){renderer.domElement.remove();renderer.dispose();}three=null;fallback.hidden=false;status.textContent='2D PREVIEW / 3D UNAVAILABLE';hint.textContent=mobileGestures?'Drag / pinch · Scroll outside · Preview mode':'Scroll to explore the label · Drag or tap · 3D requires WebGL and network access';}
  }
  // Keep the preview visible during loading, even on slow connections.
  status.textContent='LOADING LIVE 3D';setupThree();
  function frame(t){
    requestAnimationFrame(frame);
    if(document.hidden||!active)return;
    if(t-lastFrame<1000/60-1)return;lastFrame=t;
    if(three){
      const {renderer,scene,camera,rotor}=three;
      const breathe=motion.matches?0:Math.sin(t*.0017)*.025*(1-Math.min(1,(state.zoom-1)));
      rotor.rotation.set(state.tilt+manual.pitch,state.yaw+manual.yaw+manual.spin,state.roll+manual.rock+shakeFX.rock,'YXZ');
      rotor.position.y=breathe;
      const aspect=camera.aspect||1, half=Math.PI*camera.fov/360;
      // Fit the full object on narrow mobile screens; close-up deliberately fills the canvas.
      const full=Math.max(1.74/Math.tan(half),1.12/Math.tan(half)/aspect)+.72;
      const mix=clamp((1-shakeFX.zoom)/.26,0,1);
      const factor=clamp(state.zoom*manual.zoom*(1-mix)+.74*mix,.65,3.0);
      const distance=1.05+(full-1.05)/factor;
      const focus=state.focus*(1-mix)+shakeFX.up;
      camera.position.set(0,focus+.11/Math.max(1,factor),Math.max(1.45,distance));camera.lookAt(0,focus,0);
      rotor.updateMatrixWorld(true);updateWater(t,true);renderer.render(scene,camera);
    }else {updateWater(t,false);previewDraw(t);}
    product.style.setProperty('--closeup',String(state.zoom));
  }
  new IntersectionObserver(entries=>{active=entries[0].isIntersecting;if(!active){stopSpray();if(shakeOn)shakeStatus.textContent='Shake your phone to spray';}}).observe(stage);
  requestAnimationFrame(frame);
  window.addEventListener('load',()=>{resize();if(ST&&!gestureLocked)ST.refresh();});
  window.addEventListener('orientationchange',()=>setTimeout(()=>{resize();if(ST)ST.refresh();},180));
})();

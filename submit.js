/* MODELERA / MEP-01 - isolated experience. GSAP + ScrollTrigger are local. */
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
  const state = {yaw:0, tilt:0.12, roll:-0.12, zoom:1, focus:0, progress:0};
  const manual = {yaw:0, pitch:0, zoom:1, spin:0, rock:0};
  let phase = -1, timeline, trigger, spinTween, zoomTween, copyTween;
  let three = null, lastScroll = 0, lastFrame = 0, active = true;
  const fallback = $('preview'), ctx = fallback.getContext('2d');
  const label = new Image(); label.src = 'assets/models/modern-label-preview.jpg';
  const preview = {w:1,h:1,dpr:1};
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
      timeline=gs.timeline({paused:true,defaults:{ease:'none'},onUpdate:()=>updateStory(state.progress)});
      timeline.to(state,{yaw:0.85,tilt:0.20,roll:-0.24,zoom:1.07,progress:.18,duration:.18})
        .to(state,{yaw:Math.PI,tilt:0,roll:0,zoom:1.15,focus:.10,progress:.43,duration:.25})
        .to(state,{yaw:Math.PI,tilt:0,roll:0,zoom:1.65,focus:.16,progress:.60,duration:.17,ease:'power2.inOut'})
        .to(state,{progress:.78,duration:.18})
        .to(state,{yaw:TAU,tilt:.12,roll:-.12,zoom:1,focus:0,progress:1,duration:.22,ease:'power1.inOut'});
      trigger=ST.create({trigger:root,start:'top top',end:()=>'+='+Math.max(1,root.offsetHeight-stage.offsetHeight),animation:timeline,scrub:motion.matches?true:.38,invalidateOnRefresh:true,onUpdate(self){
        if(Math.abs(self.progress-lastScroll)>.0015){clearManual();lastScroll=self.progress;}
      }});
    } else {
      // If the local animation files are missing, the same chapter navigation remains usable.
      const frames=[[0,0,.12,-.12,1,0],[.18,.85,.2,-.24,1.07,0],[.43,Math.PI,0,0,1.15,.1],[.60,Math.PI,0,0,1.65,.16],[.78,Math.PI,0,0,1.65,.16],[1,TAU,.12,-.12,1,0]];
      const onScroll=()=>{const p=clamp((scrollY-root.offsetTop)/Math.max(1,root.offsetHeight-stage.offsetHeight),0,1);if(Math.abs(p-lastScroll)>.0015){clearManual();lastScroll=p;}let i=1;while(i<frames.length-1&&p>frames[i][0])i++;const a=frames[i-1],b=frames[i],t=(p-a[0])/(b[0]-a[0]);['yaw','tilt','roll','zoom','focus'].forEach((k,j)=>state[k]=a[j+1]+(b[j+1]-a[j+1])*t);state.progress=p;updateStory(p);};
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
  $('reset').addEventListener('click',()=>scrollToProgress(0));
  chapters.forEach(b=>b.addEventListener('click',()=>scrollToProgress(Number(b.dataset.progress))));
  host.addEventListener('keydown',e=>{
    if(['ArrowLeft','ArrowRight','+','-','Enter',' '].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')manual.yaw-=.22;else if(e.key==='ArrowRight')manual.yaw+=.22;else if(e.key==='+')zoomBy(1.2);else if(e.key==='-')zoomBy(1/1.2);else spin();}
  });
  // Horizontal touch drag does not steal the normal vertical page scroll.
  const pointers=new Map();let moved=false, pinch=0, pinchZoom=1, down=null;
  const distance=()=>{const p=[...pointers.values()];return p.length<2?0:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);};
  host.addEventListener('pointerdown',e=>{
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
  // Ctrl/trackpad pinch is an optional direct zoom; normal wheel remains the scroll story.
  host.addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();zoomBy(Math.exp(-e.deltaY*.007));}},{passive:false});
  function previewDraw(t){
    if(!ctx)return;
    const {w,h,dpr}=preview;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
    const yaw=state.yaw+manual.yaw+manual.spin, angle=state.roll+manual.rock;
    const z=clamp(state.zoom*manual.zoom,.65,3.1);
    const height=Math.min(h*.80,w*.93*1.59)*z, width=height/1.59;
    const cx=w*.5, cy=h*.48+state.focus*height*.31;
    const left=-width/2, top=-height/2, cap=height*.045;
    ctx.save();ctx.translate(cx,cy);ctx.rotate(angle);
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
    }else{ctx.fillStyle='#237eb6';ctx.fillRect(left,top,width,height);ctx.fillStyle='#fff';ctx.font='bold '+width*.14+'px Arial';ctx.textAlign='center';ctx.fillText('MODELERA',0,0);}
    const shade=ctx.createLinearGradient(left,0,-left,0);shade.addColorStop(0,'rgba(0,10,26,.45)');shade.addColorStop(.26,'rgba(210,242,255,.10)');shade.addColorStop(.52,'rgba(255,255,255,.03)');shade.addColorStop(.84,'rgba(0,14,33,.12)');shade.addColorStop(1,'rgba(0,8,25,.52)');ctx.fillStyle=shade;ctx.fillRect(left,top,width,height);ctx.restore();
    const silver=ctx.createLinearGradient(left,0,-left,0);silver.addColorStop(0,'#4e6982');silver.addColorStop(.32,'#d5e7f3');silver.addColorStop(.66,'#91afc5');silver.addColorStop(1,'#40566e');ctx.fillStyle=silver;
    ctx.beginPath();ctx.ellipse(0,top+cap*.55,width*.44,cap*.70,0,0,TAU);ctx.fill();ctx.fillRect(-width*.44,top+cap*.3,width*.88,cap*.42);
    ctx.strokeStyle='#526f86';ctx.lineWidth=Math.max(1,width*.009);ctx.beginPath();ctx.ellipse(0,top+cap*.45,width*.30,cap*.43,0,0,TAU);ctx.stroke();ctx.beginPath();ctx.ellipse(0,top+cap*.4,width*.115,cap*.24,0,0,TAU);ctx.stroke();
    ctx.fillStyle=silver;ctx.beginPath();ctx.ellipse(0,top+height-cap*.35,width*.435,cap*.48,0,0,TAU);ctx.fill();ctx.restore();
  }
  async function setupThree(){
    let renderer, environment, pmrem;
    try{
      const [THREE,{GLTFLoader}]=await Promise.all([import('three'),import('three/addons/loaders/GLTFLoader.js')]);
      renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
      renderer.setClearColor(0x000000,0);renderer.outputColorSpace=THREE.SRGBColorSpace;
      renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
      const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(36,1,.05,100);
      const model=await new GLTFLoader().loadAsync('assets/models/modern.glb');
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
      three={renderer,scene,camera,rotor,environment};
      renderer.domElement.setAttribute('aria-hidden','true');host.appendChild(renderer.domElement);
      renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();three=null;renderer.domElement.remove();fallback.hidden=false;status.textContent='2D PREVIEW / GPU LOST';});
      fallback.hidden=true;status.textContent='LIVE 3D / READY';resize();
    }catch(e){console.warn('MODELERA: 3D unavailable, showing label preview.',e);if(renderer){renderer.domElement.remove();renderer.dispose();}three=null;fallback.hidden=false;status.textContent='2D PREVIEW / 3D UNAVAILABLE';hint.textContent='Scroll to explore the label · Drag or tap · 3D requires WebGL and network access';}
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
      rotor.rotation.set(state.tilt+manual.pitch,state.yaw+manual.yaw+manual.spin,state.roll+manual.rock,'YXZ');
      rotor.position.y=breathe;
      const aspect=camera.aspect||1, half=Math.PI*camera.fov/360;
      // Fit the full object on narrow mobile screens; close-up deliberately fills the canvas.
      const full=Math.max(1.74/Math.tan(half),1.12/Math.tan(half)/aspect)+.72;
      const factor=clamp(state.zoom*manual.zoom,.65,3.0);
      const distance=1.05+(full-1.05)/factor;
      const focus=state.focus;
      camera.position.set(0,focus+.11/Math.max(1,factor),Math.max(1.45,distance));camera.lookAt(0,focus,0);
      renderer.render(scene,camera);
    }else previewDraw(t);
    product.style.setProperty('--closeup',String(state.zoom));
  }
  new IntersectionObserver(entries=>{active=entries[0].isIntersecting;}).observe(stage);
  requestAnimationFrame(frame);
  window.addEventListener('load',()=>{resize();if(ST)ST.refresh();});
  window.addEventListener('orientationchange',()=>setTimeout(()=>{resize();if(ST)ST.refresh();},180));
})();

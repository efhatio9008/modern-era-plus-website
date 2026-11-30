// Isolated Contact viewer, matching the existing Home viewer's Three.js modes.
const host = document.getElementById('contact-tanker');
if (host) {
    const stage = document.getElementById('tanker-stage');
    const overlay = document.getElementById('tanker-overlay');
    const status = document.getElementById('tanker-status');
    const note = document.getElementById('tanker-load-note');
    const start = document.getElementById('tanker-start');
    const bar = document.getElementById('tanker-bar');
    const rotate = document.getElementById('tanker-rotate');
    const reset = document.getElementById('tanker-reset');
    let THREE, OrbitControls, GLTFLoader, scene, camera, renderer, controls, rotor, grid;
    let modelRadius = 0, loading = false, loaded = false, visible = false, mode = 'holo';
    let autospin = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    let holo, edgeMat, meshes = [], lines = [], lastTime = 0, lastAspect = 0;
    const updateRotate = () => {
        rotate.textContent = '⟳ Auto Rotate: ' + (autospin ? 'ON' : 'OFF');
        rotate.setAttribute('aria-pressed', String(autospin));
    };
    updateRotate();
    function updateMode() {
        host.querySelectorAll('[data-view-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.viewMode === mode)));
        for (const {mesh, original} of meshes) {
            mesh.visible = mode !== 'wire';
            mesh.material = mode === 'original' ? original : holo;
        }
        for (const line of lines) line.visible = mode !== 'original';
        if (edgeMat) edgeMat.opacity = mode === 'holo' ? .72 : .97;
        if (grid) grid.visible = mode !== 'original';
    }
    host.querySelectorAll('[data-view-mode]').forEach(b => b.addEventListener('click', () => { mode = b.dataset.viewMode; updateMode(); }));
    rotate.addEventListener('click', () => { autospin = !autospin; updateRotate(); });
    function fit(resetAngle = false) {
        if (!modelRadius || !camera) return;
        const halfV = THREE.MathUtils.degToRad(camera.fov / 2);
        const halfH = Math.atan(Math.tan(halfV) * camera.aspect);
        const distance = modelRadius / Math.sin(Math.min(halfV, halfH)) * 1.10;
        const direction = resetAngle ? new THREE.Vector3(.67, .47, .95) : camera.position.clone().sub(controls.target);
        controls.target.set(0, 0, 0);
        camera.position.copy(direction.normalize().multiplyScalar(distance));
        controls.minDistance = modelRadius * 1.08;
        controls.maxDistance = Math.max(distance * 2.5, 20);
        controls.update();
    }
    reset.addEventListener('click', () => {
        if (!loaded) return;
        rotor.rotation.set(0, 0, 0);
        // Clear residual damping from the previous drag before resetting.
        controls.enableDamping = false;
        controls.update();
        fit(true);
        controls.enableDamping = true;
    });
    function resize() {
        if (!renderer) return;
        const w = Math.max(1, stage.clientWidth), h = Math.max(1, stage.clientHeight);
        const aspect = w / h;
        renderer.setPixelRatio(Math.min(devicePixelRatio || 1, matchMedia('(max-width:900px)').matches ? 1.25 : 1.5));
        renderer.setSize(w, h, false);
        camera.aspect = aspect;
        camera.updateProjectionMatrix();
        if (loaded && Math.abs(lastAspect - aspect) > .005) fit();
        lastAspect = aspect;
    }
    function setup() {
        scene = new THREE.Scene();
        camera = new THREE.PerspectiveCamera(43, 1, .025, 200);
        camera.position.set(7, 4.8, 8.5);
        renderer = new THREE.WebGLRenderer({alpha:true, antialias:true, powerPreference:'high-performance'});
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.setClearColor(0x091b2a, 0);
        const canvas = renderer.domElement;
        canvas.setAttribute('aria-label', 'Drag to rotate the oil tanker. Ctrl and scroll, or pinch, to zoom.');
        // Only Ctrl+wheel zooms; normal wheel scrolls the page.
        canvas.addEventListener('wheel', e => { if (!e.ctrlKey) e.stopImmediatePropagation(); }, {capture:true, passive:true});
        stage.prepend(canvas);
        controls = new OrbitControls(camera, canvas);
        controls.enableDamping = true;
        controls.dampingFactor = .068;
        controls.enablePan = false;
        controls.maxPolarAngle = Math.PI * .91;
        controls.minPolarAngle = .14;
        scene.add(new THREE.HemisphereLight(0xc1edff, 0x263e52, 1.9));
        const sun = new THREE.DirectionalLight(0xffffff, 2.2);
        sun.position.set(8, 9, 7); scene.add(sun);
        const fill = new THREE.DirectionalLight(0x52d2dd, 1.1);
        fill.position.set(-7, 5, -9); scene.add(fill);
        const glow = new THREE.PointLight(0x44e5d8, 28, 25);
        glow.position.set(0, 3, 0); scene.add(glow);
        rotor = new THREE.Group(); scene.add(rotor);
        grid = new THREE.Group(); scene.add(grid);
        holo = new THREE.MeshBasicMaterial({color:0x39fff0, transparent:true, opacity:.145, side:THREE.DoubleSide, depthWrite:false, blending:THREE.AdditiveBlending});
        edgeMat = new THREE.LineBasicMaterial({color:0x6cfff3, transparent:true, opacity:.85, depthWrite:false, blending:THREE.AdditiveBlending});
        window.addEventListener('resize', resize, {passive:true});
        if ('ResizeObserver' in window) new ResizeObserver(resize).observe(stage);
        resize();
        function animate(now) {
            requestAnimationFrame(animate);
            const dt = Math.min((now - (lastTime || now)) / 1000, .045); lastTime = now;
            if (document.hidden || !visible || !loaded) return;
            if (autospin) rotor.rotation.y += dt * .14;
            controls.update(); renderer.render(scene, camera);
        }
        requestAnimationFrame(animate);
    }
    function sampledEdges(geometry) {
        const p = geometry.getAttribute('position'), idx = geometry.getIndex();
        const count = Math.floor((idx ? idx.count : p.count) / 3);
        const stride = Math.max(1, Math.ceil(count / 31000));
        const data = new Float32Array(Math.ceil(count / stride) * 18);
        let n = 0;
        const add = i => { const v = idx ? idx.getX(i) : i; data[n++] = p.getX(v); data[n++] = p.getY(v); data[n++] = p.getZ(v); };
        for (let i = 0; i < count; i += stride) { const a = i * 3; add(a); add(a+1); add(a+1); add(a+2); add(a+2); add(a); }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(data, 3));
        return geo;
    }
    function install(gltf) {
        const model = gltf.scene;
        const bounds = new THREE.Box3().setFromObject(model), size = bounds.getSize(new THREE.Vector3()), center = bounds.getCenter(new THREE.Vector3());
        if (!Number.isFinite(size.length()) || Math.max(size.x, size.y, size.z) < .0001) throw Error('Invalid model bounds.');
        const scale = 5.65 / Math.max(size.x, size.y, size.z);
        const centered = new THREE.Group(); centered.scale.setScalar(scale);
        model.position.sub(center); centered.add(model); rotor.add(centered);
        modelRadius = size.length() * scale / 2;
        // Build lines as siblings so wireframe can hide the solid mesh without hiding edges.
        model.traverse(mesh => { if (mesh.isMesh) meshes.push({mesh, original:mesh.material}); });
        if (!meshes.length) throw Error('No renderable mesh.');
        for (const {mesh} of meshes) {
            const line = new THREE.LineSegments(sampledEdges(mesh.geometry), edgeMat);
            mesh.updateMatrix(); line.matrix.copy(mesh.matrix); line.matrixAutoUpdate = false;
            mesh.parent.add(line); lines.push(line);
        }
        const floorY = -size.y * scale / 2 - .03;
        const floor = new THREE.GridHelper(14, 28, 0x3a9a9e, 0x1b5062);
        floor.position.y = floorY; floor.material.transparent = true; floor.material.opacity = .3; grid.add(floor);
        for (const r of [3.1, 4.5]) {
            const points = Array.from({length:125}, (_, i) => new THREE.Vector3(Math.cos(i/124*Math.PI*2)*r, floorY+.02, Math.sin(i/124*Math.PI*2)*r));
            grid.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({color:0x4dd8d9, transparent:true, opacity:r===3.1?.47:.17})));
        }
        loaded = true; loading = false;
        resize(); fit(true); updateMode();
        overlay.hidden = true; bar.style.width = '100%'; status.textContent = '3D MODEL READY';
    }
    function fail(error) {
        console.error('Oil tanker viewer:', error);
        loading = false; loaded = false;
        overlay.hidden = false; status.textContent = 'LOAD UNAVAILABLE'; bar.style.width = '0';
        overlay.querySelector('h3').textContent = 'Unable to load 3D model';
        note.textContent = 'Check your connection and WebGL support, then retry.';
        start.disabled = false; start.textContent = 'Retry 3D loading ↻';
    }
    async function load() {
        if (loading || loaded) return;
        loading = true; start.disabled = true; start.textContent = 'Loading model...';
        overlay.querySelector('h3').textContent = 'Preparing the 3D oil tanker';
        status.textContent = 'LOADING MODEL'; note.textContent = 'Downloading the 2K web model (~16.2 MiB).';
        try {
            if (!renderer) {
                [THREE, {OrbitControls}, {GLTFLoader}] = await Promise.all([import('three'), import('three/addons/controls/OrbitControls.js'), import('three/addons/loaders/GLTFLoader.js')]);
                setup();
            }
            new GLTFLoader().load('assets/models/oil-tanker.glb', gltf => { try { install(gltf); } catch(e) { fail(e); } }, e => {
                if (e.lengthComputable && e.total) {
                    const pc = Math.min(99, Math.round(e.loaded / e.total * 100));
                    bar.style.width = pc + '%'; note.textContent = `Loading ${pc}% · ${(e.loaded/1048576).toFixed(1)} MiB`;
                } else note.textContent = `Downloading ${(e.loaded/1048576).toFixed(1)} MiB`;
            }, fail);
        } catch (e) { fail(e); }
    }
    start.addEventListener('click', load);
    const autoLoad = !matchMedia('(max-width:900px)').matches && !navigator.connection?.saveData;
    if ('IntersectionObserver' in window) {
        let autoStarted = false;
        new IntersectionObserver(entries => {
            visible = entries[0].isIntersecting;
            if (visible && autoLoad && !autoStarted) { autoStarted = true; load(); }
        }, {threshold:0.05}).observe(host);
    } else { visible = true; if (autoLoad) load(); }
}

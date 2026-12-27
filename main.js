(() => {
  const button = document.getElementById('bloom');
  const hint = document.getElementById('hint');
  const panel = document.getElementById('panel');
  const input = document.getElementById('name');
  const fail = () => { panel.hidden = true; hint.hidden = false; hint.textContent = 'The 3D view could not start. Reload the page or try another browser.'; };
  if (!window.THREE || !THREE.OrbitControls) return fail();

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); }
catch (e) { fail(); hint.textContent = '3D graphics error: ' + e.message; return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  document.getElementById('scene').appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.target.set(0, -0.6, 0);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 4;
  controls.maxDistance = 28;
  controls.autoRotateSpeed = 1.2;

  // round dots
  const dot = document.createElement('canvas');
  dot.width = dot.height = 32;
  const g = dot.getContext('2d');
  g.fillStyle = '#fff'; g.beginPath(); g.arc(16, 16, 15, 0, 7); g.fill();

  function resize() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();
  const far = 11 * Math.max(1, Math.pow(h2w(), 0.8));
  function h2w() { return innerHeight / innerWidth; }
  camera.position.set(0, far * 0.5, far * 0.87);

  let flower = null, began = null;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GATHER = 4000, PAUSE = 800, OPENING = 5000; // milliseconds

  function start() {
    const names = input.value.split(',').map(n => n.trim()).filter(Boolean);
    if (!names.length) { input.focus(); return; }
    if (flower) { scene.remove(flower.group); flower.dispose(); }
    flower = makeNameFlower(names, new THREE.CanvasTexture(dot));
    scene.add(flower.group);
    flower.update(still ? 1 : 0, still ? 1 : 0);
    began = still ? null : performance.now();
    input.blur();
    panel.hidden = !still;
    panel.className = 'again';
    hint.hidden = false;
    controls.autoRotate = !still;
  }
  button.addEventListener('click', start);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') start(); });
  controls.addEventListener('start', () => controls.autoRotate = false);

  renderer.setAnimationLoop(now => {
    if (began !== null) {
      const t = now - began;
      const open = THREE.MathUtils.clamp((t - GATHER - PAUSE) / OPENING, 0, 1);
      flower.update(THREE.MathUtils.clamp(t / GATHER, 0, 1), open);
      if (open === 1) { began = null; panel.hidden = false; }
    }
    controls.update();
    renderer.render(scene, camera);
  });
})();

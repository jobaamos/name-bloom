// Paints the names onto the petals, stem and leaves, and flies loose names in to form the bud.
function paint(names, from, to, inks) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  const fill = g.createLinearGradient(0, 512, 0, 0);
  fill.addColorStop(0, from); fill.addColorStop(1, to);
  g.fillStyle = fill; g.fillRect(0, 0, 512, 512);
  g.font = 'bold 14px Georgia, serif';
  let n = 0;
  for (let y = 10; y < 520; y += 13)
    for (let x = -(y % 37); x < 512;) {
      const word = names[n++ % names.length];
      g.fillStyle = inks[(n + y) % inks.length];
      g.fillText(word, x, y);
      x += g.measureText(word).width + 5;
    }
  g.strokeStyle = inks[0]; g.lineWidth = 7; g.strokeRect(0, 3, 512, 520); // light petal rim
  const texture = new THREE.CanvasTexture(c);
  texture.anisotropy = 4;
  return texture;
}

function makeNameFlower(names) {
  const list = names.slice(0, 8);
  const group = new THREE.Group(), meshes = [], petals = [], loose = [];
  const pink = paint(list, '#8e1048', '#e65c97', ['#ffd3e6', '#ff9fc6', '#ffb8d5', '#f47cae']);
  const green = paint(list, '#123d22', '#2f7a47', ['#a8e6b0', '#6fc486']);
  function add(geo, map, shade) {
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide,
      color: new THREE.Color(shade, shade, shade) }));
    group.add(mesh); meshes.push(mesh);
    return mesh;
  }

  LAYERS.forEach(([count], layer) => {
    for (let p = 0; p < count; p++) {
      const geo = new THREE.PlaneGeometry(1, 1, SEG, SEG);
      const angle = (p / count) * Math.PI * 2 + layer * 0.5;
      const k = layer * 7 + p;
      shapePetal(geo, layer, k, angle, 0);
      add(geo, pink, 1 - (k % 3) * 0.08);
      petals.push({ geo, layer, k, angle });
    }
  });

  const stalk = new THREE.CylinderGeometry(0.11, 0.14, 4.6, 16, 20, true);
  stalk.translate(0, -2.25, 0);
  add(stalk, green, 1);
  [[0.4, -2.2], [3.4, -3]].forEach(([turn, y]) => {
    const leaf = new THREE.PlaneGeometry(1, 1, 6, 12), pos = leaf.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const v = leaf.attributes.uv.getX(i) * 2 - 1, u = leaf.attributes.uv.getY(i);
      pos.setXYZ(i, 0.1 + u * 2, y + u * 1.1 - u * u * 0.7 + v * v * 0.2, v * 0.6 * Math.sin(Math.PI * u));
    }
    leaf.rotateY(turn);
    add(leaf, green, 1);
  });

  // loose names: each starts far out and lands on a point of the bud
  const sprites = list.map(name => {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 48;
    const g = c.getContext('2d');
    g.font = 'bold 30px Georgia, serif'; g.textAlign = 'center'; g.fillStyle = '#fff';
    g.fillText(name, 128, 34, 250);
    return new THREE.CanvasTexture(c);
  });
  const materials = sprites.flatMap(map => ['#ffc0da', '#f46aa2'].map(color =>
    new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false })));
  for (let i = 0; i < 700; i++) {
    const mesh = meshes[i % meshes.length], pos = mesh.geometry.attributes.position;
    const to = new THREE.Vector3().fromBufferAttribute(pos, Math.floor(Math.random() * pos.count));
    const from = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(5 + Math.random() * 9);
    const sprite = new THREE.Sprite(materials[i % materials.length]);
    sprite.scale.set(0.8, 0.15, 1);
    group.add(sprite);
    loose.push({ sprite, from, to, delay: Math.random() * 0.35 });
  }

  function update(gather, open) {
    const solid = THREE.MathUtils.clamp((gather - 0.6) / 0.4, 0, 1);
    loose.forEach(({ sprite, from, to, delay }) => {
      const t = THREE.MathUtils.clamp((gather - delay) / 0.65, 0, 1);
      sprite.position.lerpVectors(from, to, 1 - Math.pow(1 - t, 3));
      sprite.visible = solid < 1;
    });
    materials.forEach(m => m.opacity = 1 - solid);
    meshes.forEach(({ material }) => {
      material.transparent = solid < 1;
      material.opacity = solid;
    });
    petals.forEach(({ geo, layer, k, angle }) => shapePetal(geo, layer, k, angle, open));
  }

  function dispose() {
    meshes.forEach(m => { m.geometry.dispose(); m.material.dispose(); });
    materials.forEach(m => m.dispose());
    [pink, green, ...sprites].forEach(t => t.dispose());
  }
  return { group, update, dispose };
}

// 3D-showcase: een procedureel gemodelleerde robotmaaier die door
// (instanced) gras rijdt. Achter de maaier blijft een gemaaide baan over.
// De camera wordt door de scrollpositie gestuurd (Apple-achtige scrollytelling).
import * as THREE from 'three';

const ORANGE = 0xff6a13;
const BG = new THREE.Color(0x000000);

// ---------- helpers ----------
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const smooth = (t) => t * t * (3 - 2 * t);

function bodyShape(k = 1, len = 2.1, wid = 1.56) {
  // Bovenaanzicht in (x = vooruit, y = zijwaarts)
  const hx = (len / 2) * k;
  const hy = (wid / 2) * k;
  const s = new THREE.Shape();
  s.moveTo(-hx * 0.92, 0);
  s.bezierCurveTo(-hx, -hy * 0.5, -hx * 0.96, -hy * 0.95, -hx * 0.68, -hy);
  s.lineTo(hx * 0.22, -hy * 0.97);
  s.bezierCurveTo(hx * 0.78, -hy * 0.92, hx * 1.04, -hy * 0.55, hx * 1.04, 0);
  s.bezierCurveTo(hx * 1.04, hy * 0.55, hx * 0.78, hy * 0.92, hx * 0.22, hy * 0.97);
  s.lineTo(-hx * 0.68, hy);
  s.bezierCurveTo(-hx * 0.96, hy * 0.95, -hx, hy * 0.5, -hx * 0.92, 0);
  return s;
}

function extrudeLayer(shape, depth, bevelT, bevelS, mat, segs = 10) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevelT,
    bevelSize: bevelS,
    bevelSegments: segs,
    curveSegments: 64,
  });
  g.rotateX(-Math.PI / 2); // extrusie wordt "omhoog"
  g.computeBoundingBox();
  const m = new THREE.Mesh(g, mat);
  m.position.y = -g.boundingBox.min.y;
  return m;
}

function makeEnvironment(renderer) {
  const s = new THREE.Scene();
  const room = new THREE.Mesh(
    new THREE.BoxGeometry(20, 12, 20),
    new THREE.MeshBasicMaterial({ color: 0x151719, side: THREE.BackSide })
  );
  room.position.y = 4;
  s.add(room);
  const panel = (w, h, intensity, pos, look, tint = 0xffffff) => {
    const c = new THREE.Color(tint).multiplyScalar(intensity);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
    m.position.set(...pos);
    m.lookAt(...look);
    s.add(m);
  };
  panel(10, 3, 5, [0, 9.5, 0], [0, 0, 0]);
  panel(4, 6, 3, [-9, 4, 2], [0, 2, 0]);
  panel(4, 6, 2.2, [9, 3, -3], [0, 2, 0], 0xcfe8ff);
  panel(12, 1.2, 0.6, [0, 1, -9.5], [0, 1, 0], 0xd8ffd0);
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(s, 0.03).texture;
  pm.dispose();
  return tex;
}

function radialTexture(stops) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [o, col] of stops) g.addColorStop(o, col);
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------- robotmaaier ----------
function buildMower() {
  const group = new THREE.Group();

  const shell = new THREE.MeshPhysicalMaterial({
    color: 0x2a2e34,
    metalness: 0.15,
    roughness: 0.32,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
  });
  const panelMat = new THREE.MeshPhysicalMaterial({
    color: 0x3a3f47,
    metalness: 0.2,
    roughness: 0.38,
    clearcoat: 0.8,
    clearcoatRoughness: 0.15,
  });
  const chassisMat = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.75 });
  const accentMat = new THREE.MeshPhysicalMaterial({ color: ORANGE, roughness: 0.35, clearcoat: 0.6 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x0d0d0e, roughness: 0.9 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x050607, roughness: 0.05, metalness: 0.4, clearcoat: 1 });

  // Chassis
  const chassis = extrudeLayer(bodyShape(0.97), 0.12, 0.05, 0.05, chassisMat, 4);
  chassis.position.y += 0.1;
  group.add(chassis);

  // Oranje rand
  const band = extrudeLayer(bodyShape(1.0), 0.03, 0.025, 0.03, accentMat, 3);
  band.position.y += 0.27;
  group.add(band);

  // Kap
  const hood = extrudeLayer(bodyShape(0.97), 0.12, 0.17, 0.12, shell, 12);
  hood.position.y += 0.3;
  group.add(hood);
  const hoodTop = 0.3 + 0.12 + 0.34;

  // Bovenpaneel
  const top = extrudeLayer(bodyShape(0.62), 0.02, 0.05, 0.06, panelMat, 8);
  top.position.set(-0.08, hoodTop - 0.06, 0);
  group.add(top);
  const panelTop = hoodTop - 0.06 + 0.12;

  // Display-klep
  const lidG = new THREE.BoxGeometry(0.42, 0.03, 0.52);
  const lid = new THREE.Mesh(lidG, glass);
  lid.position.set(-0.5, panelTop - 0.005, 0);
  group.add(lid);
  const ledM = new THREE.MeshBasicMaterial({ color: 0x5dff8a });
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.01, 0.24), ledM);
  led.position.set(-0.6, panelTop + 0.012, 0);
  group.add(led);

  // STOP-knop
  const stop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.13, 0.06, 40),
    new THREE.MeshPhysicalMaterial({ color: 0xd4221a, roughness: 0.3, clearcoat: 1 })
  );
  stop.position.set(-0.1, panelTop + 0.02, 0);
  group.add(stop);

  // Satellietantenne
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.13, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), shell);
  dome.position.set(0.34, panelTop - 0.02, 0);
  dome.scale.y = 0.8;
  group.add(dome);

  // Koplampen
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xeaf8ff });
  for (const s of [-1, 1]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.035, 0.18), lampMat);
    lamp.position.set(1.06, 0.42, s * 0.3);
    lamp.rotation.y = s * 0.45;
    group.add(lamp);
  }

  // Wielen
  const wheels = [];
  const mkWheel = (r, w, x, z) => {
    const wg = new THREE.Group();
    const tyre = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 48), rubber);
    tyre.rotation.x = Math.PI / 2;
    wg.add(tyre);
    // Profiel
    const lug = new THREE.BoxGeometry(0.05, 0.04, w * 1.02);
    const n = Math.round(r * 60);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const m = new THREE.Mesh(lug, rubber);
      m.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
      m.rotation.z = a;
      wg.add(m);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, w * 1.04, 32), accentMat);
    hub.rotation.x = Math.PI / 2;
    wg.add(hub);
    wg.position.set(x, r, z);
    group.add(wg);
    wheels.push({ g: wg, r });
  };
  mkWheel(0.3, 0.16, -0.5, 0.7);
  mkWheel(0.3, 0.16, -0.5, -0.7);
  mkWheel(0.12, 0.08, 0.66, 0.4);
  mkWheel(0.12, 0.08, 0.66, -0.4);

  group.traverse((o) => o.isMesh && (o.castShadow = true));
  return { group, wheels, ledM };
}

// ---------- gras ----------
function buildGrass(count, radius) {
  const blade = new THREE.BufferGeometry();
  const w = 0.018;
  blade.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([-w, 0, 0, w, 0, 0, -w * 0.7, 0.45, 0, w * 0.7, 0.45, 0, -w * 0.3, 0.8, 0, w * 0.3, 0.8, 0, 0, 1, 0], 3)
  );
  blade.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6]);

  const geo = new THREE.InstancedBufferGeometry();
  geo.index = blade.index;
  geo.attributes.position = blade.attributes.position;
  const off = new Float32Array(count * 3);
  const sc = new Float32Array(count);
  const rot = new Float32Array(count);
  const rnd = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    off[i * 3] = (Math.random() * 2 - 1) * radius;
    off[i * 3 + 1] = 0;
    off[i * 3 + 2] = (Math.random() * 2 - 1) * radius;
    sc[i] = 0.1 + Math.random() * 0.09;
    rot[i] = Math.random() * Math.PI;
    rnd[i] = Math.random();
  }
  geo.setAttribute('iOffset', new THREE.InstancedBufferAttribute(off, 3));
  geo.setAttribute('iScale', new THREE.InstancedBufferAttribute(sc, 1));
  geo.setAttribute('iRot', new THREE.InstancedBufferAttribute(rot, 1));
  geo.setAttribute('iRand', new THREE.InstancedBufferAttribute(rnd, 1));
  geo.instanceCount = count;

  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uTravel: { value: 0 },
      uR: { value: radius },
      uCutX: { value: -0.2 },
      uCutHalf: { value: 0.72 },
      uBg: { value: BG.clone() },
      uWind: { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 iOffset; attribute float iScale; attribute float iRot; attribute float iRand;
      uniform float uTime, uTravel, uR, uCutX, uCutHalf, uWind;
      varying float vY; varying float vCut; varying float vFade; varying float vRand;
      void main(){
        vec3 o = iOffset;
        o.x = mod(o.x - uTravel + uR, 2.0*uR) - uR;
        float cut = step(o.x, uCutX) * (1.0 - smoothstep(uCutHalf - 0.06, uCutHalf, abs(o.z)));
        float h = iScale * mix(1.0, 0.32, cut);
        vec3 p = position;
        float c = cos(iRot), s = sin(iRot);
        p = vec3(p.x*c, p.y, p.x*s);
        p.y *= h;
        float bend = position.y * position.y;
        float wv = sin(uTime*1.6 + o.x*0.9 + o.z*0.7 + iRand*6.283) * 0.07 * uWind * (1.0 - cut*0.8);
        p.x += wv * bend + 0.03*bend*(iRand-0.5);
        p.z += wv * 0.6 * bend;
        vec3 world = o + p;
        vY = position.y; vCut = cut; vRand = iRand;
        vFade = 1.0 - smoothstep(uR*0.3, uR*0.85, length(o.xz));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(world, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uBg;
      varying float vY; varying float vCut; varying float vFade; varying float vRand;
      void main(){
        vec3 base = mix(vec3(0.004,0.02,0.003), vec3(0.015,0.06,0.008), vRand);
        vec3 tip  = mix(vec3(0.07,0.2,0.025), vec3(0.16,0.34,0.05), vRand);
        vec3 col = mix(base, tip, smoothstep(0.0, 1.0, vY));
        col = mix(col, col*1.6 + vec3(0.02,0.05,0.0), vCut);
        col = mix(uBg, col, vFade);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return { mesh, mat };
}

// ---------- satellietgrens ----------
function buildBoundary() {
  const pts = [];
  const n = 160;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = 3.4 + Math.sin(a * 3) * 0.45 + Math.cos(a * 5 + 1) * 0.25;
    pts.push(new THREE.Vector3(Math.cos(a) * r * 1.2, 0.22, Math.sin(a) * r * 0.9));
  }
  const g = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineDashedMaterial({ color: 0x7dff9b, dashSize: 0.18, gapSize: 0.12, transparent: true, opacity: 0, fog: false, depthTest: false });
  const line = new THREE.Line(g, mat);
  line.computeLineDistances();

  // "Verboden zone" (bijv. bloemperk)
  const pts2 = [];
  for (let i = 0; i <= 80; i++) {
    const a = (i / 80) * Math.PI * 2;
    pts2.push(new THREE.Vector3(2.0 + Math.cos(a) * 0.7, 0.22, -1.5 + Math.sin(a) * 0.5));
  }
  const g2 = new THREE.BufferGeometry().setFromPoints(pts2);
  const mat2 = new THREE.LineDashedMaterial({ color: 0xffa25c, dashSize: 0.12, gapSize: 0.08, transparent: true, opacity: 0, fog: false, depthTest: false });
  const line2 = new THREE.Line(g2, mat2);
  line2.computeLineDistances();
  const grp = new THREE.Group();
  grp.add(line, line2);
  return { grp, mats: [mat, mat2] };
}

// ---------- keyframes ----------
// p = scrollvoortgang 0..1 over de showcase
const KEYS = [
  { p: 0.0, pos: [3.5, 1.75, 4.3], tgt: [0, 0.35, 0], tilt: 0, fov: 30, sx: -0.12, sy: 0.14 },
  { p: 0.12, pos: [3.5, 1.75, 4.3], tgt: [0, 0.35, 0], tilt: 0, fov: 30, sx: -0.12, sy: 0.14 },
  { p: 0.3, pos: [0.3, 9.5, 2.0], tgt: [0, 0, 0.2], tilt: 0, fov: 40, sx: -0.2, sy: 0 },
  { p: 0.42, pos: [0.3, 9.5, 2.0], tgt: [0, 0, 0.2], tilt: 0, fov: 40, sx: -0.2, sy: 0 },
  { p: 0.58, pos: [1.4, 1.0, 5.6], tgt: [0, 0.4, 0], tilt: 0, fov: 28, sx: 0.26, sy: 0 },
  { p: 0.68, pos: [1.4, 1.0, 5.6], tgt: [0, 0.4, 0], tilt: 0, fov: 28, sx: 0.26, sy: 0 },
  { p: 0.84, pos: [-5.0, 2.6, 4.6], tgt: [0, 0.4, 0], tilt: 0.34, fov: 32, sx: -0.2, sy: 0 },
  { p: 1.0, pos: [-5.0, 2.6, 4.6], tgt: [0, 0.4, 0], tilt: 0.34, fov: 32, sx: -0.2, sy: 0 },
];

function sampleKeys(p) {
  let i = 0;
  while (i < KEYS.length - 2 && p > KEYS[i + 1].p) i++;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const t = smooth(clamp01((p - a.p) / (b.p - a.p || 1)));
  return {
    pos: a.pos.map((v, k) => lerp(v, b.pos[k], t)),
    tgt: a.tgt.map((v, k) => lerp(v, b.tgt[k], t)),
    tilt: lerp(a.tilt, b.tilt, t),
    fov: lerp(a.fov, b.fov, t),
    sx: lerp(a.sx, b.sx, t),
    sy: lerp(a.sy, b.sy, t),
  };
}

// ---------- publieke API ----------
export function createShowcase(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(BG, 1);

  const scene = new THREE.Scene();
  scene.environment = makeEnvironment(renderer);
  scene.fog = new THREE.Fog(BG, 9, 18);

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 60);

  // Licht
  scene.add(new THREE.HemisphereLight(0xf2f6ff, 0x0b1a08, 0.35));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(4, 8, 3);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fd0ff, 1.6);
  rim.position.set(-5, 3, -5);
  scene.add(rim);

  const world = new THREE.Group();
  scene.add(world);

  // Grond
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(8, 64),
    new THREE.MeshBasicMaterial({
      map: radialTexture([
        [0, '#0d240a'],
        [0.45, '#071505'],
        [1, 'rgba(0,0,0,1)'],
      ]),
    })
  );
  ground.rotation.x = -Math.PI / 2;
  world.add(ground);

  const lowEnd = window.innerWidth < 760 || (navigator.hardwareConcurrency || 8) <= 4;
  const grass = buildGrass(lowEnd ? 40000 : 90000, 6.5);
  world.add(grass.mesh);

  // Contactschaduw
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 2.6),
    new THREE.MeshBasicMaterial({
      map: radialTexture([
        [0, 'rgba(0,0,0,0.85)'],
        [0.55, 'rgba(0,0,0,0.45)'],
        [1, 'rgba(0,0,0,0)'],
      ]),
      transparent: true,
      depthWrite: false,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  world.add(shadow);

  const mower = buildMower();
  world.add(mower.group);

  const boundary = buildBoundary();
  world.add(boundary.grp);

  // Satellietsignaal: ringen die naar de antenne toe krimpen
  const sat = new THREE.Group();
  const satRings = [];
  for (let i = 0; i < 4; i++) {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.96, 1, 96),
      new THREE.MeshBasicMaterial({ color: 0x7dff9b, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, fog: false })
    );
    m.rotation.x = -Math.PI / 2;
    sat.add(m);
    satRings.push(m);
  }
  sat.position.set(0.34, 1.0, 0);
  world.add(sat);

  // Geluidsgolven (zachte ringen op de grond)
  const sound = [];
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(
      new THREE.RingGeometry(0.985, 1, 128),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, fog: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.5;
    world.add(m);
    sound.push(m);
  }

  // ---- state ----
  let progress = 0;
  let eased = 0;
  let entrance = 0; // 0 → 1 na het intro
  let running = false;
  let visible = true;
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  const clock = new THREE.Clock();
  let travel = 0;

  const size = { w: 1, h: 1 };
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    const w = Math.max(1, r.width);
    const h = Math.max(1, r.height);
    renderer.setSize(w, h, false);
    size.w = w;
    size.h = h;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  resize();
  addEventListener('resize', resize);

  addEventListener('pointermove', (e) => {
    mouse.x = (e.clientX / innerWidth) * 2 - 1;
    mouse.y = (e.clientY / innerHeight) * 2 - 1;
  });

  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0 });
  io.observe(canvas);

  const tmpTarget = new THREE.Vector3();

  const tick = () => {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, clock.getDelta());
    if (!visible || !running) return;
    const t = clock.elapsedTime;

    eased += (progress - eased) * Math.min(1, dt * 6);
    entrance += (1 - entrance) * Math.min(1, dt * 1.4);
    mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 3);
    mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 3);

    const k = sampleKeys(eased);
    // Mobiel/portret: camera verder weg
    const far = camera.aspect < 0.95 ? 1.45 : camera.aspect < 1.3 ? 1.2 : 1;
    const ent = smooth(entrance);
    const pos = k.pos.map((v, i) => v * far * lerp(1.6, 1, ent));
    scene.fog.near = 9 * far * (k.pos[1] > 5 ? 1.6 : 1);
    scene.fog.far = 18 * far * (k.pos[1] > 5 ? 1.6 : 1);
    camera.position.set(pos[0] + mouse.sx * 0.35, pos[1] - mouse.sy * 0.2 + (1 - ent) * 1.5, pos[2]);
    tmpTarget.set(...k.tgt);
    camera.lookAt(tmpTarget);
    // Beeld verschuiven zodat de maaier naast/onder de tekst staat
    const portrait = camera.aspect < 0.95;
    const sx = portrait ? 0 : k.sx;
    const sy = portrait ? 0.17 : k.sy;
    const vw = size.w;
    const vh = size.h;
    camera.setViewOffset(vw, vh, sx * vw, sy * vh, vw, vh);
    camera.fov = k.fov;
    camera.updateProjectionMatrix();
    world.rotation.z = k.tilt;
    world.position.y = -k.tilt * 0.4;

    // Rijden
    const speed = 0.55;
    travel += dt * speed;
    grass.mat.uniforms.uTime.value = t;
    grass.mat.uniforms.uTravel.value = travel;
    for (const w of mower.wheels) w.g.rotation.z = -travel / w.r;
    mower.group.position.y = Math.sin(t * 9) * 0.004;
    mower.group.rotation.x = Math.sin(t * 5.3) * 0.004;
    mower.ledM.color.setHSL(0.38, 1, 0.45 + 0.15 * Math.sin(t * 3));

    // Fase-specifieke effecten
    const phaseNav = clamp01(1 - Math.abs(eased - 0.36) / 0.13);
    const phaseQuiet = clamp01(1 - Math.abs(eased - 0.63) / 0.1);
    boundary.mats[0].opacity = phaseNav;
    boundary.mats[1].opacity = phaseNav * 0.9;
    boundary.mats[0].dashOffset = -t * 0.4;
    boundary.mats[1].dashOffset = -t * 0.4;
    // Grens schuift niet mee met het gras; laat hem zacht "ademen"
    boundary.grp.scale.setScalar(1 + Math.sin(t) * 0.01);
    satRings.forEach((r, i) => {
      const f = (t * 0.5 + i / satRings.length) % 1;
      const s = lerp(3.2, 0.15, f);
      r.scale.setScalar(s);
      r.position.y = lerp(3.5, 0, f);
      r.material.opacity = phaseNav * Math.sin(f * Math.PI) * 0.7;
    });
    sound.forEach((r, i) => {
      const f = (t * 0.35 + i / sound.length) % 1;
      r.scale.setScalar(lerp(1.3, 3.6, f));
      r.material.opacity = phaseQuiet * (1 - f) * 0.35;
    });
    grass.mat.uniforms.uWind.value = 1;

    renderer.render(scene, camera);
  };
  requestAnimationFrame(tick);

  return {
    setProgress(p) {
      progress = clamp01(p);
    },
    start() {
      running = true;
      clock.getDelta();
    },
    resize,
  };
}

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { D, FLOORS, INNER, OPENINGS, FURN, LAMPS, OUTDOOR, SITE, TV, STAIR, LIFT, DG_HOLE, OG_FLUR_PIECES, SHOWERS, DOORS, roofTop, roofUnder } from './house.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const DEG = Math.PI / 180;

/* ---------------- Texturen (prozedural, keine externen Dateien) ---------------- */
function rng(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function canvasTex(size, draw, srgb = true, h = size) {
  const c = document.createElement('canvas'); c.width = size; c.height = h;
  draw(c.getContext('2d'), size, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const speckle = (base, cols, n, rmin, rmax, seed) => (g, s, h) => {
  const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, s, h);
  for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; const w = rmin + r() * (rmax - rmin); g.fillRect(r() * s, r() * h, w, w * (0.6 + r())); }
};
const TEX = {};
function makeTextures() {
  TEX.lawn = canvasTex(512, speckle('#4d7536', ['#5a8640', '#446a30', '#618d45', '#3f6229', '#6b9550'], 26000, 1, 3, 7));
  TEX.gravel = canvasTex(256, speckle('#bdb8ae', ['#d6d1c7', '#a39e95', '#cfc9bd', '#8f8a82', '#e4e0d8'], 9000, 1, 3, 3));
  TEX.paver = canvasTex(256, (g, s) => {
    const r = rng(11); g.fillStyle = '#6f6e6a'; g.fillRect(0, 0, s, s);
    const bw = s / 8, bh = s / 16;
    for (let y = 0; y < 16; y++) for (let x = -1; x < 9; x++) {
      const v = 140 + Math.floor(r() * 22); g.fillStyle = `rgb(${v},${v - 1},${v - 5})`;
      g.fillRect(x * bw + (y % 2) * bw / 2 + 1, y * bh + 1, bw - 2, bh - 2);
    }
  });
  // Pflaster 20 x 30 cm anthrazit: Reihen quer zur Einfahrt, jede Reihe 10 cm versetzt (Rapport 0,6 x 0,6 m)
  TEX.paverA = canvasTex(384, (g, s) => {
    const r = rng(5), px = s / 0.6; g.fillStyle = '#2a2c2f'; g.fillRect(0, 0, s, s);
    for (let row = 0; row < 3; row++) for (let k = -1; k < 3; k++) {
      const x = row * 0.2 * px, y = (k * 0.3 + row * 0.1) * px, v = r();
      g.fillStyle = `rgb(${62 + v * 16},${64 + v * 16},${68 + v * 16})`;
      for (const dy of [0, s]) g.fillRect(x + 1.5, y + 1.5 - dy, 0.2 * px - 3, 0.3 * px - 3);
      g.fillStyle = 'rgba(255,255,255,0.04)';
      for (let i = 0; i < 60; i++) g.fillRect(x + r() * 0.2 * px, y + r() * 0.3 * px, 1.5, 1.5);
    }
  });
  // Bodenfliese Love Sense beige rect. 80 x 80 cm, Fuge sandgrau (Rapport 2 x 2 Fliesen = 1,6 m)
  TEX.tiles = canvasTex(512, (g, s) => {
    const r = rng(5), t = s / 2; g.fillStyle = '#a9a196'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
      const v = r() * 8; g.fillStyle = `rgb(${222 + v},${208 + v},${184 + v})`; g.fillRect(x * t + 1, y * t + 1, t - 2, t - 2);
      for (let i = 0; i < 900; i++) { const w = r(); g.fillStyle = `rgba(${150 + w * 60},${130 + w * 50},${100 + w * 40},0.06)`; g.fillRect(x * t + 1 + r() * (t - 4), y * t + 1 + r() * (t - 4), 2 + r() * 6, 2 + r() * 6); }
    }
  });
  TEX.stone = canvasTex(256, (g, s) => {
    const r = rng(9); g.fillStyle = '#8d8a84'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) { const v = 176 + Math.floor(r() * 16); g.fillStyle = `rgb(${v},${v - 3},${v - 8})`; g.fillRect(x * 128 + 2, y * 64 + 2, 124, 60); }
  });
  // Laminat W&S Cardiff Oak E 021 (warme, mittelbraune Eiche, rustikal mit Rissen/Ästen); Rapport 2,4 m, Dielenbreite 0,2 m
  TEX.wood = canvasTex(1024, (g, s) => {
    const r = rng(21), rows = 12, rh = s / rows, pl = s * 0.54;
    g.fillStyle = '#8f6a45'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < rows; y++) {
      const off = r() * s;
      for (let k = -1; k < 2; k++) {
        const x0 = off + k * pl, v = r(), base = [150 + v * 34, 110 + v * 26, 74 + v * 18];
        g.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`; g.fillRect(x0, y * rh, pl - 2, rh - 2);
        for (let i = 0; i < 26; i++) {
          const yy = y * rh + r() * rh, d = r(); g.strokeStyle = `rgba(${90 - d * 30},${60 - d * 20},${30},${0.12 + r() * 0.18})`; g.lineWidth = 0.6 + r() * 1.6;
          g.beginPath(); g.moveTo(x0, yy); for (let xx = 0; xx <= pl; xx += 24) g.lineTo(x0 + xx, yy + Math.sin(xx * 0.01 + i) * 2.2); g.stroke();
        }
        for (let kn = 0; kn < (r() < 0.6 ? 1 + Math.floor(r() * 2) : 0); kn++) {
          const kx = x0 + 30 + r() * (pl - 60), ky = y * rh + 8 + r() * (rh - 16), kr = 3 + r() * 6;
          g.fillStyle = 'rgba(70,45,22,0.75)'; g.beginPath(); g.ellipse(kx, ky, kr * 1.6, kr, 0, 0, 7); g.fill();
          g.strokeStyle = 'rgba(80,52,26,0.35)'; g.lineWidth = 1; g.beginPath(); g.ellipse(kx, ky, kr * 3, kr * 1.8, 0, 0, 7); g.stroke();
        }
      }
      g.fillStyle = 'rgba(60,40,20,.45)'; g.fillRect(0, y * rh + rh - 2, s, 2);
    }
  });
  TEX.walnut = canvasTex(256, (g, s) => {
    const r = rng(77); g.fillStyle = '#5a3c27'; g.fillRect(0, 0, s, s);
    for (let i = 0; i < 140; i++) {
      const x = r() * s, v = r(); g.strokeStyle = `rgba(${40 + v * 50},${24 + v * 30},${14 + v * 16},${0.25 + r() * 0.4})`;
      g.lineWidth = 0.6 + r() * 2; g.beginPath(); g.moveTo(x, 0);
      for (let y = 0; y <= s; y += 16) g.lineTo(x + Math.sin(y * 0.03 + i) * 3 * r(), y); g.stroke();
    }
  });
  TEX.roof = canvasTex(256, (g, s) => {
    const r = rng(4); g.fillStyle = '#4e5154'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) { const v = 84 + Math.floor(r() * 14); g.fillStyle = `rgb(${v},${v + 2},${v + 4})`; g.fillRect(x * 32 + (y % 2) * 16, y * 32, 31, 26); }
      g.fillStyle = '#35383b'; g.fillRect(0, y * 32 + 26, s, 6);
    }
  });
  TEX.plaster = canvasTex(256, speckle('#f1f0ec', ['#e9e8e3', '#f7f6f2', '#e4e3de'], 7000, 1, 2, 13));
  TEX.slats = canvasTex(256, (g, s) => {
    const r = rng(2); g.fillStyle = '#3d2c1e'; g.fillRect(0, 0, s, s);
    for (let x = 0; x < 16; x++) { const v = r(); g.fillStyle = `rgb(${120 + v * 30},${86 + v * 20},${56 + v * 14})`; g.fillRect(x * 16 + 2, 0, 12, s); }
  });
  TEX.shutter = canvasTex(64, (g, s) => {
    g.fillStyle = '#3d4348'; g.fillRect(0, 0, s, s);
    for (let y = 0; y < 8; y++) { g.fillStyle = '#2e3337'; g.fillRect(0, y * 8 + 6, s, 2); }
  });
  TEX.pv = canvasTex(256, (g, s, h) => {
    g.fillStyle = '#0c0f14'; g.fillRect(0, 0, s, h);
    g.strokeStyle = '#161b23'; g.lineWidth = 1;
    for (let x = 0; x <= 12; x++) { g.beginPath(); g.moveTo(x * s / 12, 0); g.lineTo(x * s / 12, h); g.stroke(); }
    for (let y = 0; y <= 6; y++) { g.beginPath(); g.moveTo(0, y * h / 6); g.lineTo(s, y * h / 6); g.stroke(); }
    g.strokeStyle = '#05070a'; g.lineWidth = 4; g.strokeRect(0, 0, s, h);
  }, true, 170);
  TEX.hedge = canvasTex(256, speckle('#2f4f25', ['#3b6230', '#264420', '#45703a', '#1f381a'], 12000, 2, 5, 17));
  TEX.glow = canvasTex(128, (g, s) => {
    const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
  }, false);
  // Lichtkegel an der Fassade (unten = Leuchte)
  TEX.wash = canvasTex(128, (g, w, h) => {
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = 1 - y / (h - 1), u = (x / (w - 1)) * 2 - 1;
      const half = 0.12 + 0.88 * Math.pow(v, 0.8);
      const a = clamp(1 - (u / half) ** 2, 0, 1) * Math.pow(1 - v, 1.4) * smooth(0, 0.06, v);
      const i = (y * w + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = 255; img.data[i + 3] = a * 255;
    }
    g.putImageData(img, 0, 0);
  }, false, 256);
}
const rep = (tex, x, y) => { const t = tex.clone(); t.needsUpdate = true; t.repeat.set(x, y); return t; };

/* ---------------- Szene ---------------- */
export class HouseScene {
  constructor(container, opts = {}) {
    this.opts = opts;
    this.el = container;
    this.view = opts.view || 'aussen';
    this.xAz = opts.xAzimuth ?? D.xAzimuth;
    this.env = { day: 1, cloud: 0, rain: 0, snow: 0, fog: 0, el: 30, az: 180, flash: 0 };
    this.envT = { ...this.env };
    this.dirty = true;
    this.picks = [];
    this.lamps = new Map();
    this.covers = new Map();
    this.windows = [];
    this.labels = [];
    if (!TEX.lawn) makeTextures();

    const r = this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.maxPixelRatio || 1.5));
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.9;
    r.localClippingEnabled = true;
    container.appendChild(r.domElement);
    r.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none';

    const s = this.scene = new THREE.Scene();
    this.cam = new THREE.PerspectiveCamera(38, 1, 0.1, 12000);
    this.ctl = new OrbitControls(this.cam, r.domElement);
    Object.assign(this.ctl, { enableDamping: true, dampingFactor: 0.08, maxPolarAngle: Math.PI * 0.48, minDistance: 3, maxDistance: 80, screenSpacePanning: true });
    this.ctl.addEventListener('change', () => { this.dirty = true; });

    const pm = new THREE.PMREMGenerator(r);
    s.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    s.fog = new THREE.Fog(0xc9d6e2, 90, 500);

    this.sky = new Sky(); this.sky.scale.setScalar(9000); s.add(this.sky);
    const su = this.sky.material.uniforms; su.mieCoefficient.value = 0.005; su.mieDirectionalG.value = 0.8;
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(4200, 32, 16), new THREE.MeshBasicMaterial({ color: 0xaab2ba, side: THREE.BackSide, transparent: true, opacity: 0, fog: false, depthWrite: false }));
    s.add(this.dome);
    const sp = []; const rr = rng(99);
    for (let i = 0; i < 1500; i++) { const a = rr() * Math.PI * 2, e = Math.asin(rr() * 0.98 + 0.02); sp.push(Math.cos(e) * Math.cos(a) * 3800, Math.sin(e) * 3800, Math.cos(e) * Math.sin(a) * 3800); }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    this.stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false }));
    s.add(this.stars);

    this.hemi = new THREE.HemisphereLight(0xbcd3ee, 0x5a6b45, 0.8); s.add(this.hemi);
    const sun = this.sun = new THREE.DirectionalLight(0xffffff, 3);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 120 });
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
    s.add(sun); s.add(sun.target);

    this.cut = new THREE.Plane(V(0, -1, 0), 1000);
    this.root = new THREE.Group(); this.root.position.set(-D.L / 2, 0, -D.W / 2); s.add(this.root);
    this.mats();
    this.buildSite(); this.buildHouse(); this.buildRoof(); this.buildLamps(); this.buildWeather();
    this.pool = [];
    for (let i = 0; i < 10; i++) { const p = new THREE.PointLight(0xffd9a0, 0, 7, 2); p.visible = true; this.root.add(p); this.pool.push(p); }

    this.setView(this.view, true);
    this.applyEnv();
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(container);
    this.resize();
    this.clock = new THREE.Clock();
    this.running = true;
    const loop = () => { if (!this.running) return; this.raf = requestAnimationFrame(loop); this.tick(); };
    loop();
  }

  mats() {
    const clip = [this.cut];
    const M = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, clippingPlanes: clip, clipShadows: true, ...o });
    this.M = {
      plaster: M({ color: 0xffffff, map: rep(TEX.plaster, 0.5, 0.5), side: THREE.DoubleSide }),
      inner: M({ color: 0xf3f1ec, side: THREE.DoubleSide }),
      sockel: M({ color: 0x5c6066, roughness: 0.9 }),
      slab: M({ color: 0xd9d6cf }),
      frame: M({ color: 0x383e42, roughness: 0.5, metalness: 0.15 }),
      frameIn: M({ color: 0xf5f5f2, roughness: 0.45 }),
      sillOut: M({ color: 0x383e42, roughness: 0.4, metalness: 0.4 }),
      sill: M({ color: 0xb9bdc2, roughness: 0.4, metalness: 0.5 }),
      shutter: M({ color: 0xffffff, map: rep(TEX.shutter, 1, 6), roughness: 0.6, metalness: 0.3 }),
      doorOut: M({ color: 0xffffff, map: TEX.walnut, roughness: 0.55 }),
      doorIn: M({ color: 0xf6f6f3, roughness: 0.4 }),
      roofEdge: M({ color: 0x33363b, roughness: 0.7 }),
      gutter: M({ color: 0xa9aeb1, roughness: 0.45, metalness: 0.55 }),
      pv: M({ color: 0xffffff, map: TEX.pv, roughness: 0.22, metalness: 0.4 }),
      stairs: M({ color: 0xdcc6a2, roughness: 0.6 }),
      stringer: M({ color: 0xf4f4f1, roughness: 0.5, side: THREE.DoubleSide }),
      railGlass: M({ color: 0xc9d6dd, transparent: true, opacity: 0.25, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }),
      steel: M({ color: 0x3f444b, roughness: 0.5, metalness: 0.4 })
    };
    this.clip = clip;
  }

  add(mesh, parent = this.root, shadow = true) { mesh.castShadow = shadow; mesh.receiveShadow = true; parent.add(mesh); return mesh; }
  box(x0, y0, z0, x1, y1, z1, mat, parent, shadow) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), mat);
    m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return this.add(m, parent, shadow);
  }
  flat(x0, z0, x1, z1, y, tex, tile, opts = {}) {
    const mat = new THREE.MeshStandardMaterial({ map: rep(tex, (x1 - x0) / tile, (z1 - z0) / tile), roughness: 0.95, ...opts });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat);
    m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); m.receiveShadow = true; this.root.add(m); return m;
  }

  /* ---------- Grundstück ---------- */
  buildSite() {
    const g = D.ground;
    const lawn = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ map: rep(TEX.lawn, 400 / 3, 400 / 3), roughness: 1 }));
    lawn.rotation.x = -Math.PI / 2; lawn.position.set(D.L / 2, g - 0.01, D.W / 2); lawn.receiveShadow = true; this.root.add(lawn);
    const S = SITE;
    // Einfahrt, Hof und Carport auf Höhe OKFF (±0) gepflastert, zur Straße hin abfallend
    const pv = new THREE.MeshStandardMaterial({ map: rep(TEX.paverA, 1 / 0.6, 1 / 0.6), roughness: 0.9 });
    const paveTop = -0.03, slopeX = S.einfahrt[2] - 3;
    const pave = (x0, z0, x1, z1) => {
      const geo = new THREE.BoxGeometry(x1 - x0, paveTop - g, z1 - z0), uv = geo.attributes.uv, pos = geo.attributes.position, nrm = geo.attributes.normal;
      for (let i = 0; i < uv.count; i++) if (nrm.getY(i) > 0.5) uv.setXY(i, (pos.getX(i) + (x0 + x1) / 2), -(pos.getZ(i) + (z0 + z1) / 2));
      const m = new THREE.Mesh(geo, pv); m.position.set((x0 + x1) / 2, (g + paveTop) / 2, (z0 + z1) / 2); m.receiveShadow = true; this.root.add(m);
    };
    pave(S.einfahrt[0], D.W, slopeX, S.einfahrt[3]);
    [S.hof, S.rangier, S.carport, S.fahrrad].forEach(r => pave(...r));
    const slp = new THREE.Shape(); slp.moveTo(0, g); slp.lineTo(3, g); slp.lineTo(0, paveTop); slp.closePath();
    const sg = new THREE.ExtrudeGeometry(slp, { depth: S.einfahrt[3] - D.W, bevelEnabled: false });
    const sm = new THREE.Mesh(sg, pv); sm.position.set(slopeX, 0, D.W); sm.receiveShadow = true; this.root.add(sm);
    // Kiesstreifen 0,30 m rund ums Haus
    [[-0.3, -0.3, D.L + 0.3, 0], [-0.3, 0, 0, D.W], [D.L, 0, D.L + 0.3, D.W]]
      .forEach(([x0, z0, x1, z1]) => this.flat(x0, z0, x1, z1, g + 0.006, TEX.gravel, 0.8));
    // Terrasse
    const [tx0, tz0, tx1, tz1] = S.terrasse;
    const tm = new THREE.MeshStandardMaterial({ map: rep(TEX.stone, (tx1 - tx0) / 1.2, (tz1 - tz0) / 2.4), roughness: 0.8 });
    this.box(tx0, g, tz0, tx1, -0.27, tz1 - 0.3, tm, this.root, false);
    // Hecke an der Grundstücksgrenze
    const [hx0, hz0, hx1, hz1] = S.hecke;
    const hm = new THREE.MeshStandardMaterial({ map: rep(TEX.hedge, (hx1 - hx0) / 1.5, 1), roughness: 1 });
    this.box(hx0, g, hz0, hx1, g + 1.6, hz1, hm);
    // Gehweg und Straße
    this.flat(23.04, -40, 25.6, 40, g + 0.03, TEX.paver, 1.6);
    this.box(25.6, g - 0.05, -40, 25.75, g + 0.1, 40, new THREE.MeshStandardMaterial({ color: 0xaaa9a4 }), this.root, false);
    this.flat(25.75, -40, 33.5, 40, g - 0.05, TEX.gravel, 0.6, { color: 0x4a4b4e });
    // Carport mit Fahrradraum
    const [cx0, , cx1] = S.carport, cz0 = S.fahrrad[1], cz1 = S.carport[3], top = S.carportTop;
    const steel = this.M.steel;
    [[cx0, cz0], [cx0, cz1], [cx1, cz1], [cx1, S.carport[1]], [cx0, S.carport[1]], [(cx0 + cx1) / 2, cz1]]
      .forEach(([x, z]) => this.box(x - 0.06, g, z - 0.06, x + 0.06, top - 0.2, z + 0.06, steel));
    this.box(cx0 - 0.1, top - 0.22, cz0 - 0.1, cx1 + 0.1, top, cz1 + 0.1, new THREE.MeshStandardMaterial({ color: 0x3b3f45, roughness: 0.8 }));
    const sl = new THREE.MeshStandardMaterial({ map: rep(TEX.slats, 4, 1), roughness: 0.85 });
    const fz1 = S.fahrrad[3];
    this.box(cx0, g, cz0, cx1, top - 0.22, cz0 + 0.04, sl);
    this.box(cx0, g, cz0, cx0 + 0.04, top - 0.22, fz1, sl);
    this.box(cx0, g, fz1 - 0.04, cx1, top - 0.22, fz1, sl);
    this.box(cx1 - 0.04, g, cz0, cx1, top - 0.22, fz1 - 1.0, sl);
    this.box(cx0, g, fz1, cx0 + 0.04, top - 0.22, cz1, sl);
    this.labels.push({ text: 'Carport', p: V((cx0 + cx1) / 2, 0.2, (S.carport[1] + cz1) / 2), view: 'aussen' });
    this.labels.push({ text: 'Einfahrt', p: V(17, 0, 9.9), view: 'aussen' });
    this.labels.push({ text: 'Terrasse', p: V(9.5, 0, -1.9), view: 'aussen' });
    this.labels.push({ text: 'Garten', p: V(4, 0, -6.5), view: 'aussen' });
  }

  /* ---------- Haus ---------- */
  wallFrame(side) {
    const { L, W, t } = D;
    return {
      se: { start: V(t, 0, 0), dir: V(1, 0, 0), inw: V(0, 0, 1), len: L - 2 * t, u: a => a - t },
      nw: { start: V(L - t, 0, W), dir: V(-1, 0, 0), inw: V(0, 0, -1), len: L - 2 * t, u: a => L - t - a },
      ne: { start: V(0, 0, W), dir: V(0, 0, -1), inw: V(1, 0, 0), len: W, u: a => W - a },
      sw: { start: V(L, 0, 0), dir: V(0, 0, 1), inw: V(-1, 0, 0), len: W, u: a => a }
    }[side];
  }
  placeGroup(f) {
    const g = new THREE.Group();
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(f.dir, UP, f.inw));
    g.position.copy(f.start); this.root.add(g); return g;
  }
  buildHouse() {
    const { L, W, t, sockel } = D, M = this.M;
    const top = roofUnder(0) + 0.02;
    for (const side of ['se', 'nw', 'ne', 'sw']) {
      const f = this.wallFrame(side), gable = side === 'ne' || side === 'sw';
      const sh = new THREE.Shape();
      sh.moveTo(0, sockel); sh.lineTo(f.len, sockel); sh.lineTo(f.len, top);
      if (gable) sh.lineTo(f.len / 2, roofUnder(W / 2) + 0.02);
      sh.lineTo(0, top); sh.closePath();
      const ops = OPENINGS.filter(o => o.side === side);
      for (const o of ops) {
        const u0 = Math.min(f.u(o.a[0]), f.u(o.a[1])), u1 = Math.max(f.u(o.a[0]), f.u(o.a[1]));
        const hp = new THREE.Path(); hp.moveTo(u0, o.y[0]); hp.lineTo(u1, o.y[0]); hp.lineTo(u1, o.y[1]); hp.lineTo(u0, o.y[1]); hp.closePath();
        sh.holes.push(hp); o.u = [u0, u1];
      }
      const geo = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false });
      const g = this.placeGroup(f);
      this.add(new THREE.Mesh(geo, M.plaster), g);
      // Sockel
      this.box(-0.01, D.ground, -0.012, f.len + 0.01, -0.05, t, M.sockel, g, false);
      for (const o of ops) this.buildOpening(o, g);
    }
    // Bodenplatte, Decke, Böden
    this.box(0, -0.2, 0, L, 0, W, M.slab, this.root, false);
    const slab = new THREE.Shape([V(t, -t), V(L - t, -t), V(L - t, -(W - t)), V(t, -(W - t))].map(v => new THREE.Vector2(v.x, v.y)));
    slab.holes.push(new THREE.Path(DG_HOLE.map(([x, z]) => new THREE.Vector2(x, -z))));
    const sm = new THREE.Mesh(new THREE.ExtrudeGeometry(slab, { depth: D.dgY - D.egCeil, bevelEnabled: false }), M.slab);
    sm.rotation.x = -Math.PI / 2; sm.position.y = D.egCeil; this.add(sm);
    for (const fl of FLOORS) for (const rm of fl.rooms) {
      const pieces = rm.pieces === 'og-flur' ? OG_FLUR_PIECES : rm.pieces || [rm.r];
      const wood = fl.id === 'og' && !rm.tiles;
      for (const [x0, z0, x1, z1] of pieces) {
        const mat = new THREE.MeshStandardMaterial({ map: rep(wood ? TEX.wood : TEX.tiles, (x1 - x0) / (wood ? 2.4 : 1.6), (z1 - z0) / (wood ? 2.4 : 1.6)), roughness: wood ? 0.6 : 0.35, clippingPlanes: this.clip });
        const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), mat);
        m.rotation.x = -Math.PI / 2; m.position.set((x0 + x1) / 2, fl.y + 0.006, (z0 + z1) / 2); m.receiveShadow = true; this.root.add(m);
      }
      const [x0, z0, x1, z1] = rm.r;
      const lp = rm.lp || [(x0 + x1) / 2, (z0 + z1) / 2];
      this.labels.push({ text: rm.name, room: rm, p: V(lp[0], fl.y + 0.1, lp[1]), view: fl.id });
    }
    // Innenwände
    for (const [x0, z0, x1, z1, th, fid, gaps] of INNER) {
      const fl = FLOORS.find(f => f.id === fid), base = fl.y;
      const alongX = z0 === z1, len = alongX ? x1 - x0 : z1 - z0;
      const topAt = u => fid === 'eg' ? D.egCeil : (alongX ? roofUnder(z0) : roofUnder(z0 + u)) - 0.01;
      const sh = new THREE.Shape(); sh.moveTo(0, base);
      for (const [g0, g1] of gaps) { sh.lineTo(g0, base); sh.lineTo(g0, base + D.doorH); sh.lineTo(g1, base + D.doorH); sh.lineTo(g1, base); }
      sh.lineTo(len, base);
      for (let u = len; u > 0; u -= 0.25) sh.lineTo(u, topAt(u));
      sh.lineTo(0, topAt(0)); sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false });
      const f = alongX ? { start: V(x0, 0, z0 - th / 2), dir: V(1, 0, 0), inw: V(0, 0, 1) } : { start: V(x0 + th / 2, 0, z0), dir: V(0, 0, 1), inw: V(-1, 0, 0) };
      this.add(new THREE.Mesh(geo, M.inner), this.placeGroup(f));
    }
    // Türblätter (Esche weiß deckend), 90° geöffnet
    const doorMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f1, roughness: 0.5, clippingPlanes: this.clip, clipShadows: true });
    for (const d of DOORS) {
      const y = FLOORS.find(f => f.id === d.f).y, [hx, hz] = d.hinge, [dx, dz] = d.dir, t = 0.04, ex = hx + dx * d.w, ez = hz + dz * d.w;
      this.box(Math.min(hx, ex) - (dx ? 0 : t / 2), y, Math.min(hz, ez) - (dz ? 0 : t / 2), Math.max(hx, ex) + (dx ? 0 : t / 2), y + 2.0, Math.max(hz, ez) + (dz ? 0 : t / 2), doorMat);
    }
    this.buildStair();
    this.buildLift();
    this.buildShowers();
    // Möbel
    for (const [fid, x0, z0, x1, z1, h, col, y0 = 0] of FURN) {
      const fy = FLOORS.find(f => f.id === fid).y;
      const mat = col === 'tile'
        ? new THREE.MeshStandardMaterial({ map: rep(TEX.tiles, Math.max(x1 - x0, z1 - z0) / 1.6, Math.max(h, 0.4) / 1.6), roughness: 0.3, clippingPlanes: this.clip, clipShadows: true })
        : new THREE.MeshStandardMaterial({ color: col, roughness: 0.75, clippingPlanes: this.clip, clipShadows: true });
      this.box(x0, fy + y0, z0, x1, fy + y0 + h, z1, mat);
    }
    // Fernseher
    this.tvMat = new THREE.MeshStandardMaterial({ color: 0x050607, roughness: 0.2, emissive: 0x000000, clippingPlanes: this.clip });
    const tv = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.5), this.tvMat);
    tv.rotation.y = -Math.PI / 2; tv.position.set(4.195, 0.65, 3.55); this.root.add(tv);
  }

  // Polygon (Grundriss x,z) als Körper von y0 bis y1
  prism(pts, y0, y1, mat, parent = this.root) {
    const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false }), mat);
    m.rotation.x = -Math.PI / 2; m.position.y = y0; return this.add(m, parent);
  }
  // Holzgeländer mit Glasfüllung zwischen zwei Fußpunkten (auch schräg)
  railing(a, b, posts = true) {
    const M = this.M, H = 0.95, len = a.distanceTo(b);
    const n = Math.max(1, Math.ceil(V(b.x - a.x, 0, b.z - a.z).length() / 1.3));
    if (posts) for (let i = 0; i <= n; i++) { const p = a.clone().lerp(b, i / n); this.box(p.x - 0.035, p.y - 0.05, p.z - 0.035, p.x + 0.035, p.y + H + 0.03, p.z + 0.035, M.stringer); }
    const hr = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, len + 0.06), M.stairs);
    hr.position.copy(a.clone().add(b).multiplyScalar(0.5)).add(V(0, H + 0.02, 0)); hr.lookAt(b.clone().add(V(0, H + 0.02, 0))); this.add(hr);
    const q = [a.clone().add(V(0, 0.1, 0)), b.clone().add(V(0, 0.1, 0)), b.clone().add(V(0, H - 0.05, 0)), a.clone().add(V(0, H - 0.05, 0))];
    const geo = new THREE.BufferGeometry().setFromPoints([q[0], q[1], q[2], q[0], q[2], q[3]]); geo.computeVertexNormals();
    this.root.add(new THREE.Mesh(geo, M.railGlass));
  }
  buildShowers() {
    const alu = new THREE.MeshStandardMaterial({ color: 0xc4c8cc, roughness: 0.4, metalness: 0.6, clippingPlanes: this.clip });
    const tileMat = (w, h) => new THREE.MeshStandardMaterial({ map: rep(TEX.tiles, w / 1.6, h / 1.6), roughness: 0.3, clippingPlanes: this.clip, side: THREE.DoubleSide });
    for (const sh of SHOWERS) {
      const y = FLOORS.find(f => f.id === sh.f).y, [x0, z0, x1, z1] = sh.r, H = 2.0;
      const edge = { x0: [[x0, z0], [x0, z1]], x1: [[x1, z0], [x1, z1]], z0: [[x0, z0], [x1, z0]], z1: [[x0, z1], [x1, z1]] };
      for (const k of sh.walls) {   // Wandfliesen (Bodenfliese als Wandfliese) bis 2,10 m
        const [[ax, az], [bx, bz]] = edge[k], len = Math.hypot(bx - ax, bz - az), m = new THREE.Mesh(new THREE.PlaneGeometry(len, 2.1), tileMat(len, 2.1));
        m.position.set((ax + bx) / 2 + (k === 'x1' ? -0.004 : 0), y + 1.05, (az + bz) / 2 + (k === 'z1' ? -0.004 : 0)); m.rotation.y = k[0] === 'x' ? Math.PI / 2 : 0; this.root.add(m);
      }
      for (const k of sh.glass) {
        const [[ax, az], [bx, bz]] = edge[k], len = Math.hypot(bx - ax, bz - az), g = new THREE.Mesh(new THREE.PlaneGeometry(len, H), this.M.railGlass);
        g.position.set((ax + bx) / 2, y + H / 2, (az + bz) / 2); g.rotation.y = k[0] === 'x' ? Math.PI / 2 : 0; this.root.add(g);
        const t = 0.02; this.box(Math.min(ax, bx) - t, y + H - 0.03, Math.min(az, bz) - t, Math.max(ax, bx) + t, y + H, Math.max(az, bz) + t, alu);
      }
      const c = [sh.glass.includes('x0') ? x0 : x1, sh.glass.includes('z0') ? z0 : z1];
      if (sh.glass.length) this.box(c[0] - 0.02, y, c[1] - 0.02, c[0] + 0.02, y + H, c[1] + 0.02, alu);
      this.box((x0 + x1) / 2 - 0.06, y + 0.003, (z0 + z1) / 2 - 0.06, (x0 + x1) / 2 + 0.06, y + 0.008, (z0 + z1) / 2 + 0.06, alu);   // Ablauf
    }
  }
  // Wange als senkrechtes Band entlang [x, z, yOberkante]
  stringer(pts, h = 0.3) {
    const pos = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az, ay] = pts[i], [bx, bz, by] = pts[i + 1];
      const A0 = [ax, ay - h, az], A1 = [ax, ay + 0.04, az], B0 = [bx, by - h, bz], B1 = [bx, by + 0.04, bz];
      pos.push(...A0, ...B0, ...B1, ...A0, ...B1, ...A1);
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    return this.add(new THREE.Mesh(geo, this.M.stringer));
  }
  buildStair() {
    const S = STAIR, M = this.M, rise = D.dgY / 18, P = [S.xc, S.z0];
    const lines = [];
    for (let k = 0; k <= S.straight; k++) { const x = S.xBottom - k * S.going; lines.push({ i: [x, S.z0], o: [x, S.z1] }); }
    for (const deg of S.winders) {
      const th = deg * DEG, sx = -Math.sin(th), cz = Math.cos(th);
      let o = cz > 1e-6 ? [P[0] + sx * (S.z1 - S.z0) / cz, S.z1] : null;
      if (!o || o[0] < S.x0) o = [S.x0, P[1] + cz * (P[0] - S.x0) / -sx];
      lines.push({ i: P, o });
    }
    for (let k = 1; k <= S.topRun; k++) { const z = S.z0 - k * S.going; lines.push({ i: [S.xc, z], o: [S.x0, z] }); }
    const corner = [S.x0, S.z1];
    this.stairTopZ = S.z0 - S.topRun * S.going;
    for (let n = 1; n < lines.length; n++) {
      const A = lines[n - 1], B = lines[n], pts = [A.i, A.o];
      if (A.o[1] === S.z1 && B.o[0] === S.x0 && B.o[1] !== S.z1) pts.push(corner);
      pts.push(B.o); if (B.i[0] !== A.i[0] || B.i[1] !== A.i[1]) pts.push(B.i);
      const top = n * rise;
      this.prism(pts, top - 0.05, top, M.stairs);        // offene Trittstufe Esche, ohne Setzstufe
    }
    // Wangen weiß (Pure White 9010) innen und an den Wänden, Höhe folgt den Stufenvorderkanten
    const nose = (k, end) => [...lines[k][end], (k + 1) * rise];
    const inner = [], outer = [];
    for (let k = 0; k <= S.straight; k++) inner.push(nose(k, 'i'));
    const kTop = lines.length - 1;
    const innerTop = [[S.xc, S.z0, (S.straight + S.winders.length + 1) * rise]];
    for (let k = S.straight + S.winders.length + 1; k <= kTop; k++) innerTop.push([...lines[k].i, Math.min(18, k + 1) * rise]);
    for (let k = 0; k <= kTop; k++) {
      const o = lines[k].o;
      if (k > 0 && lines[k - 1].o[1] === S.z1 && o[0] === S.x0 && o[1] !== S.z1) outer.push([S.x0, S.z1, (k + 0.5) * rise]);
      outer.push([...o, Math.min(18, k + 1) * rise]);
    }
    const inset = ([x, z, y]) => [Math.max(x, S.x0 + 0.02), Math.min(z, S.z1 - 0.02), y];
    this.stringer(inner.map(([x, z, y]) => [x, z + 0.02, y]));
    this.stringer(innerTop.map(([x, z, y]) => [x + 0.02, z, y]));
    this.stringer(outer.map(inset));
    // Geländer: entlang des geraden Laufs zur Diele, oben am Luftraum
    const yAt = x => rise * (1 + (S.xBottom - x) / S.going) + 0.06;
    // eingenutetes Glasgeländer auf der Innenwange, mitlaufend bis zum Austritt
    this.railing(V(S.xBottom - 0.05, yAt(S.xBottom - 0.05), S.z0 + 0.02), V(S.xc + 0.03, yAt(S.xc + 0.03), S.z0 + 0.02));
    this.railing(V(S.xc + 0.02, (S.straight + S.winders.length + 1) * rise + 0.06, S.z0 - 0.03), V(S.xc + 0.02, D.dgY + 0.06, this.stairTopZ + 0.03));
    this.railing(V(LIFT.shaft[2] + 0.02, D.dgY, S.z0 - 0.03), V(8.43, D.dgY, S.z0 - 0.03));
    // Holzstützen (weiß) an den Ecken der Aufzugsfläche
    for (const [x, z] of [[S.xc, this.stairTopZ], [LIFT.shaft[2], S.z0]]) this.box(x - 0.06, 0, z - 0.06, x + 0.06, D.egCeil, z + 0.06, M.doorIn);
  }
  // LIFTON TRIO: Kabine mit gewölbter Front/Rückseite fährt zwischen zwei seitlichen Schienen; Galerieanbau im Luftraum
  buildLift() {
    const Lf = LIFT, [sx0, sz0, sx1, sz1] = Lf.shaft, cx = (sx0 + sx1) / 2, cz = (sz0 + sz1) / 2, a = Lf.depth / 2, b = Lf.width / 2 - 0.02;
    const clip = this.clip, M = this.M;
    const silver = new THREE.MeshStandardMaterial({ color: 0xb9bec4, roughness: 0.35, metalness: 0.65, clippingPlanes: clip, clipShadows: true });
    const navy = new THREE.MeshStandardMaterial({ color: 0x1c2436, roughness: 0.8, clippingPlanes: clip, clipShadows: true });
    const pane = new THREE.MeshStandardMaterial({ color: 0xe3edf3, transparent: true, opacity: 0.2, roughness: 0.03, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false, clippingPlanes: clip });
    // Grundriss der Kabine: abgerundetes Rechteck, Stirnseiten gewölbt, seitliche Einzüge an den Schienen
    const outline = (ins = 0, n = 64) => {
      const pts = [];
      for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t), e = 2 / 5;
        let u = (a - ins) * Math.sign(c) * Math.abs(c) ** e, v = (b - ins) * Math.sign(sn) * Math.abs(sn) ** e;
        v *= 1 - 0.035 * Math.exp(-((u / 0.09) ** 2)) * (Math.abs(sn) > 0.7 ? 1 : 0);
        pts.push(new THREE.Vector2(cx + u, -(cz + v)));
      }
      return pts;
    };
    const solid = (ins, y0, y1, mat, holeIns) => {
      const sh = new THREE.Shape(outline(ins));
      if (holeIns != null) sh.holes.push(new THREE.Path(outline(holeIns)));
      const m = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false, curveSegments: 1 }), mat);
      m.rotation.x = -Math.PI / 2; m.position.y = y0; return this.add(m, this.liftCab, mat !== pane);
    };
    this.liftCab = new THREE.Group(); this.root.add(this.liftCab);
    const H = Lf.cabH, gTop = H - 0.33;
    solid(0, -0.06, 0.0, navy);                      // Boden in der Unterfahrt, ebenerdig
    solid(0.02, 0.0, 0.012, navy);                   // Bodenbelag dunkelblau
    solid(0, 0.0, 0.05, silver, 0.025);              // Sockelrahmen
    solid(0.004, 0.05, gTop, pane, 0.016);           // Plexiglas rundum
    solid(0, gTop, gTop + 0.1, navy, 0.03);          // dunkles Band unter dem Dach
    solid(-0.012, gTop + 0.1, H, silver);            // Dachbox
    solid(0.03, gTop - 0.01, gTop, navy);            // Kabinendecke
    // Eckprofile und Tür (Automatiktür am Einstieg, halbhohes Türblatt)
    for (const t of [0.6, 2.54, 3.74, 5.68]) {
      const c = Math.cos(t), sn = Math.sin(t), e = 2 / 5;
      const u = (a - 0.02) * Math.sign(c) * Math.abs(c) ** e, v = (b - 0.02) * Math.sign(sn) * Math.abs(sn) ** e;
      this.box(cx + u - 0.025, 0.05, cz + v - 0.025, cx + u + 0.025, gTop, cz + v + 0.025, silver, this.liftCab);
    }
    const fx = cx + a - 0.03;
    this.box(fx - 0.02, 1.08, cz - 0.4, fx + 0.02, 1.13, cz + 0.4, silver, this.liftCab);
    for (const dz of [-0.4, 0.4]) this.box(fx - 0.02, 0.05, cz + dz - 0.02, fx + 0.02, 1.13, cz + dz + 0.02, silver, this.liftCab);
    this.box(fx - 0.035, 0.85, cz - 0.42, fx - 0.015, 1.05, cz - 0.39, M.steel, this.liftCab);
    // Bedienfeld innen und Lichtleisten
    this.box(cx - 0.05, 0.95, cz + b - 0.05, cx + 0.05, 1.45, cz + b - 0.035, new THREE.MeshStandardMaterial({ color: 0x2b2e33, roughness: 0.3, clippingPlanes: clip }), this.liftCab);
    const led = new THREE.MeshBasicMaterial({ color: 0xf4f1ea, clippingPlanes: clip });
    for (const dz of [-1, 1]) this.box(cx - a * 0.7, gTop - 0.03, cz + dz * (b - 0.06), cx + a * 0.7, gTop - 0.015, cz + dz * (b - 0.045), led, this.liftCab);
    // Schienen (Omega-Profil) mittig an den Seiten, oben waagerechte Aufnahme
    const top = D.dgY + Lf.railTop, rw = 0.095;
    for (const s of [-1, 1]) {
      const z0 = cz + s * (Lf.railSpan / 2 - 0.01), z1 = cz + s * (Lf.railSpan / 2 + 0.085);
      this.box(cx - rw, 0, Math.min(z0, z1), cx + rw, top, Math.max(z0, z1), silver);
    }
    this.box(cx - rw, top, cz - Lf.railSpan / 2 - 0.085, cx + rw, top + 0.08, cz + Lf.railSpan / 2 + 0.085, silver);
    // Steckdose + Kabelauslassdose an der Deckenkante EG (Zugangsseite)
    this.box(sx1 - 0.015, D.egCeil - 0.32, cz + 0.25, sx1 + 0.005, D.egCeil - 0.24, cz + 0.41, M.doorIn);
    // OG: Geländer am Luftraum und Galerietür (DIN links, selbstschließend, mit LIFTON-Schloss)
    const y = D.dgY;
    this.railing(V(sx0 + 0.02, y, sz0 - 0.03), V(sx1 + 0.03, y, sz0 - 0.03));
    const gx = sx1 + 0.03, g0 = cz - Lf.gateW / 2, g1 = cz + Lf.gateW / 2, W = this.M.stringer;
    this.box(gx - 0.03, y, sz0 - 0.06, gx + 0.03, y + 1.0, g0 - 0.02, W);
    this.box(gx - 0.03, y, g1 + 0.02, gx + 0.03, y + 1.0, sz1 + 0.0, W);
    this.box(gx - 0.025, y + 0.06, g0, gx + 0.025, y + 0.11, g1, W);
    this.box(gx - 0.025, y + 0.93, g0, gx + 0.025, y + 0.99, g1, W);
    for (const z of [g0, g1 - 0.05]) this.box(gx - 0.025, y + 0.06, z, gx + 0.025, y + 0.99, z + 0.05, W);
    const gp = new THREE.Mesh(new THREE.PlaneGeometry(Lf.gateW - 0.1, 0.82), M.railGlass); gp.rotation.y = Math.PI / 2; gp.position.set(gx, y + 0.52, cz); this.root.add(gp);
    this.box(gx + 0.025, y + 0.85, g1 - 0.12, gx + 0.05, y + 0.97, g1 - 0.06, M.steel);
    this.labels.push({ text: 'Aufzug', p: V(cx, 0.1, cz), view: 'eg' });
    this.labels.push({ text: 'Aufzug', p: V(cx, D.dgY + 0.1, cz), view: 'og' });
  }

  buildOpening(o, g) {
    const M = this.M, [u0, u1] = o.u, [y0, y1] = o.y, w = u1 - u0, h = y1 - y0, fw = 0.07, d0 = 0.1, d1 = 0.18;
    const fr = o.kind === 'door'
      ? (a, b, c, e) => { this.box(a, b, d0, c, e, 0.15, M.doorOut, g); this.box(a, b, 0.15, c, e, d1, M.doorIn, g); }
      : (a, b, c, e) => { this.box(a, b, d0, c, e, 0.145, M.frame, g); this.box(a, b, 0.145, c, e, d1, M.frameIn, g); };
    fr(u0, y0, u0 + fw, y1); fr(u1 - fw, y0, u1, y1); fr(u0, y1 - fw, u1, y1); fr(u0, y0, u1, y0 + fw);
    const mid = (u0 + u1) / 2, k = o.kind;
    if (k === 'win2' || k === 'hsa' || k === 'ober2') fr(mid - 0.04, y0, mid + 0.04, y1);
    if (k === 'kaempfer2') { const yk = y0 + h / 5; fr(u0, yk - 0.035, u1, yk + 0.035); fr(mid - 0.04, yk, mid + 0.04, y1); }
    if (o.y[0] > 0.3) this.box(u0 - 0.04, y0 - 0.04, -0.07, u1 + 0.04, y0, d0, M.sillOut, g, false);
    const glass = () => new THREE.MeshStandardMaterial({ color: 0x1d2733, roughness: 0.04, metalness: 0.25, transparent: true, opacity: 0.5, emissive: 0x000000, envMapIntensity: 1.6, clippingPlanes: this.clip, side: THREE.DoubleSide, depthWrite: false });
    const glassMat = glass();
    if (k === 'door') {
      // Haustür: von außen links feststehendes Seitenteil, rechts Türblatt (außen Nussbaum, innen weiß) mit 3 Glasriegeln
      const f = this.wallFrame(o.side), s0 = f.u(o.side_a[0]), s1 = f.u(o.side_a[1]);
      const ps0 = Math.min(s0, s1), ps1 = Math.max(s0, s1);
      const l0 = ps0 === u0 ? ps1 : u0, l1 = ps0 === u0 ? u1 : ps0;
      const div = ps0 === u0 ? ps1 : ps0;
      fr(div - 0.035, y0, div + 0.035, y1);
      this.box(ps0 + fw * 0.5, y0 + fw, 0.1, ps1 - fw * 0.5, y0 + 0.16, d1, M.doorOut, g);
      const sp = new THREE.Mesh(new THREE.PlaneGeometry(ps1 - ps0 - fw, h - fw - 0.16), glassMat);
      sp.position.set((ps0 + ps1) / 2, y0 + 0.16 + (h - fw - 0.16) / 2, 0.14); g.add(sp);
      const a0 = l0 + fw * 0.5, a1 = l1 - fw * 0.5, b0 = y0 + 0.01, b1 = y1 - fw;
      const slits = [1.47, 1.6, 1.73].map(y => [y - 0.035, y + 0.035]), sx0 = a0 + 0.14, sx1 = a1 - 0.14;
      // Türblatt mit Aussparungen für die Glasriegel
      const leaf = (z0, z1, mat) => {
        const shp = new THREE.Shape(); shp.moveTo(a0, b0); shp.lineTo(a1, b0); shp.lineTo(a1, b1); shp.lineTo(a0, b1); shp.closePath();
        for (const [ya, yb] of slits) { const hp = new THREE.Path(); hp.moveTo(sx0, ya); hp.lineTo(sx1, ya); hp.lineTo(sx1, yb); hp.lineTo(sx0, yb); hp.closePath(); shp.holes.push(hp); }
        const geo = new THREE.ExtrudeGeometry(shp, { depth: z1 - z0, bevelEnabled: false });
        const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 1.2, uv.getY(i) * 0.5);
        const m = new THREE.Mesh(geo, mat); m.position.z = z0; return this.add(m, g);
      };
      leaf(0.115, 0.145, M.doorOut); leaf(0.145, 0.17, M.doorIn);
      for (const [ya, yb] of slits) { const gm = new THREE.Mesh(new THREE.PlaneGeometry(sx1 - sx0, yb - ya), glassMat); gm.position.set((sx0 + sx1) / 2, (ya + yb) / 2, 0.142); g.add(gm); }
      const hx = div + (l0 === u0 ? -0.12 : 0.12);
      this.box(hx - 0.015, y0 + 0.75, 0.075, hx + 0.015, y0 + 1.75, 0.095, M.sill, g);
    } else {
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(w - 2 * fw, h - 2 * fw), glassMat);
      gl.position.set((u0 + u1) / 2, y0 + h / 2, 0.14); g.add(gl);
      gl.userData.pick = { kind: 'cover', ids: o.covers || [] }; if (o.covers) this.picks.push(gl);
    }
    const win = { o, glassMat, shutters: [] }; this.windows.push(win);
    (o.covers || []).forEach((id, i, arr) => {
      const a = u0 + (w / arr.length) * i, b = a + w / arr.length;
      const m = new THREE.Mesh(new THREE.BoxGeometry(b - a, 1, 0.03), M.shutter);
      m.geometry.translate(0, -0.5, 0); m.position.set((a + b) / 2, y1, 0.045); m.castShadow = true; g.add(m);
      const sh = { m, h, pos: 100 }; win.shutters.push(sh);
      if (!this.covers.has(id)) this.covers.set(id, []); this.covers.get(id).push(sh);
      this.setShutter(sh, 100);
    });
  }
  setShutter(sh, pos) { sh.pos = pos; const c = 1 - clamp(pos, 0, 100) / 100; sh.m.scale.y = Math.max(0.001, c * sh.h); sh.m.visible = c > 0.01; }

  buildRoof() {
    const { L, W, ovE, ovG, roofTh, ridge, tan, cos } = D, M = this.M;
    const sLen = (W / 2 + ovE) / cos, Lx = L + 2 * ovG, sin = Math.sin(D.pitch * DEG);
    const roofMat = new THREE.MeshStandardMaterial({ map: rep(TEX.roof, Lx, sLen / 1.0), roughness: 0.8, clippingPlanes: this.clip, clipShadows: true });
    const eaveTop = roofTop(-ovE);
    for (const s of [-1, 1]) {
      const zMid = s < 0 ? (-ovE + W / 2) / 2 : (W / 2 + W + ovE) / 2, yMid = (eaveTop + ridge) / 2;
      const n = V(0, cos, s * sin);
      const m = new THREE.Mesh(new THREE.BoxGeometry(Lx, roofTh, sLen), roofMat);
      m.position.set(L / 2, yMid, zMid).addScaledVector(n, -roofTh / 2);
      m.rotation.x = s < 0 ? -D.pitch * DEG : D.pitch * DEG; this.add(m);
      for (const ex of [-ovG, L + ovG]) {
        const fb = new THREE.Mesh(new THREE.BoxGeometry(0.05, roofTh + 0.08, sLen), M.roofEdge);
        fb.position.set(ex + (ex < 0 ? -0.025 : 0.025), yMid, zMid).addScaledVector(n, -roofTh / 2 + 0.02); fb.rotation.x = m.rotation.x; this.add(fb);
      }
      // Dachrinne und Fallrohr
      const gz = s < 0 ? -ovE - 0.06 : W + ovE + 0.06, gy = eaveTop - roofTh - 0.02;
      const gt = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, Lx, 12, 1, true), M.gutter); gt.rotation.z = Math.PI / 2; gt.position.set(L / 2, gy, gz); this.add(gt);
      const px = s < 0 ? L - 0.25 : 0.25, pz = s < 0 ? -0.12 : W + 0.12;
      const dp = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, gy - D.ground, 10), M.gutter); dp.position.set(px, (gy + D.ground) / 2, pz); this.add(dp);
      const ar = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, Math.abs(gz - pz) + 0.05, 10), M.gutter); ar.rotation.x = Math.PI / 2; ar.position.set(px, gy - 0.05, (gz + pz) / 2); this.add(ar);
      // PV: 14 Module je Dachseite (2 Reihen x 7, hochkant)
      const pw = 1.134, ph = 1.72, gap = 0.02, x0 = (L - (7 * pw + 6 * gap)) / 2 + pw / 2;
      for (let row = 0; row < 2; row++) {
        const sAlong = sLen - 0.45 - ph / 2 - row * (ph + gap);
        const z = s < 0 ? -ovE + sAlong * cos : W + ovE - sAlong * cos, y = eaveTop + sAlong * sin;
        for (let k = 0; k < 7; k++) {
          const p = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.04, ph), M.pv);
          p.position.set(x0 + k * (pw + gap), y, z).addScaledVector(n, 0.07); p.rotation.x = m.rotation.x; this.add(p);
        }
      }
    }
    this.box(-ovG, ridge - 0.04, W / 2 - 0.14, L + ovG, ridge + 0.1, W / 2 + 0.14, M.roofEdge);
  }

  /* ---------- Lampen ---------- */
  buildLamps() {
    const hitGeo = new THREE.SphereGeometry(0.32, 8, 6), hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const mk = (id, info) => { const L = { id, ...info, on: false, bri: 1, col: new THREE.Color(1, 0.85, 0.6), parts: [], glows: [], g: new THREE.Group() }; this.root.add(L.g); this.lamps.set(id, L); return L; };
    const bulbMat = () => new THREE.MeshBasicMaterial({ color: 0x777777, clippingPlanes: this.clip });
    const halo = (L, p, s = 0.6, clip = false) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, clippingPlanes: clip ? this.clip : null })); sp.position.copy(p); sp.scale.setScalar(s); L.g.add(sp); L.glows.push({ m: sp.material, k: 1 }); };
    const hit = (L, p) => { if (!L.at) L.at = p.clone(); const h = new THREE.Mesh(hitGeo, hitMat); h.position.copy(p); h.userData.pick = { kind: 'light', id: L.id }; L.g.add(h); this.picks.push(h); };
    for (const def of LAMPS) {
      const fy = FLOORS.find(f => f.id === def.f).y, L = mk(def.id, { def, floor: def.f, room: def.room, interior: true });
      const p = V(def.pos[0], fy + def.pos[1], def.pos[2]); L.light = p.clone();
      const bm = bulbMat(); L.bulbMats = [bm];
      if (def.type === 'pendant') {
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, fy + D.egCeil - p.y), new THREE.MeshBasicMaterial({ color: 0x222222, clippingPlanes: this.clip }));
        cord.position.set(p.x, (p.y + fy + D.egCeil) / 2, p.z); L.g.add(cord);
        const shade = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.22, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0x2b2d30, side: THREE.DoubleSide, clippingPlanes: this.clip }));
        shade.position.set(p.x, p.y + 0.05, p.z); L.g.add(shade);
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), bm); b.position.copy(p); L.g.add(b); halo(L, p, 0.7);
      } else if (def.type === 'spot') {
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 16), bm); b.position.copy(p); L.g.add(b); halo(L, V(p.x, p.y - 0.05, p.z), 0.45);
      } else if (def.type === 'strand') {
        for (let k = 0; k < 7; k++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), bm); b.position.set(p.x + Math.sin(k * 1.7) * 0.04, p.y - k * 0.22, p.z); L.g.add(b); halo(L, b.position, 0.18); }
        L.light = V(p.x, p.y - 0.7, p.z + 0.25);
      } else if (def.type === 'chain') {
        // Lichterkette entlang eines Pfads; LEDs alle 10 cm bis zur Kettenlänge
        const pts = def.path.map(q => V(q[0], fy + q[1], q[2])), bg = new THREE.SphereGeometry(0.016, 6, 4);
        let left = def.len, n = 0;
        for (let i = 0; i < pts.length - 1 && left > 0; i++) {
          const a = pts[i], b = pts[i + 1], sl = a.distanceTo(b), use = Math.min(sl, left);
          for (let d = 0; d < use; d += 0.1, n++) {
            const q = a.clone().lerp(b, d / sl), m = new THREE.Mesh(bg, bm); m.position.copy(q); L.g.add(m);
            if (n % 4 === 0) halo(L, q, 0.22, true);
            if (n % 8 === 0) hit(L, q);
          }
          left -= use;
        }
        L.light = V(p.x, p.y, p.z + 0.2);   // strahlt nach oben an die Decke
      } else if (def.type === 'step') {
        // Wandeinbauleuchte an der Treppe, strahlt schräg nach unten auf die Stufe
        const [nx, nz] = def.n, b = new THREE.Mesh(new THREE.BoxGeometry(nx ? 0.012 : 0.09, 0.05, nx ? 0.09 : 0.012), bm);
        b.position.copy(p); L.g.add(b); halo(L, V(p.x + nx * 0.04, p.y - 0.03, p.z + nz * 0.04), 0.3);
        L.light = V(p.x + nx * 0.25, p.y - 0.2, p.z + nz * 0.25);
      } else if (def.type === 'strip') {
        const b = new THREE.Mesh(def.axis === 'x' ? new THREE.BoxGeometry(def.len, 0.015, 0.03) : new THREE.BoxGeometry(0.03, 0.015, def.len), bm); b.position.copy(p); L.g.add(b); L.light = def.axis === 'x' ? V(p.x, p.y + 0.25, p.z - 0.2) : V(p.x + 0.1, p.y + 0.2, p.z);
      } else if (def.type === 'wall') {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.04), bm); b.position.copy(p); L.g.add(b); halo(L, p, 0.6);
      } else if (def.type === 'lamp') {
        for (const q of [def.pos, def.pos2].filter(Boolean)) {
          const pp = V(q[0], fy + q[1], q[2]);
          const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.18, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xf0e6d6, side: THREE.DoubleSide, emissive: 0x000000, clippingPlanes: this.clip }));
          sh.position.copy(pp); L.g.add(sh); L.shades = (L.shades || []).concat(sh.material); halo(L, pp, 0.7); hit(L, pp);
        }
      }
      if (def.type !== 'lamp' && def.type !== 'chain') hit(L, p);
    }
    // Außenleuchten (Up/Down an der Fassade)
    const fixMat = new THREE.MeshStandardMaterial({ color: 0x2f3237, roughness: 0.5, metalness: 0.4 });
    const washGeo = new THREE.PlaneGeometry(2.2, 1);
    for (const od of OUTDOOR) {
      const L = mk(od.id, { def: od, floor: 'aussen', room: od.side === 'se' ? 'garten' : 'einfahrt', interior: false });
      const nz = od.side === 'se' ? -1 : 1, wz = od.side === 'se' ? 0 : D.W;
      const fix = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.26, 0.09), fixMat); fix.position.set(od.x, od.y, wz + nz * 0.05); fix.castShadow = true; L.g.add(fix);
      const sgn = od.dir === 'up' ? 1 : -1, len = od.dir === 'up' ? D.wallTop - od.y - 0.05 : od.y - D.ground;
      const lens = V(od.x, od.y + sgn * 0.14, wz + nz * 0.05);
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.01, 12), bulbMat()); b.position.copy(lens); L.g.add(b); L.bulbMats = [b.material];
      const wm = new THREE.MeshBasicMaterial({ map: TEX.wash, color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
      const wsh = new THREE.Mesh(washGeo, wm); wsh.scale.y = len;
      wsh.position.set(od.x, od.y + sgn * len / 2, wz + nz * 0.012);
      wsh.rotation.set(0, od.side === 'se' ? Math.PI : 0, sgn < 0 ? Math.PI : 0); L.g.add(wsh); L.glows.push({ m: wm, k: 0.95 });
      if (sgn < 0) {
        const pm = new THREE.MeshBasicMaterial({ map: TEX.glow, color: 0xffffff, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
        const pool = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.2), pm); pool.rotation.x = -Math.PI / 2; pool.position.set(od.x, D.ground + 0.02, wz + nz * 0.9); L.g.add(pool); L.glows.push({ m: pm, k: 0.8 });
      }
      halo(L, lens, 0.35);
      hit(L, V(od.x, od.y + sgn * 0.2, wz + nz * 0.15));
    }
  }

  // Prüfmodus: ausgewählte Lampe pulsierend markieren (auch durch Wände sichtbar)
  highlight(id) {
    if (!this.hlSprite) {
      this.hlSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: 0x35d4ff, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }));
      this.hlSprite.renderOrder = 999; this.root.add(this.hlSprite);
    }
    const L = id && this.lamps.get(id);
    this.hl = L ? L : null; this.hlSprite.visible = !!L;
    if (L) this.hlSprite.position.copy(L.at || L.light);
    this.dirty = true;
  }
  buildWeather() {
    const NR = 2600, rp = new Float32Array(NR * 6), r = rng(3);
    for (let i = 0; i < NR; i++) { const x = (r() - 0.5) * 60, y = r() * 30, z = (r() - 0.5) * 50; rp.set([x, y, z, x + 0.03, y - 0.5, z], i * 6); }
    this.rainG = new THREE.BufferGeometry(); this.rainG.setAttribute('position', new THREE.BufferAttribute(rp, 3));
    this.rain = new THREE.LineSegments(this.rainG, new THREE.LineBasicMaterial({ color: 0xb4c4d4, transparent: true, opacity: 0 })); this.scene.add(this.rain);
    const NS = 3000, spos = new Float32Array(NS * 3);
    for (let i = 0; i < NS; i++) spos.set([(r() - 0.5) * 60, r() * 30, (r() - 0.5) * 50], i * 3);
    this.snowG = new THREE.BufferGeometry(); this.snowG.setAttribute('position', new THREE.BufferAttribute(spos, 3));
    this.snow = new THREE.Points(this.snowG, new THREE.PointsMaterial({ color: 0xffffff, size: 0.09, transparent: true, opacity: 0, depthWrite: false })); this.scene.add(this.snow);
  }

  /* ---------- Zustände von außen ---------- */
  setLight(id, on, bri = 1, rgb) {
    const L = this.lamps.get(id); if (!L) return;
    L.on = !!on; L.bri = clamp(bri, 0.05, 1);
    if (rgb) L.col.setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, THREE.SRGBColorSpace);
    this.paintLamp(L); this.assignPool(); this.paintWindows(); this.dirty = true;
  }
  paintLamp(L) {
    const n = 1 - this.env.day, vis = L.on ? (0.35 + 0.65 * n) * (0.4 + 0.6 * L.bri) : 0;
    L.bulbMats.forEach(m => m.color.copy(L.on ? L.col.clone().lerp(new THREE.Color(1, 1, 1), 0.35) : new THREE.Color(0x6d6f72)));
    L.glows.forEach(g => { g.m.opacity = vis * g.k; g.m.color.copy(L.col); });
    (L.shades || []).forEach(m => m.emissive.copy(L.on ? L.col.clone().multiplyScalar(0.6 * L.bri) : new THREE.Color(0)));
  }
  setCover(id, pos) { (this.covers.get(id) || []).forEach(sh => this.setShutter(sh, pos)); this.dirty = true; }
  setTv(on) { this.tvMat.emissive.set(on ? 0x3c5a9a : 0x000000); this.dirty = true; }
  setRoomInfo(roomId, text) { const l = this.labels.find(x => x.room && x.room.id === roomId); if (l) { l.extra = text; this.labelsDirty = true; } }
  setSun(el, az) { this.envT.el = el; this.envT.az = az; this.envT.day = smooth(-6, 3, el); }
  setWeather(cond) {
    const m = { sunny: [0, 0, 0, 0], 'clear-night': [0, 0, 0, 0], partlycloudy: [0.45, 0, 0, 0], cloudy: [0.92, 0, 0, 0], fog: [0.7, 0, 0, 1], rainy: [1, 0.6, 0, 0.15], pouring: [1, 1, 0, 0.3], 'lightning-rainy': [1, 1, 0, 0.2], lightning: [0.9, 0, 0, 0], snowy: [0.85, 0, 1, 0.2], 'snowy-rainy': [0.95, 0.5, 0.5, 0.2], hail: [1, 0.8, 0, 0.2], windy: [0.3, 0, 0, 0], 'windy-variant': [0.6, 0, 0, 0], exceptional: [0.6, 0, 0, 0] }[cond] || [0.5, 0, 0, 0];
    [this.envT.cloud, this.envT.rain, this.envT.snow, this.envT.fog] = m;
    this.lightning = cond === 'lightning' || cond === 'lightning-rainy';
  }
  assignPool() {
    const cands = [...this.lamps.values()].filter(L => L.interior && L.on && (this.view === 'aussen' || L.floor === this.view));
    cands.sort((a, b) => b.bri - a.bri);
    this.pool.forEach((p, i) => {
      const L = cands[i];
      if (!L) { p.intensity = 0; return; }
      p.position.copy(L.light); p.color.copy(L.col);
      const k = L.def.type === 'strand' || L.def.type === 'chain' ? 0.6 : L.def.type === 'strip' ? 1.2 : 1;
      p.intensity = (this.view === 'aussen' ? 1.5 : 4) * L.bri * k * (0.3 + 0.7 * (1 - this.env.day * 0.7));
    });
  }
  paintWindows() {
    const n = 1 - this.env.day, lit = {};
    for (const L of this.lamps.values()) if (L.interior && L.on) {
      const c = lit[L.room] || (lit[L.room] = { v: 0, col: new THREE.Color(0, 0, 0) });
      c.v = Math.min(1, c.v + L.bri * (L.def.type === 'strand' || L.def.type === 'chain' ? 0.3 : 0.6)); c.col.add(L.col.clone().multiplyScalar(L.bri));
    }
    for (const w of this.windows) {
      const c = lit[w.o.room];
      if (c) { const col = c.col.clone(); const mx = Math.max(col.r, col.g, col.b) || 1; col.multiplyScalar(1 / mx); w.glassMat.emissive.copy(col).multiplyScalar(c.v * (0.08 + 0.9 * n)); }
      else w.glassMat.emissive.set(0x000000);
    }
  }

  setView(v, instant) {
    this.view = v;
    this.cut.constant = v === 'eg' ? 1.2 : v === 'og' ? D.dgY + 1.25 : 1000;
    for (const L of this.lamps.values()) L.g.visible = v === 'aussen' || L.floor === v;
    const P = {
      aussen: [V(17, 7.5, -20), V(0.5, 2.4, 0.5)],
      eg: [V(-2, 15.5, 11.5), V(0, 0, -0.4)],
      og: [V(-2, 17.5, 11.5), V(0, D.dgY, -0.4)]
    }[v];
    if (this.opts.views && this.opts.views[v]) { const c = this.opts.views[v]; P[0] = V(...c.camera); P[1] = V(...c.target); }
    this.camAnim = { t: instant ? 1 : 0, fp: this.cam.position.clone(), ft: this.ctl.target.clone(), tp: P[0], tt: P[1] };
    if (instant) { this.cam.position.copy(P[0]); this.ctl.target.copy(P[1]); this.camAnim = null; }
    this.assignPool(); this.labelsDirty = true; this.dirty = true;
  }

  /* ---------- Umgebung ---------- */
  applyEnv() {
    const E = this.env, d = E.day, n = 1 - d;
    const az = E.az * DEG, el = E.el * DEG, rel = az - this.xAz * DEG;
    const dir = V(Math.cos(el) * Math.cos(rel), Math.sin(el), Math.cos(el) * Math.sin(rel)).normalize();
    const u = this.sky.material.uniforms;
    u.sunPosition.value.copy(dir); u.turbidity.value = lerp(2.5, 12, E.cloud); u.rayleigh.value = lerp(1.2, 0.4, E.cloud);
    // Sonne oder Mond als Hauptlicht
    const moonDir = V(-0.3, 0.75, 0.55).normalize();
    const useSun = E.el > -2;
    this.sun.position.copy(useSun ? dir : moonDir).multiplyScalar(45);
    const sunPow = clamp(Math.sin(Math.max(el, 0)) * 4, 0, 1);
    this.sun.intensity = useSun ? 3.2 * sunPow * (1 - 0.8 * E.cloud) * (1 - 0.6 * E.fog) : 0.16 * (1 - 0.8 * E.cloud);
    this.sun.color.set(useSun ? 0xffffff : 0x9fb4ff).lerp(new THREE.Color(0xffb070), useSun ? clamp(1 - E.el / 12, 0, 1) * 0.6 : 0);
    this.hemi.intensity = lerp(0.07, 1.1, d) + E.flash * 3;
    this.hemi.color.set(0x324263).lerp(new THREE.Color(0xc4d5ea), d);
    this.hemi.groundColor.set(0x0f1410).lerp(new THREE.Color(0x5a6b45), d);
    this.scene.environmentIntensity = lerp(0.06, 0.55, d);
    const overcast = new THREE.Color(0x10141b).lerp(new THREE.Color(0xaeb5bc), d);
    this.dome.material.color.copy(overcast).lerp(new THREE.Color(0xc8ccd0).multiplyScalar(lerp(0.12, 1, d)), E.fog);
    this.dome.material.opacity = Math.max(E.cloud * 0.93, E.fog * 0.97);
    this.dome.visible = this.dome.material.opacity > 0.01;
    this.stars.material.opacity = smooth(0.4, 1, n) * (1 - E.cloud) * (1 - E.fog);
    this.stars.visible = this.stars.material.opacity > 0.01;
    const fogC = new THREE.Color(0x0b1019).lerp(new THREE.Color(0xc5d2de), d).lerp(overcast, E.cloud * 0.8);
    this.scene.fog.color.copy(fogC); this.scene.fog.near = lerp(90, 4, E.fog); this.scene.fog.far = lerp(520, 60, E.fog);
    this.renderer.toneMappingExposure = lerp(0.75, 0.9, d) + E.flash;
    this.rain.material.opacity = E.rain * 0.5; this.rain.visible = E.rain > 0.02;
    this.snow.material.opacity = E.snow * 0.9; this.snow.visible = E.snow > 0.02;
    for (const L of this.lamps.values()) this.paintLamp(L);
    this.assignPool(); this.paintWindows();
  }

  /* ---------- Darstellung ---------- */
  resize() {
    const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return;
    this.renderer.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.labelsDirty = true; this.dirty = true;
  }
  tick() {
    const dt = Math.min(0.05, this.clock.getDelta());
    let anim = false;
    const E = this.env, T = this.envT, k = Math.min(1, dt * 1.5);
    for (const key of ['day', 'cloud', 'rain', 'snow', 'fog', 'el']) {
      const dv = T[key] - E[key]; if (Math.abs(dv) > 0.001) { E[key] += dv * k; anim = true; } else E[key] = T[key];
    }
    let daz = ((T.az - E.az + 540) % 360) - 180; if (Math.abs(daz) > 0.05) { E.az += daz * k; anim = true; } else E.az = T.az;
    if (this.lightning && Math.random() < dt * 0.25) E.flash = 0.6;
    if (E.flash > 0) { E.flash = Math.max(0, E.flash - dt * 3); anim = true; }
    if (anim) this.applyEnv();
    if (this.camAnim) {
      const c = this.camAnim; c.t = Math.min(1, c.t + dt * 1.3); const e = 1 - (1 - c.t) ** 3;
      this.cam.position.lerpVectors(c.fp, c.tp, e); this.ctl.target.lerpVectors(c.ft, c.tt, e); if (c.t >= 1) this.camAnim = null; anim = true;
    }
    if (this.ctl.update()) anim = true;
    if (this.hl) { const t = performance.now() * 0.004; this.hlSprite.scale.setScalar(0.9 + 0.35 * Math.sin(t)); this.hlSprite.material.opacity = 0.75 + 0.25 * Math.sin(t); anim = true; }
    if (this.rain.visible) { const p = this.rainG.attributes.position.array; for (let i = 0; i < p.length; i += 6) { let y = p[i + 1] - dt * 16; if (y < D.ground) y += 30; p[i + 1] = y; p[i + 4] = y - 0.5; } this.rainG.attributes.position.needsUpdate = true; anim = true; }
    if (this.snow.visible) { const p = this.snowG.attributes.position.array, tm = performance.now() * 0.001; for (let i = 0; i < p.length; i += 3) { let y = p[i + 1] - dt * 1.1; if (y < D.ground) y += 30; p[i + 1] = y; p[i] += Math.sin(tm + i) * dt * 0.25; } this.snowG.attributes.position.needsUpdate = true; anim = true; }
    if (!anim && !this.dirty) return;
    this.dirty = false;
    this.renderer.render(this.scene, this.cam);
    if (this.onFrame) this.onFrame();
  }
  project(p, occlude) {
    const v = this.root.localToWorld(p.clone()).project(this.cam);
    let vis = v.z < 1 && v.z > -1;
    if (vis && occlude) {
      // Außen-Beschriftungen ausblenden, wenn das Haus dazwischen steht
      const c = this.root.worldToLocal(this.cam.position.clone()), dir = p.clone().sub(c), dist = dir.length();
      this._ray = this._ray || new THREE.Ray(); this._ray.set(c, dir.normalize());
      this._box = this._box || new THREE.Box3(V(0, D.ground, 0), V(D.L, D.wallTop, D.W));
      const hit = this._ray.intersectBox(this._box, this._hitV || (this._hitV = V(0, 0, 0)));
      if (hit && c.distanceTo(hit) < dist - 0.05) vis = false;
    }
    return { x: (v.x * 0.5 + 0.5) * this.el.clientWidth, y: (-v.y * 0.5 + 0.5) * this.el.clientHeight, vis };
  }
  pick(clientX, clientY) {
    const r = this.renderer.domElement.getBoundingClientRect();
    const m = new THREE.Vector2((clientX - r.left) / r.width * 2 - 1, -(clientY - r.top) / r.height * 2 + 1);
    this.cam.updateMatrixWorld(); const ray = new THREE.Raycaster(); ray.setFromCamera(m, this.cam);
    const objs = this.picks.filter(o => { let p = o; while (p) { if (!p.visible) return false; p = p.parent; } return true; });
    for (const h of ray.intersectObjects(objs, false)) {
      const wp = h.point; if (h.object.userData.pick.kind === 'cover' && wp.y > this.cut.constant) continue;
      return h.object.userData.pick;
    }
    return null;
  }
  dispose() { this.running = false; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.renderer.dispose(); this.renderer.domElement.remove(); }
}

import { HouseScene } from './scene.js';
import { LAMPS, OUTDOOR, FLOORS, OPENINGS, TV } from './house.js';

const VERSION = '0.1.0';
const VIEWS = [['aussen', 'Außen'], ['eg', 'EG'], ['og', 'OG']];
const COND = { sunny: 'Sonnig', 'clear-night': 'Klar', partlycloudy: 'Teilweise bewölkt', cloudy: 'Bewölkt', fog: 'Nebel', rainy: 'Regen', pouring: 'Starkregen', lightning: 'Gewitter', 'lightning-rainy': 'Gewitter', snowy: 'Schnee', 'snowy-rainy': 'Schneeregen', hail: 'Hagel', windy: 'Windig', 'windy-variant': 'Windig', exceptional: 'Unwetter' };

const CSS = `
:host{display:block}
ha-card{overflow:hidden;position:relative}
.wrap{position:relative;width:100%;height:var(--h,560px);background:#0b1019;user-select:none;-webkit-user-select:none}
.ui{position:absolute;left:12px;right:12px;top:12px;display:flex;flex-wrap:wrap;gap:8px;align-items:flex-start;justify-content:space-between;pointer-events:none}
.tabs{display:flex;gap:4px;background:rgba(20,26,34,.72);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border-radius:14px;padding:4px;pointer-events:auto}
.tabs button{font:500 15px/1 var(--paper-font-body1_-_font-family,Roboto,system-ui,sans-serif);color:#e8edf2;background:none;border:0;border-radius:10px;padding:0 16px;min-height:42px;min-width:56px;cursor:pointer}
.tabs button[aria-pressed=true]{background:var(--primary-color,#03a9f4);color:#fff}
.info{background:rgba(20,26,34,.72);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);color:#e8edf2;border-radius:12px;padding:8px 12px;font:14px/1.3 var(--paper-font-body1_-_font-family,Roboto,system-ui,sans-serif)}
.info b{font-weight:600}
.labels{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.lb{position:absolute;transform:translate(-50%,-50%);font:600 13px/1.2 Roboto,system-ui,sans-serif;color:#1d232a;background:rgba(255,255,255,.86);border-radius:8px;padding:3px 8px;white-space:nowrap;text-align:center}
.lb small{display:block;font-weight:500;color:#3d6f8f}
.lb.out{background:rgba(16,22,30,.66);color:#eef2f6}
.toast{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);background:rgba(20,26,34,.82);color:#fff;border-radius:10px;padding:8px 14px;font:14px Roboto,system-ui,sans-serif;opacity:0;transition:opacity .25s;pointer-events:none;white-space:nowrap}
.toast.show{opacity:1}
.panel.show~.toast{bottom:84px}
.chk{pointer-events:auto}
.tabs button.ck[aria-pressed=true]{background:#ffb300;color:#1d232a}
.lb.lamp{background:rgba(53,212,255,.92);color:#06202b;font-size:12px;padding:2px 6px;cursor:pointer;pointer-events:auto}
.lb.lamp.sel{background:#ffb300;z-index:2}
.panel{position:absolute;left:12px;right:12px;bottom:12px;display:none;gap:8px;align-items:center;background:rgba(20,26,34,.86);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);color:#eef2f6;border-radius:14px;padding:8px;font:14px/1.3 Roboto,system-ui,sans-serif}
.panel.show{display:flex}
.panel button{font:600 18px/1 Roboto,system-ui,sans-serif;color:#eef2f6;background:rgba(255,255,255,.12);border:0;border-radius:10px;min-width:48px;min-height:48px;cursor:pointer}
.panel button.bl{font-size:14px;padding:0 14px;background:#ffb300;color:#1d232a}
.panel .tx{flex:1;min-width:0}
.panel .tx b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.panel .tx span{display:block;color:#b8c4cf;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.err{position:absolute;inset:0;display:grid;place-items:center;color:#cfd8e2;font:15px Roboto,sans-serif;padding:20px;text-align:center}
`;

class Haus3dCard extends HTMLElement {
  static getStubConfig() { return { height: 560 }; }
  setConfig(config) {
    this._config = { height: 560, view: 'aussen', weather_entity: 'weather.forecast_home', sun_entity: 'sun.sun', labels: true, ...config };
    if (this._root) this.style.setProperty('--h', this.heightCss());
  }
  getCardSize() { return Math.ceil((parseInt(this._config?.height) || 560) / 50); }
  getGridOptions() { return { columns: 'full', min_columns: 6, rows: 'auto' }; }
  heightCss() { const h = this._config.height; return typeof h === 'number' ? `${h}px` : String(h); }

  connectedCallback() {
    if (!this._config) this.setConfig({});
    if (this._root) { this._scene && (this._scene.running || this.restart()); return; }
    this._root = this.attachShadow({ mode: 'open' });
    this._root.innerHTML = `<style>${CSS}</style><ha-card><div class="wrap"><div class="labels"></div>
      <div class="ui"><div class="tabs" role="group" aria-label="Ebene">${VIEWS.map(([v, t]) => `<button data-v="${v}">${t}</button>`).join('')}<button class="ck" aria-pressed="false" title="Lampen prüfen">Prüfen</button></div><div class="info"></div></div>
      <div class="panel" role="group" aria-label="Lampen prüfen"><button class="pv" aria-label="Vorherige Lampe">◀</button><div class="tx"><b></b><span></span></div><button class="bl">Blinken</button><button class="nx" aria-label="Nächste Lampe">▶</button></div>
      <div class="toast"></div></div></ha-card>`;
    this.style.setProperty('--h', this.heightCss());
    this._wrap = this._root.querySelector('.wrap');
    this._labelsEl = this._root.querySelector('.labels');
    this._info = this._root.querySelector('.info');
    this._toast = this._root.querySelector('.toast');
    this._root.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.classList.contains('ck')) this.setCheck(!this._check); else this.setView(b.dataset.v); });
    this._panel = this._root.querySelector('.panel');
    this._panel.querySelector('.pv').addEventListener('click', () => this.stepLamp(-1));
    this._panel.querySelector('.nx').addEventListener('click', () => this.stepLamp(1));
    this._panel.querySelector('.bl').addEventListener('click', () => this._sel && this.blink(this._sel));
    this._labelsEl.addEventListener('click', e => { const el = e.target.closest('.lamp'); if (el) this.selectLamp(el.dataset.id, true); });
    this.start();
  }
  disconnectedCallback() { if (this._scene) { this._scene.running = false; cancelAnimationFrame(this._scene.raf); } }
  restart() { const s = this._scene; s.running = true; s.clock.getDelta(); const loop = () => { if (!s.running) return; s.raf = requestAnimationFrame(loop); s.tick(); }; loop(); }

  start() {
    try {
      this._scene = new HouseScene(this._wrap, { view: this._config.view, xAzimuth: this._config.x_azimuth, views: this._config.views, maxPixelRatio: this._config.max_pixel_ratio });
    } catch (e) {
      this._wrap.insertAdjacentHTML('beforeend', `<div class="err">3D-Ansicht konnte nicht starten (WebGL nicht verfügbar).</div>`); console.error(e); return;
    }
    this._scene.onFrame = () => this.placeLabels();
    this.buildLabels();
    this.setView(this._config.view, true);
    this.bindPointer();
    this._prev = {};
    if (this._hass) this.update(this._hass);
  }

  set hass(h) { this._hass = h; if (this._scene) this.update(h); }

  setView(v, instant) {
    this._view = v;
    this._root.querySelectorAll('.tabs button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
    this._scene.setView(v, instant); this.showLabels();
    if (this._check) this.buildLampLabels();
  }

  /* ---------- Prüfmodus: Lampen der Reihe nach durchgehen und real blinken lassen ---------- */
  lampsOfView() {
    return [...this._scene.lamps.values()].filter(L => this._view === 'aussen' ? !L.interior : L.floor === this._view);
  }
  setCheck(on) {
    this._check = on;
    this._root.querySelector('.ck').setAttribute('aria-pressed', String(on));
    this._panel.classList.toggle('show', on);
    if (on) { this.buildLampLabels(); const list = this.lampsOfView(); this.selectLamp(list[0]?.id, false); }
    else { (this._lampLbs || []).forEach(l => l.el.remove()); this._lampLbs = []; this._sel = null; this._scene.highlight(null); }
  }
  buildLampLabels() {
    (this._lampLbs || []).forEach(l => l.el.remove());
    this._lampLbs = this.lampsOfView().map((L, i) => {
      const el = document.createElement('div'); el.className = 'lb lamp'; el.dataset.id = L.id; el.textContent = String(i + 1);
      this._labelsEl.appendChild(el); return { L, el, p: L.at || L.light };
    });
    this.markSel(); this._scene.dirty = true;
  }
  markSel() { (this._lampLbs || []).forEach(l => l.el.classList.toggle('sel', l.L.id === this._sel)); }
  stepLamp(d) {
    const list = this.lampsOfView(); if (!list.length) return;
    const i = list.findIndex(L => L.id === this._sel);
    this.selectLamp(list[(i + d + list.length) % list.length].id, true);
  }
  selectLamp(id, blink) {
    this._sel = id || null; this._scene.highlight(this._sel); this.markSel();
    const L = id && this._scene.lamps.get(id), list = this.lampsOfView();
    const s = this._hass?.states[id], name = s?.attributes?.friendly_name || id || '';
    const tx = this._panel.querySelector('.tx');
    tx.querySelector('b').textContent = L ? `${list.findIndex(x => x.id === id) + 1}/${list.length} · ${name}` : 'Keine Lampen auf dieser Ebene';
    tx.querySelector('span').textContent = L ? `${L.def.where || ''} · ${id}` : '';
    if (L && blink) this.blink(id);
  }
  async blink(id) {
    const h = this._hass, s = h?.states[id];
    if (!s || s.state === 'unavailable') { this.toast(`${s?.attributes?.friendly_name || id} ist nicht erreichbar`); return; }
    if (this._blinking) return; this._blinking = true;
    const wait = ms => new Promise(r => setTimeout(r, ms));
    try { for (let i = 0; i < 4; i++) { await h.callService(id.split('.')[0], 'toggle', { entity_id: id }); await wait(800); } }
    finally { this._blinking = false; }
  }

  update(h) {
    const S = this._scene, P = this._prev, st = h.states;
    const changed = id => { const s = st[id]; if (P[id] === s) return null; P[id] = s; return s || { state: 'unavailable', attributes: {} }; };
    for (const id of S.lamps.keys()) {
      const s = changed(id); if (!s) continue;
      const a = s.attributes || {};
      S.setLight(id, s.state === 'on', a.brightness != null ? a.brightness / 255 : 1, a.rgb_color);
    }
    for (const id of S.covers.keys()) {
      const s = changed(id); if (!s) continue;
      const a = s.attributes || {};
      S.setCover(id, a.current_position != null ? a.current_position : (s.state === 'closed' ? 0 : 100));
    }
    const tv = changed(TV); if (tv) S.setTv(!['off', 'standby', 'unavailable', 'unknown'].includes(tv.state));
    for (const fl of FLOORS) for (const r of fl.rooms) if (r.climate) {
      const s = changed(r.climate); if (!s) continue;
      const t = s.attributes?.current_temperature;
      S.setRoomInfo(r.id, t != null ? `${String(t).replace('.', ',')} °C` : '');
      this._labelsTextDirty = true;
    }
    const sun = changed(this._config.sun_entity);
    if (sun) S.setSun(sun.attributes?.elevation ?? (sun.state === 'above_horizon' ? 30 : -20), sun.attributes?.azimuth ?? 180);
    const w = changed(this._config.weather_entity);
    if (w) S.setWeather(w.state);
    if (sun || w || this._labelsTextDirty) this.renderInfo();
    if (this._labelsTextDirty) { this._labelsTextDirty = false; this.buildLabels(); this.showLabels(); }
  }

  renderInfo() {
    const w = this._hass?.states[this._config.weather_entity];
    const t = w?.attributes?.temperature, u = w?.attributes?.temperature_unit || '°C';
    const on = [...this._scene.lamps.values()].filter(L => L.on).length;
    this._info.innerHTML = `${w ? `<b>${t != null ? `${String(t).replace('.', ',')} ${u}` : ''}</b> ${COND[w.state] || w.state} · ` : ''}${on} Lampen an`;
  }

  buildLabels() {
    if (!this._config.labels) { this._labelsEl.innerHTML = ''; this._lbs = []; return; }
    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    this._lbs = this._scene.labels;
    this._labelsEl.innerHTML = this._lbs.map(l => `<div class="lb${l.view === 'aussen' ? ' out' : ''}">${esc(l.text)}${l.extra ? `<small>${esc(l.extra)}</small>` : ''}</div>`).join('');
    [...this._labelsEl.children].forEach((el, i) => { this._lbs[i].el = el; });
  }
  showLabels() { (this._lbs || []).forEach(l => { l.show = l.view === this._view; l.el.style.display = l.show ? '' : 'none'; }); this._scene.dirty = true; }
  placeLabels() {
    for (const l of this._lampLbs || []) {
      const p = this._scene.project(l.p, false);
      l.el.style.display = p.vis ? '' : 'none'; l.el.style.left = `${p.x}px`; l.el.style.top = `${p.y}px`;
    }
    for (const l of this._lbs || []) {
      if (!l.show) continue;
      const p = this._scene.project(l.p, l.view === 'aussen');
      l.el.style.display = p.vis ? '' : 'none';
      l.el.style.left = `${p.x}px`; l.el.style.top = `${p.y}px`;
    }
  }

  bindPointer() {
    const el = this._scene.renderer.domElement;
    let down = null, timer = null;
    el.addEventListener('pointerdown', e => {
      down = { x: e.clientX, y: e.clientY, t: Date.now() };
      clearTimeout(timer);
      timer = setTimeout(() => { if (!down) return; const p = this._scene.pick(down.x, down.y); if (p) { down.long = true; this.moreInfo(p.kind === 'light' ? p.id : p.ids[0]); } }, 550);
    });
    el.addEventListener('pointermove', e => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) { clearTimeout(timer); down = null; } });
    el.addEventListener('pointerup', e => {
      clearTimeout(timer);
      if (!down || down.long || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) { down = null; return; }
      down = null;
      const p = this._scene.pick(e.clientX, e.clientY); if (!p) return;
      if (p.kind === 'light') { if (this._check) this.selectLamp(p.id, true); else this.toggle(p.id); }
      else if (p.ids.length) this.moreInfo(p.ids[0]);
    });
  }
  toggle(id) {
    if (!this._hass) return;
    const s = this._hass.states[id];
    if (!s || s.state === 'unavailable') { this.toast(`${s?.attributes?.friendly_name || id} ist nicht erreichbar`); return; }
    this._hass.callService(id.split('.')[0], 'toggle', { entity_id: id });
    this.toast(`${s.attributes.friendly_name || id} ${s.state === 'on' ? 'aus' : 'an'}`);
  }
  moreInfo(entityId) { this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId }, bubbles: true, composed: true })); }
  toast(t) { this._toast.textContent = t; this._toast.classList.add('show'); clearTimeout(this._tt); this._tt = setTimeout(() => this._toast.classList.remove('show'), 1600); }
}

if (!customElements.get('haus-3d-card')) {
  customElements.define('haus-3d-card', Haus3dCard);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: 'haus-3d-card', name: 'Haus 3D', description: 'Interaktives 3D-Modell des Hauses mit Lampen, Rollläden, Sonne und Wetter', preview: false });
  console.info(`%c HAUS-3D-CARD %c ${VERSION} `, 'background:#03a9f4;color:#fff;font-weight:700', 'background:#333;color:#fff');
}
export { LAMPS, OUTDOOR, OPENINGS, FLOORS };

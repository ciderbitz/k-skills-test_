// 5거래일 비교 3D 차트. 기존 화면 코드와는 STOCKS(관심 종목)와 표기 함수만 함께 쓴다.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';

const el = (id) => document.getElementById(id);
const COLORS = ['#3f6fc4', '#d95f1e', '#008f78', '#b87d00', '#d6457f', '#3f8a1f', '#7a5bd0', '#d8423f'];
const CREAM = '#fff4dc', CRUST = '#c98f4e', DOUGH = '#e9b56c', CHOCO = '#54301f', COCOA = '#7d5641';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const won = (n) => n == null ? '–' : n.toLocaleString('ko-KR');
const pct = (n) => n == null ? '–' : `${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n).toFixed(2)}%`;
const day = (s) => `${+s.slice(4, 6)}/${+s.slice(6)}`;

let series = [];   // { code, name, days, color, fixed }
let dates = [];

/* ---------- 데이터 ---------- */
async function load(code) {
  const r = await fetch(`/api/daily/${code}`);
  if (r.status === 404) throw Object.assign(new Error('none'), { none: true });
  if (!r.ok) throw new Error('upstream');
  return r.json();
}
function add(code, data, fixed) {
  const used = new Set(series.map((s) => s.color));
  series.push({ code, name: data.name, days: data.days, fixed, color: COLORS.find((c) => !used.has(c)) });
}
// 모든 종목을 같은 날짜에 맞추고, 첫날 종가를 0%로 놓는다
function align() {
  dates = [...new Set(series.flatMap((s) => s.days.map((d) => d.date)))].sort().slice(-5);
  for (const s of series) {
    const by = new Map(s.days.map((d) => [d.date, d.close]));
    const base = dates.map((d) => by.get(d)).find((v) => v != null);
    s.points = dates.map((d) => ({ date: d, close: by.get(d) ?? null, rate: by.get(d) == null ? null : (by.get(d) / base - 1) * 100 }));
  }
}
function say(text, bad) {
  el('cmp-msg').textContent = text;
  el('cmp-msg').className = `cmp-msg${bad ? ' bad' : ''}`;
  el('cmp-code').setAttribute('aria-invalid', !!bad);
}
el('cmp-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = el('cmp-code'), button = e.target.querySelector('button');
  if (button.disabled) return;
  const code = input.value.normalize('NFKC').replace(/\s/g, '');
  if (!/^\d{6}$/.test(code)) return say('종목코드는 숫자 6자리로 입력해 주세요. 예: 카카오 035720', true);
  const dup = series.find((s) => s.code === code);
  if (dup) return say(`${dup.name}(${code}) 종목은 이미 비교 그래프에 있어요.`, true);
  if (series.length >= COLORS.length) return say(`한 번에 ${COLORS.length}종목까지 비교할 수 있어요. 아래 표에서 하나를 빼고 추가해 주세요.`, true);
  button.disabled = true;
  say(`${code} 시세를 가져오고 있어요`);
  try {
    const data = await load(code);
    if (dates.length && data.days.at(-1).date < dates[0]) return say(`${data.name}(${code}) 종목은 최근 5거래일 시세가 없어요. 상장폐지된 종목일 수 있어요.`, true);
    add(code, data, false);
    refresh(code);
    input.value = '';
    say(`${data.name}(${code}) 종목을 비교 그래프에 추가했어요.`);
  } catch (err) {
    say(err.none ? `${code} 종목을 찾지 못했어요. 코드를 다시 확인해 주세요. ETF는 조회되지 않아요.`
      : `${code} 시세 조회에 실패했어요. 잠시 뒤 다시 추가해 주세요.`, true);
  } finally { button.disabled = false; }
});

/* ---------- 표 (차트와 같은 값) ---------- */
function table() {
  const t = el('cmp-table');
  t.innerHTML = `<thead><tr><th scope="col">종목</th>${dates.map((d) => `<th scope="col">${day(d)}</th>`).join('')}<th></th></tr></thead><tbody></tbody>`;
  for (const s of series) {
    const tr = t.tBodies[0].insertRow(), th = document.createElement('th'), dot = document.createElement('i');
    th.scope = 'row'; dot.style.background = s.color; th.append(dot, s.name); tr.append(th);
    for (const p of s.points) {
      const td = tr.insertCell(), small = document.createElement('small');
      small.textContent = p.close == null ? '' : `${won(p.close)}원`;
      td.append(pct(p.rate), small);
    }
    const end = tr.insertCell();
    if (!s.fixed) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'cmp-del'; b.textContent = '빼기'; b.setAttribute('aria-label', `${s.name} 빼기`);
      b.onclick = () => { series = series.filter((x) => x !== s); refresh(); say(`${s.name} 종목을 비교 그래프에서 뺐어요.`); el('cmp-code').focus(); };
      end.append(b);
    }
  }
}
function refresh(fresh) {
  align(); table();
  if (stage) stage.build(fresh);
}

/* ---------- 3D 무대 ---------- */
const X = 2.3, TALL = 4.6, LANE = 1.15;
function createStage(box) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  box.replaceChildren(renderer.domElement);
  const tip = document.createElement('div');
  tip.className = 'cmp-tip'; tip.hidden = true; box.append(tip);

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, .1, 200);
  scene.add(new THREE.HemisphereLight('#fffaf0', '#c9a079', 2.2));
  const sun = new THREE.DirectionalLight('#fff3dd', 1.5); sun.position.set(-5, 9, 12); scene.add(sun);
  const controls = new OrbitControls(camera, renderer.domElement);
  Object.assign(controls, { enablePan: false, enableZoom: false, minAzimuthAngle: -1.25, maxAzimuthAngle: 1.25, minPolarAngle: .35, maxPolarAngle: 1.6 });
  controls.target.set(0, 3.1, 0);
  renderer.domElement.style.touchAction = 'pan-y'; // 세로로 밀면 페이지가 넘어가고, 가로로 밀면 차트가 돈다

  let world, beads = [], fit = 20, queued = false, growing = null;
  const paint = () => { queued = false; if (growing) growing(performance.now()); fitLabels(); renderer.render(scene, camera); if (growing) ask(); };
  const ask = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  controls.addEventListener('change', () => { tip.hidden = true; ask(); });

  // 글자는 확대 정도와 상관없이 같은 크기로 보이고, 종목 이름끼리는 서로 비켜 선다
  let labels = [];
  const at = new THREE.Vector3();
  function fitLabels() {
    camera.updateMatrixWorld();
    const W = box.clientWidth, H = box.clientHeight, unit = 2 * Math.tan(camera.fov * Math.PI / 360) / H, names = [];
    for (const s of labels) {
      const px = s.userData.px * (W < 500 ? .76 : 1);
      s.getWorldPosition(at);
      const h = px * unit * -at.applyMatrix4(camera.matrixWorldInverse).z;
      s.scale.set(h * s.userData.ratio, h / (s.parent.scale.y || 1), 1);
      if (!s.userData.name) continue;
      s.getWorldPosition(at).project(camera);
      names.push({ s, px, w: px * s.userData.ratio, x: (at.x + 1) / 2 * W, y: (1 - at.y) / 2 * H });
    }
    names.sort((a, b) => a.y - b.y);
    names.forEach((n, i) => {
      let y = n.y;
      for (const o of names.slice(0, i)) if (n.x < o.x + o.w && o.x < n.x + n.w && y < o.to + o.px * .8) y = Math.max(y, o.to + o.px * .8);
      n.to = y; n.s.center.y = .5 + (y - n.y) / n.px;
    });
  }

  const std = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: .5, ...more });
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const tube = (pts, r, mat, closed) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed), Math.max(24, pts.length * 5), r, 7, closed), mat);
  const bezier = (z, r, mat, ...p) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(...p.map(([x, y]) => v3(x, y, z))), 40, r, 7), mat);
  function label(text, color, size, align = 'center', dot) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), font = '54px Jua, "Malgun Gothic", sans-serif', left = dot ? 50 : 8;
    g.font = font; c.width = Math.ceil(g.measureText(text).width) + left + 8; c.height = 76;
    g.font = font; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.strokeStyle = CREAM; g.lineWidth = 10; g.strokeText(text, left, 40); g.fillStyle = color; g.fillText(text, left, 40);
    if (dot) { g.beginPath(); g.arc(24, 39, 15, 0, 7); g.stroke(); g.fillStyle = dot; g.fill(); }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.premultiplyAlpha = true;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, transparent: true, premultipliedAlpha: true }));
    s.userData = { px: size, ratio: c.width / c.height }; s.renderOrder = 5; labels.push(s);
    s.center.set({ left: 0, center: .5, right: 1 }[align], .5);
    return s;
  }
  const put = (o, x, y, z) => { o.position.set(x, y, z); return o; };

  const ball = (r, mat, x, y, z) => put(new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), mat), x, y, z);

  // 뒤쪽 빵집: 버터색 벽, 줄무늬 차양, 초콜릿 기둥, 프레첼 간판
  function bakery(z) {
    const g = new THREE.Group(), W = 5.7, top = 6.7, low = 5.5, out = .9, n = 12, w = (W + .35) * 2 / n;
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, 6.2), new THREE.MeshBasicMaterial({ color: '#ffefca', side: THREE.DoubleSide }));
    g.add(put(wall, 0, 3.1, z - .06));
    const choco = std(CHOCO, { roughness: .4 }), crust = std(CRUST);
    for (const m of [-1, 1]) {
      g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(.15, .15, 6.3, 16), choco), m * W, 3.1, z), ball(.25, crust, m * W, 0, z));
    }
    for (let i = 0; i < n; i++) {
      const x = -W - .35 + w * (i + .5), mat = std(i % 2 ? '#fffaf0' : '#a8653c', { side: THREE.DoubleSide, roughness: .8 });
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(w, Math.hypot(top - low, out)), mat);
      strip.rotation.x = -Math.atan2(out, top - low); g.add(put(strip, x, (top + low) / 2, z + out / 2));
      const edge = new THREE.Mesh(new THREE.CircleGeometry(w / 2, 20, Math.PI, Math.PI), mat);
      edge.scale.y = .75; g.add(put(edge, x, low, z + out));
    }
    g.add(tube([v3(-W - .4, top, z), v3(0, top, z), v3(W + .4, top, z)], .11, choco));
    const knot = [[-.45, -.62], [-.12, -.2], [.12, .1], [.5, .5], [.95, .45], [1.05, 0], [.7, -.5], [0, -.78], [-.7, -.5], [-1.05, 0], [-.95, .45], [-.5, .5], [-.12, .1], [.12, -.2], [.45, -.62]];
    g.add(tube(knot.map(([x, y], i) => v3(x, 7.75 + y, z + (i < 3 ? .16 : i > 11 ? .06 : 0))), .15, std('#a9622c', { roughness: .35 })));
    for (const [x, y] of [[-.95, .2], [-.72, .52], [.95, .2], [.72, .52], [-.4, -.7], [.4, -.7], [0, -.78]]) g.add(ball(.045, std('#fffaf0'), x, 7.75 + y, z + .16));
    return g;
  }
  // 값의 위치를 알리는 과자. 앞 나흘은 아이싱 쿠키, 가장 최근 날은 머핀
  function cookie(color) {
    const g = new THREE.Group(), choco = std(CHOCO);
    const base = ball(.26, std(DOUGH, { roughness: .85 }), 0, 0, 0); base.scale.z = .45;
    const icing = ball(.15, std(color, { roughness: .35 }), 0, 0, .075); icing.scale.z = .45;
    g.add(base, icing);
    for (const [x, y] of [[-.13, .14], [.1, .16], [.19, -.02], [.07, -.18], [-.12, -.15], [-.2, 0]]) g.add(ball(.034, choco, x, y, .08));
    return g;
  }
  function muffin(color) {
    const g = new THREE.Group(), choco = std(CHOCO), dome = ball(.27, std(DOUGH, { roughness: .85 }), 0, .04, 0);
    dome.scale.y = .78;
    g.add(put(new THREE.Mesh(new THREE.CylinderGeometry(.235, .16, .27, 14), std(color, { flatShading: true })), 0, -.13, 0), dome);
    for (const [x, y, d] of [[-.12, .13, .19], [.1, .16, .17], [0, .06, .27], [.18, .05, .19], [-.2, .03, .17]]) g.add(ball(.035, choco, x, y, d));
    g.add(ball(.075, std('#d8423f', { roughness: .25 }), 0, .29, 0));
    return g;
  }
  // 값 사이를 넘치지 않게 잇는 단조 곡선. 실제 값은 쿠키와 머핀 위치다
  function curve(p) {
    const n = p.length, d = [], m = [];
    for (let i = 0; i < n - 1; i++) d.push((p[i + 1].y - p[i].y) / (p[i + 1].x - p[i].x));
    for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
    const out = [];
    for (let i = 0; i < n - 1; i++) for (let k = i ? 1 : 0; k <= 18; k++) {
      const t = k / 18, h = p[i + 1].x - p[i].x, a = t * t, b = a * t;
      out.push({ x: p[i].x + h * t, y: (2 * b - 3 * a + 1) * p[i].y + (b - 2 * a + t) * h * m[i] + (3 * a - 2 * b) * p[i + 1].y + (b - a) * h * m[i + 1] });
    }
    return out;
  }
  function ribbon(s, z, y) {
    const g = new THREE.Group(), w = .3, pts = s.points.map((p, i) => ({ ...p, i })).filter((p) => p.rate != null).map((p) => ({ ...p, x: (p.i - (dates.length - 1) / 2) * X, y: y(p.rate) }));
    if (pts.length > 1) {
      const c = curve(pts), geo = new THREE.BufferGeometry(), pos = [], idx = [];
      c.forEach((q, i) => { pos.push(q.x, q.y, z - w, q.x, q.y, z + w); if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i, 2 * i - 1, 2 * i + 1); });
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
      g.add(new THREE.Mesh(geo, std(s.color, { side: THREE.DoubleSide, emissive: s.color, emissiveIntensity: .12, transparent: true, opacity: .95 })));
      for (const e of [-w, w]) g.add(tube(c.filter((_, i) => i % 3 === 0 || i === c.length - 1).map((q) => v3(q.x, q.y, z + e)), .035, std(s.color, { emissive: s.color, emissiveIntensity: .1 })));
    }
    for (const p of pts) {
      const b = put((p === pts.at(-1) ? muffin : cookie)(s.color), p.x, p.y, z + w + .06);
      g.add(b); beads.push({ mesh: b, s, p });
      if (p.y > .15) g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(v3(p.x, 0, z + w), v3(p.x, p.y, z + w)), 1, .018, 6), std(CRUST, { transparent: true, opacity: .55 })));
    }
    const last = pts.at(-1);
    if (last) { // 좁은 화면에서는 이름만. 등락률은 아래 표에 있다
      const t = label(box.clientWidth < 500 ? s.name : `${s.name} ${pct(last.rate)}`, CHOCO, 25, 'left', s.color);
      t.userData.name = true; g.add(put(t, last.x + .4, last.y, z + w));
    }
    return g;
  }

  function build(fresh) {
    if (world) { scene.remove(world); world.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); }
    world = new THREE.Group(); scene.add(world); beads = []; labels = []; growing = null; tip.hidden = true;
    const v = series.flatMap((s) => s.points.map((p) => p.rate)).filter((n) => n != null);
    const min = Math.min(0, ...v), max = Math.max(0, ...v), raw = (max - min || 1) / 5, mag = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 5, 10].map((k) => k * mag).find((k) => k >= raw);
    const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step || step, y = (r) => (r - lo) / (hi - lo) * TALL;
    const depth = (series.length - 1) * LANE, back = -depth / 2 - .9, front = depth / 2 + .8, side = 5.4;
    world.add(bakery(back));
    const line = (a, b, color, opacity) => world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([v3(...a), v3(...b)]), new THREE.LineBasicMaterial({ color, transparent: true, opacity })));
    for (let i = 0, n = Math.round((hi - lo) / step); i <= n; i++) {
      const r = lo + i * step, zero = Math.abs(r) < step / 1e6;
      if (zero) world.add(tube([v3(-side, y(0), back + .02), v3(0, y(0), back + .02), v3(side, y(0), back + .02)], .028, std(CHOCO)));
      else line([-side, y(r), back], [side, y(r), back], CRUST, .55);
      world.add(put(label(zero ? '0%' : `${r > 0 ? '+' : '−'}${+Math.abs(r).toFixed(2)}%`, zero ? CHOCO : COCOA, 21, 'left'), -side + .05, y(r) + .16, back + .05));
    }
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(side * 2, front - back), std('#e2b377', { side: THREE.DoubleSide }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, -.03, (front + back) / 2); world.add(floor);
    dates.forEach((d, i) => { const x = (i - (dates.length - 1) / 2) * X; line([x, 0, back], [x, 0, front], COCOA, .45); world.add(put(label(day(d), CHOCO, 24), x, -.1, front + .45)); });
    series.forEach((s, i) => {
      const g = ribbon(s, (i - (series.length - 1) / 2) * LANE, y);
      world.add(g);
      if (s.code === fresh && !still) { // 새 종목은 0% 선에서 피어오른다
        const t0 = performance.now(), base = y(0);
        const grow = (now) => { const k = Math.min(1, Math.max(0, now - t0) / 900), e = Math.max(.001, 1 - (1 - k) ** 3); g.scale.y = e; g.position.y = base * (1 - e); if (k >= 1) growing = null; };
        grow(t0); growing = grow;
      }
    });
    box.setAttribute('aria-label', `최근 5거래일 등락률 3D 비교 차트. ${series.map((s) => `${s.name} ${pct(s.points.at(-1).rate)}`).join(', ')}. 화살표로 돌리고 더하기, 빼기로 확대와 축소를 해요.`);
    resize();
  }
  function resize() {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    const ratio = camera.position.distanceTo(controls.target) / fit || 1;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    const next = (15.6 + series.length * .75) * Math.max(1, 1.6 / camera.aspect);
    controls.minDistance = next * .35; controls.maxDistance = next * 1.7;
    camera.position.sub(controls.target).setLength(next * ratio).add(controls.target); fit = next;
    controls.update(); ask();
  }
  function zoom(k) { camera.position.sub(controls.target).multiplyScalar(k).clampLength(controls.minDistance, controls.maxDistance).add(controls.target); controls.update(); tip.hidden = true; ask(); }
  function turn(da, dp) {
    const s = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    s.theta += da; s.phi = THREE.MathUtils.clamp(s.phi + dp, controls.minPolarAngle, controls.maxPolarAngle);
    camera.position.setFromSpherical(s).add(controls.target); controls.update(); ask();
  }
  function reset() { camera.position.set(-.36, .27, 1).setLength(fit).add(controls.target); controls.update(); ask(); }

  // 차트를 누른 뒤에만 휠로 확대한다. 그 전에는 페이지 스크롤을 막지 않는다
  box.addEventListener('pointerdown', () => { box.focus({ preventScroll: true }); });
  box.addEventListener('focus', () => { controls.enableZoom = true; });
  box.addEventListener('blur', () => { controls.enableZoom = false; });
  box.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') controls.enableZoom = true; }, true);
  box.addEventListener('keydown', (e) => {
    const act = { '+': () => zoom(.85), '=': () => zoom(.85), '-': () => zoom(1.18), 0: reset, ArrowLeft: () => turn(-.1, 0), ArrowRight: () => turn(.1, 0), ArrowUp: () => turn(0, -.08), ArrowDown: () => turn(0, .08) }[e.key];
    if (act && !e.ctrlKey && !e.metaKey) { e.preventDefault(); act(); }
  });
  const q = new THREE.Vector3();
  const hover = (e) => {
    if (e.buttons && e.pointerType !== 'touch') return;
    const r = box.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
    let best, near = 26;
    for (const b of beads) {
      b.mesh.getWorldPosition(q).project(camera);
      const sx = (q.x + 1) / 2 * r.width, sy = (1 - q.y) / 2 * r.height, d = Math.hypot(sx - mx, sy - my);
      if (d < near) { near = d; best = { ...b, sx, sy }; }
    }
    tip.hidden = !best;
    if (!best) return;
    const head = document.createElement('b'); head.textContent = best.s.name;
    tip.replaceChildren(head, ` ${day(best.p.date)}`, document.createElement('br'), `${won(best.p.close)}원 (${pct(best.p.rate)})`);
    tip.style.transform = `translate(${Math.max(0, Math.min(r.width - tip.offsetWidth, best.sx + 14))}px, ${Math.max(0, best.sy - tip.offsetHeight - 12)}px)`;
  };
  box.addEventListener('pointermove', hover); box.addEventListener('pointerup', hover);
  box.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') tip.hidden = true; });
  new ResizeObserver(resize).observe(box);
  resize(); reset();
  return { build, zoom, reset, camera, controls };
}

/* ---------- 시작 ---------- */
let stage;
async function start() {
  const box = el('cmp-stage');
  await document.fonts.load('20px Jua', '삼성 0%').catch(() => {});
  const got = await Promise.allSettled(STOCKS.map((s) => load(s.code)));
  const failed = [];
  got.forEach((r, i) => { if (r.status === 'fulfilled') add(STOCKS[i].code, { ...r.value, name: STOCKS[i].name }, true); else failed.push(STOCKS[i].name); });
  try { stage = createStage(box); } catch {
    box.innerHTML = '<p class="cmp-empty">이 브라우저에서는 3D 차트를 그릴 수 없어요. 아래 표에서 같은 값을 볼 수 있어요.</p>';
    el('cmp-tools').hidden = true;
  }
  refresh();
  if (failed.length) say(`${failed.join(', ')} 시세 조회에 실패했어요. 코드를 입력하면 다시 가져올 수 있어요.`, true);
  el('cmp-in').onclick = () => stage.zoom(.8);
  el('cmp-out').onclick = () => stage.zoom(1.25);
  el('cmp-reset').onclick = () => stage.reset();
  el('cmp-form').querySelector('button').disabled = false;
}
start();

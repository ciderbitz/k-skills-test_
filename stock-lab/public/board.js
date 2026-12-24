// 세계 시세판: 네 회사 30일 비교 차트와 금, 원유, 환율, 비트코인 가격표
const body = document.getElementById('board-body');
const n = (v, d = 2) => v.toLocaleString('ko-KR', { minimumFractionDigits: d, maximumFractionDigits: d });
const usd = (v) => `$${n(v)}`, krw = (v) => `${n(v, 0)}원`;
const STOCK = [
  { id: '005930.KS', name: '삼성전자', color: '#5b9bea', fmt: krw },
  { id: 'NVDA', name: '엔비디아', color: '#3f8a5c', fmt: usd },
  { id: 'AAPL', name: '애플', color: '#d968a8', fmt: usd },
  { id: 'TSLA', name: '테슬라', color: '#f0a040', fmt: usd },
];
const GOODS = [
  { id: 'GC=F', name: '금', unit: '선물, 1온스', fmt: usd, pic: '<path d="M14 34l6-14h14l6 14zM4 48l5-13h16l5 13zM28 48l5-13h12l5 13z"/>' },
  { id: 'CL=F', name: '원유', unit: 'WTI 선물, 1배럴', fmt: usd, pic: '<path d="M12 10v34c0 8 30 8 30 0V10M12 20c0 7 30 7 30 0M12 33c0 7 30 7 30 0"/><ellipse cx="27" cy="10" rx="15" ry="5"/>' },
  { id: 'KRW=X', name: '원/달러 환율', unit: '1달러', fmt: (v) => `${n(v)}원`, pic: '<rect x="4" y="13" width="46" height="28" rx="3"/><circle cx="27" cy="27" r="8"/><path d="M27 22v10M30 24c-5-2-7 2-3 3s2 5-3 3M10 19h3M41 35h3"/>' },
  { id: 'BTC-USD', name: '비트코인', unit: '1BTC', fmt: usd, pic: '<circle cx="27" cy="27" r="21"/><path d="M21 17v20M21 17h8c7 0 7 9 0 9h-8M29 26c8 0 8 11 0 11h-8M25 13v4M25 37v4"/>' },
];
const INK = '#4a3b52', PAPER = '#fffdf7';
// 색연필 질감: 선을 아주 살짝 흔들고 종이 결만큼 색을 비운다. 값이 달라 보이지 않게 흔들림은 1px 안팎으로 둔다
const PENCIL = '<svg class="board-defs" width="0" height="0" aria-hidden="true"><filter id="board-pencil" filterUnits="userSpaceOnUse" x="-20" y="-20" width="2400" height="600"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="4" result="w"/><feDisplacementMap in="SourceGraphic" in2="w" scale="3" xChannelSelector="R" yChannelSelector="G" result="line"/><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 2.1" result="grain"/><feComposite in="line" in2="grain" operator="in"/></filter></svg>';
const pct = (v) => `${v > 0 ? '▲' : v < 0 ? '▼' : ''} ${n(Math.abs(v))}%`;
const cls = (v) => v > 0 ? 'rise' : v < 0 ? 'fall' : '';
const md = (iso) => `${+iso.slice(5, 7)}/${+iso.slice(8)}`;
const time = (iso) => Date.parse(iso);
let last, drawn = false, width = 0;

function note(text) { const p = document.createElement('p'); p.className = 'board-note'; p.textContent = text; body.replaceChildren(p); }

function render({ series }) {
  const rows = STOCK.filter((s) => series[s.id]).map((s) => {
    const pts = series[s.id], base = pts[0].close;
    return { ...s, pts: pts.map((p) => ({ ...p, rate: (p.close / base - 1) * 100 })) };
  });
  const missing = [...STOCK, ...GOODS].filter((s) => !series[s.id]).map((s) => s.name);
  const table = rows.map((s) => {
    const c = s.pts.map((p) => p.close), end = s.pts.at(-1);
    return `<tr><th scope="row"><i style="background:${s.color}"></i>${s.name}</th><td class="${cls(end.rate)}">${pct(end.rate)}</td><td>${s.fmt(end.close)} <small>(${md(end.date)})</small></td><td>${s.fmt(c[0])}</td><td>${s.fmt(Math.max(...c))}</td><td>${s.fmt(Math.min(...c))}</td></tr>`;
  }).join('');
  const menu = GOODS.filter((g) => series[g.id]).map((g) => {
    const p = series[g.id], now = p.at(-1), day = (now.close / p.at(-2).close - 1) * 100, month = (now.close / p[0].close - 1) * 100;
    const v = p.map((q) => q.close), lo = Math.min(...v), hi = Math.max(...v), t0 = time(p[0].date), t1 = time(now.date);
    const d = p.map((q, i) => `${i ? 'L' : 'M'}${((time(q.date) - t0) / (t1 - t0) * 200).toFixed(1)} ${(30 - (q.close - lo) / (hi - lo || 1) * 26).toFixed(1)}`).join('');
    return `<li class="memo"><svg class="pic" viewBox="0 0 54 54" aria-hidden="true">${g.pic}</svg><div><div class="board-row"><span>${g.name}</span><span>${g.fmt(now.close)}</span></div>
      <div class="board-sub"><span>${g.unit}, ${md(now.date)} 시세</span><span>직전 거래일보다 <span class="${cls(day)}">${pct(day)}</span></span></div></div>
      <div class="board-spark"><svg viewBox="0 0 200 34" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="none" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg><span>30일 동안 <span class="${cls(month)}">${pct(month)}</span></span></div></li>`;
  }).join('');
  body.innerHTML = `${PENCIL}${rows.length ? `<div class="board-paper"><div class="board-plot" tabindex="0" role="img"></div></div>
    <div class="board-scroll"><table><thead><tr><th scope="col">회사</th><th scope="col">30일 등락</th><th scope="col">최근 가격</th><th scope="col">30일 전</th><th scope="col">최고 종가</th><th scope="col">최저 종가</th></tr></thead><tbody>${table}</tbody></table></div>` : ''}
    <ul class="board-menu">${menu}</ul>${missing.length ? `<p class="board-lead">${missing.join(', ')} 시세는 이번에 받지 못했어요. 10분 뒤 다시 받아요.</p>` : ''}`;
  if (rows.length) plot(body.querySelector('.board-plot'), rows);
}

// 선 끝의 이름표: 그 선을 그린 색연필
const trace = (s, x, y) => s.pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.date).toFixed(1)} ${y(p.rate).toFixed(1)}`).join('');
const crayon = (s, x, y, w) => `<g transform="translate(${x} ${y})"><path d="M0 0L15 -11V11Z" fill="#f3d9b5"/><path d="M0 0L6 -4.400V4.400Z" fill="${s.color}"/><path d="M15 -11H${w - 5}a5 5 0 0 1 5 5V6a5 5 0 0 1 -5 5H15Z" style="fill:color-mix(in srgb, ${s.color} 48%, #fff)"/><text class="end" x="${15 + (w - 15) / 2}" y="5" text-anchor="middle">${s.name}</text></g>`;

function plot(box, rows) {
  const W = width = box.clientWidth, H = box.clientHeight, small = W < 520;
  const L = 44, R = small ? 92 : 128, T = 14, B = 30;
  const dates = [...new Set(rows.flatMap((s) => s.pts.map((p) => p.date)))].sort();
  const t0 = time(dates[0]), t1 = time(dates.at(-1)), all = rows.flatMap((s) => s.pts.map((p) => p.rate));
  let lo = Math.min(0, ...all), hi = Math.max(0, ...all);
  const pad = (hi - lo || 1) * .06; lo -= pad; hi += pad;
  const x = (d) => L + (time(d) - t0) / (t1 - t0) * (W - L - R), y = (v) => T + (hi - v) / (hi - lo) * (H - T - B);
  const step = [1, 2, 5, 10, 20, 50, 100].find((s) => (hi - lo) / s <= 6) ?? 200;
  let grid = '';
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step)
    grid += `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="${v ? '#efe4d2' : '#b7a594'}"/><text x="${L - 8}" y="${y(v) + 4}" text-anchor="end">${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}%</text>`;
  const ticks = small ? 3 : 5;
  for (let i = 0; i < ticks; i++) { const d = dates[Math.round(i * (dates.length - 1) / (ticks - 1))]; grid += `<text x="${x(d)}" y="${H - 6}" text-anchor="middle">${md(d)}</text>`; }
  // 이름표가 겹치면 위아래로 벌리고 가는 선으로 선 끝과 잇는다
  const ends = rows.map((s) => ({ s, p: s.pts.at(-1), at: y(s.pts.at(-1).rate) })).sort((a, b) => a.at - b.at), gap = 27;
  ends.forEach((e, i) => { e.ly = Math.max(e.at, i ? ends[i - 1].ly + gap : T + 6); });
  for (let i = ends.length - 1, max = H - B; i >= 0; i--, max -= gap) ends[i].ly = Math.min(ends[i].ly, max);
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${grid}
    ${ends.map((e) => `<path d="M${x(e.p.date) + 6} ${e.at}L${W - R + 14} ${e.ly}" stroke="#cbb9a6" fill="none"/>`).join('')}
    ${rows.map((s) => `<path class="ln" pathLength="1" d="${trace(s, x, y)}" fill="none" stroke="${s.color}" stroke-opacity=".16" stroke-width="11" stroke-linejoin="round" stroke-linecap="round"/>`).join('')}
    <g filter="url(#board-pencil)">${rows.map((s) => `<path class="ln" pathLength="1" d="${trace(s, x, y)}" fill="none" stroke="${s.color}" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"/>`).join('')}</g>
    ${ends.map((e) => `<circle cx="${x(e.p.date)}" cy="${e.at}" r="5" fill="${e.s.color}" stroke="${PAPER}" stroke-width="2"/>${crayon(e.s, W - R + 14, e.ly, R - 14)}`).join('')}
    <g class="cross" visibility="hidden"><line y1="${T}" y2="${H - B}" stroke="#b7a594"/>${rows.map((s) => `<circle r="5" fill="${s.color}" stroke="${PAPER}" stroke-width="2"/>`).join('')}</g></svg><div class="board-tip" hidden></div>`;
  box.setAttribute('aria-label', `최근 30일 주가 비교 차트. ${rows.map((s) => `${s.name} ${n(s.pts.at(-1).rate)}%`).join(', ')}. 좌우 화살표로 날짜별 값을 볼 수 있어요.`);
  const cross = box.querySelector('.cross'), tip = box.querySelector('.board-tip');
  let at = null;
  const show = (i) => {
    at = i;
    cross.setAttribute('visibility', i == null ? 'hidden' : 'visible'); tip.hidden = i == null;
    if (i == null) return;
    at = Math.max(0, Math.min(dates.length - 1, i));
    const d = dates[at], X = x(d), line = cross.querySelector('line');
    line.setAttribute('x1', X); line.setAttribute('x2', X);
    const hits = rows.map((s, k) => {
      const p = s.pts.find((q) => q.date === d), c = cross.querySelectorAll('circle')[k];
      c.setAttribute('visibility', p ? 'inherit' : 'hidden');
      if (p) { c.setAttribute('cx', X); c.setAttribute('cy', y(p.rate)); }
      return { s, p };
    }).sort((a, b) => (b.p?.rate ?? -1e9) - (a.p?.rate ?? -1e9));
    tip.innerHTML = `<b>${md(d)}</b>${hits.map(({ s, p }) => `<br><i style="background:${s.color}"></i>${s.name} ${p ? `${p.rate > 0 ? '+' : p.rate < 0 ? '−' : ''}${n(Math.abs(p.rate))}% (${s.fmt(p.close)})` : '시세 없음'}`).join('')}`;
    tip.style.left = `${Math.max(0, X + 14 + tip.offsetWidth > W ? X - 14 - tip.offsetWidth : X + 14)}px`;
  };
  const point = (e) => { const px = e.clientX - box.getBoundingClientRect().left; show(dates.reduce((b, d, i) => Math.abs(x(d) - px) < Math.abs(x(dates[b]) - px) ? i : b, 0)); };
  box.onpointermove = point; box.onpointerdown = point;
  box.onpointerleave = () => show(null); box.onblur = () => show(null);
  box.onkeydown = (e) => { const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (s) { e.preventDefault(); show((at ?? dates.length) + s); } };
  if (!drawn) new IntersectionObserver((seen, o) => { if (seen[0].isIntersecting) { drawn = true; box.classList.add('board-draw'); o.disconnect(); } }, { threshold: .3 }).observe(box);
}

async function load() {
  try {
    const r = await fetch('/api/market'), data = await r.json();
    if (!r.ok) throw new Error(data.error);
    last = data; render(data);
  } catch (e) {
    if (last) return; // 이미 적힌 시세는 그대로 둔다
    note(e.message === 'no_python' ? 'yfinance가 설치되어 있지 않아요. stock-lab 폴더에 .venv를 만들고 requirements.txt를 설치한 뒤 서버를 다시 켜 주세요.' : '시세를 받지 못했어요. 인터넷 연결을 확인해 주세요. 10분 뒤 다시 받아요.');
  }
}
note('시세를 적고 있어요');
load();
setInterval(() => { if (!document.hidden) load(); }, 10 * 60_000);
addEventListener('resize', () => { const box = body.querySelector('.board-plot'); if (last && box && box.clientWidth !== width) render(last); });

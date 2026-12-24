// 배당 달력: 국내 5개, 미국 5개 회사의 최근 1년 배당. 날짜가 없으면 추정하지 않고 '일정 확인 불가'로 적는다
const body = document.getElementById('divi-body');
const UNKNOWN = '일정 확인 불가';
const SIDES = [
  { key: 'kr', name: '국내', money: (v) => `${v.toLocaleString('ko-KR')}원` },
  { key: 'us', name: '미국', money: (v) => `$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}` },
];
// 자료를 못 받았을 때 화면에 적는 이유
const REASON = {
  rate_limit: '야후 파이낸스가 요청이 너무 많다며 잠시 막았어요. 몇 분 뒤 새로고침해 주세요.',
  network: '야후 파이낸스에 연결하지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.',
  timeout: '야후 파이낸스의 답이 너무 늦어 멈췄어요. 잠시 뒤 새로고침해 주세요.',
  upstream: '야후 파이낸스가 배당 자료를 제대로 보내지 않았어요. 잠시 뒤 새로고침해 주세요.',
  no_python: '서버에 yfinance가 설치되어 있지 않아요. requirements.txt로 설치한 뒤 서버를 다시 켜 주세요.',
  script: '서버에서 배당 자료를 정리하다가 오류가 났어요. 서버 창의 오류 내용을 확인해 주세요.',
  old_server: '예전에 켜 둔 서버예요. 서버를 다시 켜면 배당 일정이 나와요.',
};
const EVENTS = [['exDate', '배당락'], ['payDate', '지급']];
const long = (iso) => `${+iso.slice(0, 4)}년 ${+iso.slice(5, 7)}월 ${+iso.slice(8)}일`;
const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
let data, month = today.slice(0, 7);

function el(tag, cls, ...kids) { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k) => k != null)); return e; }
const when = (iso) => (iso ? el('time', '', long(iso)) : el('span', 'none', UNKNOWN));
const move = (m, by) => { const d = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5) - 1 + by, 1)); return d.toISOString().slice(0, 7); };

function calendar(redraw) {
  const events = SIDES.flatMap((s) => data[s.key].flatMap((d) => EVENTS.filter(([k]) => d[k]).map(([k, label]) => ({ at: d[k], label, side: s, d }))));
  const months = [...new Set(events.map((e) => e.at.slice(0, 7)))].sort();
  const first = new Date(`${month}-01T00:00:00Z`), days = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  const nav = (text, label, to) => { const b = el('button', '', text); b.type = 'button'; b.setAttribute('aria-label', label); b.disabled = !to; b.onclick = () => { month = to; redraw(label); }; return b; };
  // 앞뒤 버튼은 일정이 있는 달(또는 이번 달)로 건너뛴다
  const stops = [...new Set([...months, today.slice(0, 7)])].sort();
  const prev = stops.filter((m) => m < month).at(-1), next = stops.find((m) => m > month);
  const head = el('div', 'divi-head', nav('‹', '이전 일정이 있는 달', prev), el('h3', '', `${+month.slice(0, 4)}년 ${+month.slice(5)}월`), nav('›', '다음 일정이 있는 달', next));
  const grid = el('table', 'divi-grid'), row = (cells) => el('tr', '', ...cells);
  grid.append(el('thead', '', row([...'일월화수목금토'].map((w) => { const th = el('th', '', w); th.scope = 'col'; return th; }))));
  const cells = [...Array(first.getUTCDay()).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);
  const tb = el('tbody');
  for (let i = 0; i < cells.length; i += 7) tb.append(row(cells.slice(i, i + 7).map((n) => {
    if (!n) return el('td');
    const iso = `${month}-${String(n).padStart(2, '0')}`, td = el('td', iso === today ? 'today' : '', el('span', 'num', String(n)));
    for (const e of events.filter((v) => v.at === iso)) { const c = el('span', `tag ${e.side.key}`, el('b', '', e.side.key === 'kr' ? e.d.name : e.d.code), ` ${e.label}`); c.title = `${e.side.name} ${e.d.name} ${e.label}일`; td.append(c); }
    return td;
  })));
  grid.append(tb);
  const has = events.some((e) => e.at.startsWith(month));
  return el('div', 'divi-cal', head, grid, has ? null : el('p', 'divi-empty', '이 달에는 확인된 배당 일정이 없어요.'));
}

function card(s, d) {
  const leaf = d.exDate
    ? el('div', 'leaf', el('span', '', `${+d.exDate.slice(0, 4)}.${+d.exDate.slice(5, 7)}월`), el('b', '', String(+d.exDate.slice(8))))
    : el('div', 'leaf off', el('span', '', '날짜'), el('b', '', '?'));
  leaf.setAttribute('aria-hidden', 'true');
  const fact = (k, v) => el('div', '', el('dt', '', k), el('dd', '', v));
  const none = (text) => el('span', 'none', text), why = d.error ?? d.calendarError;
  return el('li', '', leaf, el('div', 'info',
    el('div', 'who', el('h4', '', d.name), el('span', 'code', d.code)),
    el('dl', '',
      fact('1주당 배당금', d.total != null ? el('b', '', s.money(d.total)) : none('배당금 확인 불가')),
      d.total != null ? fact('', none(`최근 1년 ${d.times}번 합계`)) : null,
      fact('배당수익률', d.yield != null ? `${d.yield.toFixed(2)}%` : none('확인 불가')),
      fact('배당락일', when(d.exDate)), fact('배당 지급일', when(d.payDate))),
    why ? el('p', 'divi-note', `${d.error ? '배당 자료' : '지급일 자료'}를 받지 못했어요. ${REASON[why] ?? REASON.upstream}`) : null));
}
const side = (s) => el('section', `divi-side ${s.key}`, el('h3', '', `${s.name} 5개 회사`), el('p', 'as', `${long(data.asOf)}까지 1년 동안의 배당금`), el('ol', '', ...data[s.key].map((d) => card(s, d))));
function render(focus) {
  body.replaceChildren(calendar(render), el('div', 'divi-sides', ...SIDES.map(side)));
  if (typeof focus === 'string') { const b = body.querySelector(`[aria-label="${focus}"]`); (b?.disabled ? body.querySelector('.divi-head button:not(:disabled)') : b)?.focus(); }
}

body.replaceChildren(el('p', 'divi-wait', '배당 일정을 적고 있어요. 10초쯤 걸려요.'));
try {
  const r = await fetch('/api/dividends');
  data = await r.json().catch(() => ({}));
  // 예전에 켜 둔 서버는 다른 모양의 자료를 보낸다
  const why = data.error ?? (!r.ok ? 'upstream' : Array.isArray(data.kr) && Array.isArray(data.us) ? null : 'old_server');
  if (why) body.replaceChildren(el('p', 'divi-note', `배당 일정을 받지 못했어요. ${REASON[why] ?? REASON.upstream}`));
  else render();
} catch (e) { console.error(e); body.replaceChildren(el('p', 'divi-note', '배당 일정을 받지 못했어요. 서버가 꺼져 있거나 연결이 끊겼어요. 서버를 켜고 새로고침해 주세요.')); }

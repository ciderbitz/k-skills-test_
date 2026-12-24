// 종목 모자를 누를 때마다 그 회사의 최신 뉴스 3개를 보여준다. 기존 화면 코드와는 STOCKS만 함께 쓴다.
const list = document.getElementById('news-list'), title = document.getElementById('news-title');
const MUFFIN = '<svg viewBox="0 0 120 80" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="120" height="80" fill="#e9b56c"/><g fill="#54301f"><circle cx="32" cy="36" r="5"/><circle cx="54" cy="22" r="4"/><circle cx="66" cy="48" r="5"/><circle cx="88" cy="34" r="5"/><circle cx="44" cy="60" r="4"/><circle cx="84" cy="62" r="4"/></g></svg>';
let turn = 0, lastCode, page = 0;

function say(text, bad) {
  const p = document.createElement('p');
  p.className = `news-msg${bad ? ' bad' : ''}`; p.textContent = text;
  list.replaceChildren(p);
}
function when(iso) {
  if (!iso) return '';
  const d = new Date(iso), min = Math.floor((Date.now() - d) / 60000);
  if (min >= 0 && min < 60) return min < 1 ? '방금 전' : `${min}분 전`;
  if (min >= 60 && min < 1440) return `${Math.floor(min / 60)}시간 전`;
  return `KST ${d.toLocaleString('sv-SE', { timeZone: 'Asia/Seoul' }).slice(0, 16)}`;
}
function make(tag, cls, text) { const e = document.createElement(tag); e.className = cls; if (text) e.textContent = text; return e; }

async function show(code) {
  const my = ++turn, { name } = STOCKS.find((s) => s.code === code);
  page = code === lastCode ? page + 1 : 0; // 같은 모자를 또 누르면 다음 묶음
  lastCode = code;
  title.textContent = `${name} 최신 뉴스`;
  say('뉴스를 가져오고 있어요');
  let items;
  try {
    const r = await fetch(`/api/news/${code}`);
    if (my !== turn) return;
    if (r.status === 429) return say('뉴스 요청이 많아 잠시 쉬고 있어요. 1분쯤 뒤에 종목 버튼을 다시 눌러 주세요.', true);
    if (!r.ok) throw new Error(r.status);
    const { pages } = await r.json();
    if (my !== turn) return;
    page %= pages.length || 1;
    items = pages[page] ?? [];
  } catch {
    if (my === turn) say('지금은 뉴스를 가져올 수 없어요. 잠시 뒤 종목 버튼을 다시 눌러 주세요.', true);
    return;
  }
  if (my !== turn) return;
  if (!items.length) return say(`${name} 뉴스를 찾지 못했어요.`, true);
  const ol = document.createElement('ol'), tops = new Map();
  for (const n of items) {
    const li = document.createElement('li'), muffin = make('div', 'news-muffin'), top = make('div', 'news-top'), text = document.createElement('div'), a = make('a', '', n.title);
    top.innerHTML = MUFFIN; muffin.append(top); tops.set(n.link, top);
    a.href = n.link; a.target = '_blank'; a.rel = 'noopener noreferrer';
    text.append(a, make('p', 'news-sum', n.summary), make('p', 'news-meta', [new URL(n.link).hostname.replace(/^www\./, ''), when(n.at)].filter(Boolean).join(', ')));
    li.append(muffin, text); ol.append(li);
  }
  list.replaceChildren(ol);
  // 썸네일은 뒤이어 채운다. 없거나 막히면 초코칩 머핀으로 남긴다
  try {
    const found = await (await fetch(`/api/thumbs/${code}?page=${page}`)).json();
    if (my !== turn) return;
    for (const [link, src] of Object.entries(found)) {
      if (!src || !tops.has(link)) continue;
      const img = new Image();
      img.alt = ''; img.referrerPolicy = 'no-referrer';
      img.onload = () => { if (img.naturalWidth > 40) tops.get(link).replaceChildren(img); };
      img.src = src;
    }
  } catch { /* 초코칩 머핀 유지 */ }
}

document.querySelector('.hats').addEventListener('click', (e) => {
  const hat = e.target.closest('.hat');
  if (hat) show(hat.dataset.code);
});
show(document.querySelector('.hat[aria-pressed=true]').dataset.code);

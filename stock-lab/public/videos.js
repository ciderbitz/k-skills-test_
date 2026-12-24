// 종목 모자를 누르면 그 회사의 유튜브 영상을 보여준다. 재생은 유튜브 공식 iframe 플레이어로 한 번에 하나만 한다.
const list = document.getElementById('clips-list'), title = document.getElementById('clips-title');
const ERRORS = {
  no_key: '유튜브 API 키가 아직 없어요. .env에 YOUTUBE_API_KEY를 넣고 서버를 다시 켜 주세요.',
  key: '유튜브 API 키가 거부됐어요. 키와 YouTube Data API v3 사용 설정을 확인해 주세요.',
  quota: '유튜브 검색 사용량을 다 썼어요. 나중에 종목 버튼을 다시 눌러 주세요.',
};
let turn = 0, shown, playing;

function make(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
function link(href, text) { const a = make('a', '', text); a.href = href; a.target = '_blank'; a.rel = 'noopener'; return a; }
const watch = (id) => `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
// sp 값은 유튜브 검색 화면의 크리에이티브 커먼즈 필터
const search = (name) => link(`https://www.youtube.com/results?search_query=${encodeURIComponent(name)}&sp=EgIwAQ%3D%3D`, `유튜브에서 ${name} 영상 찾아보기`);

function say(text, bad, more) {
  const box = make('div', `clips-msg${bad ? ' bad' : ''}`);
  box.append(make('p', '', text));
  if (more) box.append(more);
  list.replaceChildren(box);
}

let api;
function loadApi() {
  api ??= new Promise((ok, no) => {
    const s = document.createElement('script'), timer = setTimeout(() => no(new Error('timeout')), 15_000);
    window.onYouTubeIframeAPIReady = () => { clearTimeout(timer); ok(window.YT); };
    s.onerror = () => { clearTimeout(timer); no(new Error('blocked')); };
    s.src = 'https://www.youtube.com/iframe_api';
    document.head.append(s);
  }).catch((e) => { api = null; throw e; });
  return api;
}

// 플레이어를 없애고 썸네일을 되돌린다
function stop() {
  const old = playing;
  playing = null;
  if (!old) return;
  old.player?.destroy();
  old.go.removeAttribute('aria-busy');
  old.frame.replaceChildren(old.go);
}
async function play(v, frame, go, warn) {
  if (playing?.go === go) return;
  stop();
  const me = playing = { frame, go };
  warn.hidden = true;
  go.setAttribute('aria-busy', 'true');
  const broken = () => {
    if (playing !== me) return;
    stop();
    warn.hidden = false;
  };
  try {
    const YT = await loadApi();
    if (playing !== me) return;
    const spot = document.createElement('div');
    frame.replaceChildren(spot);
    me.player = new YT.Player(spot, {
      videoId: v.id, width: '100%', height: '100%',
      playerVars: { autoplay: 1, playsinline: 1, rel: 0, origin: location.origin },
      events: { onError: broken, onReady: (e) => { if (playing === me) e.target.getIframe().focus({ preventScroll: true }); } },
    });
  } catch { broken(); }
}

function card(v) {
  const li = make('li', 'clip'), frame = make('div', 'clip-frame'), text = make('div', 'clip-text');
  const go = v.playable ? make('button', 'clip-go') : link(watch(v.id), '');
  go.className = 'clip-go';
  go.setAttribute('aria-label', v.playable ? `${v.title} 재생` : `${v.title} 유튜브에서 보기`);
  if (v.thumb) { const img = new Image(); img.alt = ''; img.src = v.thumb; go.append(img); }
  frame.append(go);
  text.append(make('h3', '', v.title), make('p', '', v.channel));
  if (v.playable) {
    const warn = make('p', 'bad', '여기서는 재생할 수 없는 영상이에요. 원본에서 봐 주세요.');
    warn.hidden = true; warn.setAttribute('role', 'status');
    go.type = 'button'; go.append(make('i'));
    go.onclick = () => play(v, frame, go, warn);
    text.append(warn);
  } else text.append(make('p', '', '설명란에 재사용 제한 문구가 있어 원본으로만 볼 수 있어요.'));
  text.append(link(watch(v.id), '유튜브 원본 보기'));
  li.append(frame, text);
  return li;
}

async function show(code) {
  if (code === shown) return; // 같은 모자는 다음 뉴스를 부르는 버튼이라, 보던 영상을 끊지 않는다
  shown = code;
  const my = ++turn, { name } = STOCKS.find((s) => s.code === code);
  stop();
  title.textContent = `${name} 관련 영상`;
  say('영상을 찾고 있어요');
  try {
    const r = await fetch(`/api/videos/${code}`), data = await r.json();
    if (my !== turn) return;
    if (!r.ok) throw new Error(data.error);
    if (!data.items.length) return say(`조건에 맞는 ${name} 영상을 찾지 못했어요.`, false, search(name));
    const ul = document.createElement('ul');
    ul.append(...data.items.map(card));
    list.replaceChildren(ul);
  } catch (e) {
    if (my !== turn) return;
    shown = null; // 같은 모자를 눌러 다시 시도할 수 있게
    say(ERRORS[e.message] ?? '지금은 영상을 가져올 수 없어요. 잠시 뒤 종목 버튼을 다시 눌러 주세요.', true, search(name));
  }
}

document.querySelector('.hats').addEventListener('click', (e) => {
  const hat = e.target.closest('.hat');
  if (hat) show(hat.dataset.code);
});
show(document.querySelector('.hat[aria-pressed=true]').dataset.code);

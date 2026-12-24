// 주가 화면 서버. 실행: node server.mjs  (Node 20.12 이상, 설치할 패키지 없음)
import http from 'node:http';
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

try { process.loadEnvFile(fileURLToPath(new URL('.env', import.meta.url))); } catch { /* 환경변수로 넣은 경우 */ }
const KEY = process.env.DATA_GO_KR_KEY;
const YT_KEY = process.env.YOUTUBE_API_KEY;
const OW_KEY = process.env.OPENWEATHER_API_KEY;
const PORT = Number(process.env.PORT) || 4224;
const CODES = new Set(['005930', '000660', '035420']);

const MEDIA = { '.mp4': 'video/mp4', '.jpg': 'image/jpeg' };

const FILES = {
  '/news.js': ['public/news.js', 'text/javascript'],
  '/news.css': ['public/news.css', 'text/css'],
  '/videos.js': ['public/videos.js', 'text/javascript'],
  '/videos.css': ['public/videos.css', 'text/css'],
  '/board.js': ['public/board.js', 'text/javascript'],
  '/board.css': ['public/board.css', 'text/css'],
  '/weather.js': ['public/weather.js', 'text/javascript'],
  '/weather.css': ['public/weather.css', 'text/css'],
  '/dividends.js': ['public/dividends.js', 'text/javascript'],
  '/dividends.css': ['public/dividends.css', 'text/css'],
  '/compare.js': ['public/compare.js', 'text/javascript'],
  '/compare.css': ['public/compare.css', 'text/css'],
  '/vendor/three.module.js': ['node_modules/three/build/three.module.js', 'text/javascript'],
  '/vendor/three.core.js': ['node_modules/three/build/three.core.js', 'text/javascript'],
  '/vendor/OrbitControls.js': ['node_modules/three/examples/jsm/controls/OrbitControls.js', 'text/javascript'],
};

const num = (v) => {
  const n = Number(String(v ?? '').replaceAll(',', '') || NaN);
  return Number.isFinite(n) ? n : null;
};

async function getJson(url) {
  const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return JSON.parse(await r.text());
}

// 같은 요청이 몰려도 원본 서버는 ttl마다 한 번만 부른다.
const cache = new Map();
function cached(key, ttl, load) {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < ttl) return hit.value;
  const value = load();
  cache.set(key, { at: Date.now(), value });
  value.catch(() => { if (cache.get(key)?.value === value) cache.delete(key); });
  return value;
}

const daily = (code) => cached(`daily:${code}`, 10 * 60_000, async () => {
  if (!KEY) throw new Error('DATA_GO_KR_KEY 없음');
  const q = new URLSearchParams({ serviceKey: KEY, numOfRows: '5', pageNo: '1', resultType: 'json', srtnCd: code });
  const { response } = await getJson(`https://apis.data.go.kr/1160100/GetStockSecuritiesInfoService_V3/getStockPriceInfo_V3?${q}`);
  if (response?.header?.resultCode !== '00') throw new Error(`결과코드 ${response?.header?.resultCode}`);
  const items = [response.body?.items?.item ?? []].flat();
  const days = items.map((d) => ({
    date: d.basDt, close: num(d.clpr), change: num(d.vs), rate: num(d.fltRt),
    open: num(d.mkp), high: num(d.hipr), low: num(d.lopr), volume: num(d.trqu),
  })).sort((a, b) => a.date.localeCompare(b.date));
  if (!days.length) throw Object.assign(new Error('없는 종목코드'), { status: 404 });
  return { name: items[0].itmsNm, days };
});

// 네이버 증권 화면이 쓰는 비공식 주소라 예고 없이 바뀔 수 있다.
const quote = (code) => cached(`quote:${code}`, 5000, async () => {
  const q = (await getJson(`https://polling.finance.naver.com/api/realtime/domestic/stock/${code}`)).datas?.[0];
  const price = num(q?.closePrice);
  if (price === null) throw new Error('현재가가 비어 있음');
  return {
    price, change: num(q.compareToPreviousClosePrice), rate: num(q.fluctuationsRatio),
    open: num(q.openPrice), high: num(q.highPrice), low: num(q.lowPrice),
    volume: num(q.accumulatedTradingVolume), isOpen: q.marketStatus === 'OPEN', tradedAt: q.localTradedAt,
  };
});
const minutes = (code) => cached(`min:${code}`, 30_000, async () =>
  (await getJson(`https://api.stock.naver.com/chart/domestic/item/${code}/minute`))
    .map((m) => ({ at: m.localDateTime, price: m.currentPrice })));

const live = async (code) => {
  const [q, points] = await Promise.all([quote(code), minutes(code)]);
  return { ...q, points };
};

// 뉴스: naver-news-search 스킬의 프록시. 실패해도 자동으로 다시 부르지 않고, 결과는 메모리에 1분만 둔다.
const NEWS_BASE = process.env.KSKILL_PROXY_BASE_URL || 'https://k-skill-proxy.nomadamas.org';
const NEWS = { '005930': ['삼성전자', /삼성전자|삼전/], '000660': ['SK하이닉스', /하이닉스/], '035420': ['네이버', /네이버|NAVER/i] };
const webUrl = (v, base) => { try { const u = new URL(v, base); return /^https?:$/.test(u.protocol) ? u.href : null; } catch { return null; } };
let newsBlockedUntil = 0;
const news = (code) => cached(`news:${code}`, 60_000, async () => {
  if (Date.now() < newsBlockedUntil) throw Object.assign(new Error('뉴스 호출 제한 대기 중'), { status: 429 });
  const [q, about] = NEWS[code];
  const r = await fetch(`${NEWS_BASE}/v1/naver-news/search?${new URLSearchParams({ q, display: '100', sort: 'date' })}`, { signal: AbortSignal.timeout(12000) });
  if (r.status === 429) {
    newsBlockedUntil = Date.now() + (Number(r.headers.get('retry-after')) || 60) * 1000;
    throw Object.assign(new Error('뉴스 호출 제한'), { status: 429 });
  }
  if (!r.ok) throw new Error(`뉴스 HTTP ${r.status}`);
  const seen = new Set(), all = [];
  for (const it of (await r.json()).items ?? []) {
    const link = webUrl(it.original_link) ?? webUrl(it.link), key = it.title.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 14);
    if (!link || seen.has(key) || seen.has(link)) continue;
    seen.add(key).add(link);
    all.push({ title: it.title, summary: it.description, link, at: it.pub_date_iso });
  }
  // 회사 이름이 스치듯 나온 기사보다 제목에 나온 기사를 앞에 두고, 3개씩 최대 3묶음을 준다. 묶음 안은 최신순
  const picked = [...all.filter((n) => about.test(n.title)), ...all.filter((n) => !about.test(n.title))].slice(0, 9);
  const pages = [0, 3, 6].map((i) => picked.slice(i, i + 3).sort((a, b) => (b.at ?? '').localeCompare(a.at ?? ''))).filter((p) => p.length);
  return { pages };
});
// 썸네일: 기사 페이지의 <head>까지만 읽어 언론사가 공유용으로 지정한 이미지 주소만 얻는다. 본문과 이미지는 저장하지 않는다.
async function thumb(link) {
  const { hostname } = new URL(link);
  if (!/[a-z]$/i.test(hostname) || !hostname.includes('.') || /\.(local|internal)$/i.test(hostname)) return null;
  const r = await fetch(link, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; stock-lab link preview)' }, signal: AbortSignal.timeout(6000) });
  if (!r.ok || !/html/.test(r.headers.get('content-type') ?? '')) { await r.body?.cancel(); return null; }
  let html = '';
  for await (const chunk of r.body) {
    html += Buffer.from(chunk).toString('latin1');
    if (/<\/head>/i.test(html) || html.length > 400_000) break;
  }
  const tag = html.match(/<meta[^>]+(?:property|name)\s*=\s*["']?og:image["'\s][^>]*>/i)?.[0];
  const src = tag?.match(/content\s*=\s*(?:"([^"]+)"|'([^']+)')/i);
  const url = src && webUrl((src[1] ?? src[2]).trim().replaceAll('&amp;', '&'), r.url);
  return url && !/default|no_?image|logo/i.test(url) ? url : null; // 기사와 무관한 기본 그림은 뺀다
}
const thumbs = (code, page) => cached(`thumbs:${code}:${page}`, 60_000, async () => {
  const items = (await news(code)).pages[page] ?? [];
  const found = await Promise.all(items.map((n) => thumb(n.link).catch(() => null)));
  return Object.fromEntries(items.map((n, i) => [n.link, found[i]]));
});

// 유튜브: 검색과 이용 조건 확인만 한다. 영상은 내려받지 않는다. 키는 헤더로만 보내 주소, 로그, 응답에 남지 않게 한다.
const fail = (reason, status, message) => Object.assign(new Error(message), { reason, status });
let ytBlockedUntil = 0;
async function youtube(path, params) {
  const r = await fetch(`https://www.googleapis.com/youtube/v3/${path}?${new URLSearchParams(params)}`, { headers: { 'X-Goog-Api-Key': YT_KEY }, signal: AbortSignal.timeout(12000) });
  const body = await r.json().catch(() => null);
  if (r.ok && body) return body.items ?? [];
  const why = [body?.error?.errors?.[0]?.reason, ...(body?.error?.details ?? []).map((d) => d.reason)].filter(Boolean).join(' ');
  if (r.status === 429 || /quota|limitExceeded/i.test(why)) {
    ytBlockedUntil = Date.now() + 10 * 60_000;
    throw fail('quota', 429, `유튜브 사용량 초과 ${why}`);
  }
  if (/API_?KEY|keyInvalid|accessNotConfigured|SERVICE_DISABLED/i.test(why)) throw fail('key', 502, `유튜브 API 키 거부 ${why}`);
  throw fail('upstream', 502, `유튜브 HTTP ${r.status} ${why}`);
}
// CC 표시와 달리 설명란에서 재사용을 막은 영상은 화면에서 재생하지 않고 원본 링크만 준다
const NO_REUSE = /(무단|불법)\s*(전재|복제|배포|재배포|사용|도용)|(재업로드|재배포|2차\s*(가공|편집|창작)|상업적\s*(이용|사용)).{0,10}(금지|불가|금합니다)|all rights reserved|non-?commercial|do not (re-?upload|reuse|copy|redistribute)|no re-?upload/i;
// 회사 이름만으로 찾으면 매매 권유 영상이 대부분이라 회사 소식 쪽으로 좁힌다
const VIDEO_Q = { '005930': '삼성전자 반도체 기술', '000660': 'SK하이닉스 뉴스', '035420': '네이버 뉴스 AI -블로그 -면접 -네이버페이' };
// 매매를 부추기는 영상은 제목과 채널명으로 걸러낸다
const TOUTING = /주가\s*(전망|예측)|급등|폭등|급락|폭락|이\s*가격|목표가|매수|매도|타점|상한가|손절|익절|물타기|몰빵|추천주|(종목|주식)\s*추천|수혜주|관련주|속보\s*떴|놀라지\s*마|대응법|긴급|(파|사|파시|사시|팔|담으)세요|팔지\s*마/;
function allowedHere({ snippet, status, contentDetails: c }) {
  const region = c?.regionRestriction;
  return status?.license === 'creativeCommon' && status.embeddable === true && status.privacyStatus === 'public' && status.uploadStatus === 'processed'
    && snippet.liveBroadcastContent === 'none' && c?.contentRating?.ytRating !== 'ytAgeRestricted'
    && !region?.blocked?.includes('KR') && (!region?.allowed || region.allowed.includes('KR'));
}
// 검색 한 번이 하루 사용량을 크게 쓰므로 결과를 3시간 둔다
const videos = (code) => cached(`videos:${code}`, 3 * 60 * 60_000, async () => {
  if (!YT_KEY) throw fail('no_key', 503, 'YOUTUBE_API_KEY 없음');
  if (Date.now() < ytBlockedUntil) throw fail('quota', 429, '유튜브 사용량 초과로 대기 중');
  const about = NEWS[code][1];
  const found = await youtube('search', { part: 'id', q: VIDEO_Q[code], type: 'video', videoLicense: 'creativeCommon', videoEmbeddable: 'true', videoSyndicated: 'true', regionCode: 'KR', relevanceLanguage: 'ko', maxResults: '50' });
  const ids = found.map((v) => v.id?.videoId).filter(Boolean);
  if (!ids.length) return { items: [] };
  // 검색 조건만 믿지 않고 영상마다 라이선스, 퍼가기, 공개 상태를 다시 확인한다
  const items = (await youtube('videos', { part: 'snippet,status,contentDetails', id: ids.join(','), maxResults: '50' }))
    .filter((v) => allowedHere(v) && about.test(v.snippet.title) && !TOUTING.test(`${v.snippet.title} ${v.snippet.channelTitle}`))
    .map(({ id, snippet: s }) => ({
      id, title: s.title, channel: s.channelTitle, playable: !NO_REUSE.test(s.description ?? ''),
      thumb: (s.thumbnails?.maxres ?? s.thumbnails?.medium ?? s.thumbnails?.default)?.url ?? null,
    }));
  return { items: [...items.filter((v) => v.playable), ...items.filter((v) => !v.playable)].slice(0, 3) };
});

// 시세판: market.py가 yfinance(야후 파이낸스)로 받은 최근 30일 종가. 10분에 한 번만 실행한다
const PYTHON = ['.venv/Scripts/python.exe', '.venv/bin/python'].map((p) => fileURLToPath(new URL(p, import.meta.url))).find((p) => existsSync(p));
const market = () => cached('market', 10 * 60_000, () => new Promise((ok, no) => {
  if (!PYTHON) return no(fail('no_python', 503, '.venv 없음'));
  execFile(PYTHON, [fileURLToPath(new URL('market.py', import.meta.url))], { timeout: 45_000, windowsHide: true, maxBuffer: 4e6 }, (e, out, err) => {
    if (e) return no(fail('upstream', 502, `market.py 실패 ${err.trim().split('\n').at(-1)}`));
    try { ok({ at: new Date().toISOString(), series: JSON.parse(out.trim().split('\n').at(-1)) }); } catch { no(fail('upstream', 502, 'market.py 출력 오류')); }
  });
}));

// 배당 달력: 정해진 10개 회사만 dividends.py(yfinance)로 조회한다
const dividends = () => cached('dividends', 30 * 60_000, () => new Promise((ok, no) => {
  if (!PYTHON) return no(fail('no_python', 503, '.venv 없음'));
  execFile(PYTHON, [fileURLToPath(new URL('dividends.py', import.meta.url))], { timeout: 60_000, windowsHide: true, maxBuffer: 4e6, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } }, (e, out, err) => {
    if (err.trim()) console.error(`[dividends] ${err.trim()}`);
    if (e) return no(fail(e.killed ? 'timeout' : 'script', 502, 'dividends.py 실패'));
    try {
      const d = JSON.parse(out.trim().split('\n').at(-1));
      // 못 받은 회사가 있으면 1분 뒤부터 다시 조회한다
      if ([...d.kr, ...d.us].some((c) => c.error || c.calendarError)) setTimeout(() => cache.delete('dividends'), 60_000).unref();
      ok(d);
    } catch { no(fail('script', 502, 'dividends.py 출력 오류')); }
  });
}));

// 날씨: OpenWeatherMap은 키를 주소로만 받으므로, 오류에 주소를 남기지 않고 상태 코드만 적는다
async function openWeather(path, params) {
  const r = await fetch(`https://api.openweathermap.org/${path}?${new URLSearchParams({ ...params, appid: OW_KEY })}`, { signal: AbortSignal.timeout(12000) }).catch(() => { throw fail('upstream', 502, '날씨 서버에 연결하지 못함'); });
  if (r.status === 401) throw fail('key', 502, '날씨 API 키 거부 (401)');
  if (!r.ok) throw fail('upstream', 502, `날씨 HTTP ${r.status}`);
  return r.json();
}
const SKY = { 800: '맑음', 801: '구름 조금', 802: '구름 많음', 803: '구름 많음', 804: '흐림', 511: '어는 비', 611: '진눈깨비', 612: '진눈깨비', 613: '진눈깨비', 615: '비와 눈', 616: '비와 눈', 731: '모래바람', 751: '모래바람', 761: '먼지', 762: '화산재', 771: '돌풍', 781: '회오리바람' };
function sky(id, night) {
  const kind = Math.floor(id / 100), scene = { 2: 'storm', 3: 'rain', 5: 'rain', 6: 'snow', 7: 'mist' }[kind] ?? (id <= 801 ? (night ? 'night' : 'sun') : 'cloud');
  return { scene, label: SKY[id] ?? { 2: '천둥번개', 3: '이슬비', 5: '비', 6: '눈', 7: '안개' }[kind] ?? '흐림' };
}
const weather = (lat, lon) => cached(`weather:${lat},${lon}`, 10 * 60_000, async () => {
  if (!OW_KEY) throw fail('no_key', 503, 'OPENWEATHER_API_KEY 없음');
  const [w, where] = await Promise.all([
    openWeather('data/2.5/weather', { lat, lon, units: 'metric', lang: 'kr' }),
    openWeather('geo/1.0/reverse', { lat, lon, limit: '1' }).catch(() => []),
  ]);
  return {
    ...sky(w.weather[0].id, w.weather[0].icon.endsWith('n')), place: where[0]?.local_names?.ko ?? where[0]?.name ?? (w.name || '현재 위치'),
    temp: Math.round(w.main.temp) + 0, feels: Math.round(w.main.feels_like) + 0, humidity: w.main.humidity, wind: Math.round(w.wind.speed * 10) / 10,
  };
});

// 영상은 브라우저가 나눠서 요청하므로(Range) 206 응답이 필요하다. 특히 Safari.
async function sendMedia(req, res, file, type) {
  let data;
  try { data = await readFile(new URL(`public/${file}`, import.meta.url)); } catch { res.writeHead(404); return res.end(); }
  const head = { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Cache-Control': 'max-age=300' };
  const [, a, b] = req.headers.range?.match(/^bytes=(\d*)-(\d*)$/) ?? [];
  if (!a && !b) { res.writeHead(200, { ...head, 'Content-Length': data.length }); return res.end(data); }
  const start = a ? +a : Math.max(0, data.length - +b);
  const end = a && b ? Math.min(+b, data.length - 1) : data.length - 1;
  if (start > end) { res.writeHead(416, { 'Content-Range': `bytes */${data.length}` }); return res.end(); }
  res.writeHead(206, { ...head, 'Content-Range': `bytes ${start}-${end}/${data.length}`, 'Content-Length': end - start + 1 });
  res.end(data.subarray(start, end + 1));
}

http.createServer(async (req, res) => {
  const send = (status, type, body) => {
    res.writeHead(status, { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'no-store' });
    res.end(body);
  };
  const { pathname, searchParams } = new URL(req.url, 'http://localhost');
  if (pathname === '/') return send(200, 'text/html', await readFile(new URL('public/index.html', import.meta.url)));
  const [, file, ext] = pathname.match(/^\/(garland-(?:wide|narrow)(\.mp4|\.jpg))$/) ?? [];
  if (file) return sendMedia(req, res, file, MEDIA[ext]);
  if (Object.hasOwn(FILES, pathname)) {
    try { return send(200, FILES[pathname][1], await readFile(new URL(FILES[pathname][0], import.meta.url))); }
    catch { return send(404, 'text/plain', 'npm install 필요'); }
  }
  if (pathname === '/api/weather') {
    const [lat, lon] = ['lat', 'lon'].map((k) => (/^-?\d{1,3}(\.\d+)?$/.test(searchParams.get(k) ?? '') ? Math.round(searchParams.get(k) * 100) / 100 : NaN));
    if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return send(400, 'application/json', '{"error":"bad location"}');
    try { return send(200, 'application/json', JSON.stringify(await weather(lat, lon))); }
    catch (e) { console.error(`[weather] ${e.message}`); return send(e.status ?? 502, 'application/json', JSON.stringify({ error: e.reason ?? 'upstream' })); }
  }
  if (pathname === '/api/dividends') {
    try { return send(200, 'application/json', JSON.stringify(await dividends())); }
    catch (e) { console.error(`[dividends] ${e.message}`); return send(e.status ?? 502, 'application/json', JSON.stringify({ error: e.reason ?? 'upstream' })); }
  }
  if (pathname === '/api/market') {
    try { return send(200, 'application/json', JSON.stringify(await market())); }
    catch (e) { console.error(`[market] ${e.message}`); return send(e.status ?? 502, 'application/json', JSON.stringify({ error: e.reason ?? 'upstream' })); }
  }
  const [, kind, code] = pathname.match(/^\/api\/(daily|live|news|thumbs|videos)\/(\d{6})$/) ?? [];
  if (!kind || (kind !== 'daily' && !CODES.has(code))) return send(404, 'application/json', '{"error":"not found"}');
  try {
    send(200, 'application/json', JSON.stringify(await { daily, live, news, thumbs, videos }[kind](code, Math.min(2, Math.max(0, Math.trunc(Number(searchParams.get('page'))) || 0)))));
  } catch (e) {
    console.error(`[${kind} ${code}] ${e.message}`);
    send(e.status ?? 502, 'application/json', e.status === 404 ? '{"error":"not found"}' : JSON.stringify({ error: e.reason ?? 'upstream' }));
  }
}).listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${PORT}`));

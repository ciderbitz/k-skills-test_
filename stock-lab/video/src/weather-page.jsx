import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Player } from '@remotion/player';
import { LOOP, Weather } from './Weather.jsx';

// 페이지 맨 위 날씨 영상. 브라우저 위치를 구해 서버(/api/weather)에 묻는다. 키는 서버에만 있다.
const SEOUL = { lat: 37.57, lon: 126.98 };
const ERRORS = {
  no_key: '날씨 API 키가 없어요. .env에 OPENWEATHER_API_KEY를 넣고 서버를 다시 켜 주세요.',
  key: 'OpenWeatherMap이 API 키를 아직 받아 주지 않아요. 키를 확인해 주세요. 10분마다 다시 물어볼게요.',
};
const locate = () => new Promise((ok, no) => {
  if (!navigator.geolocation) return no(new Error('unsupported'));
  // 날씨에는 1km 정도면 충분해서 소수 둘째 자리까지만 보낸다
  navigator.geolocation.getCurrentPosition(({ coords: c }) => ok({ lat: +c.latitude.toFixed(2), lon: +c.longitude.toFixed(2) }), no, { timeout: 10_000, maximumAge: 10 * 60_000 });
});
const useMedia = (q) => {
  const [on, set] = useState(() => matchMedia(q).matches);
  useEffect(() => { const m = matchMedia(q), h = () => set(m.matches); m.addEventListener('change', h); return () => m.removeEventListener('change', h); }, [q]);
  return on;
};

function App() {
  const narrow = useMedia('(max-width: 600px)'), still = useMedia('(prefers-reduced-motion: reduce)');
  const [view, setView] = useState({ message: '계신 곳의 날씨를 찾고 있어요' }), [away, setAway] = useState(false);
  const player = useRef(null), box = useRef(null);

  const load = useCallback(async () => {
    let at = SEOUL, mine = true;
    try { at = await locate(); } catch { mine = false; }
    setAway(!mine);
    try {
      const r = await fetch(`/api/weather?lat=${at.lat}&lon=${at.lon}`), d = await r.json();
      if (!r.ok) throw new Error(d.error);
      setView({ scene: d.scene, place: d.place, temp: d.temp, label: d.label, facts: [['체감', `${d.feels}°`], ['습도', `${d.humidity}%`], ['바람', `${d.wind}m/s`]] });
    } catch (e) {
      setView((v) => v.place ? v : { message: ERRORS[e.message] ?? '날씨를 받지 못했어요. 인터넷 연결을 확인해 주세요. 10분마다 다시 물어볼게요.' });
    }
  }, []);
  useEffect(() => { load(); const t = setInterval(() => { if (!document.hidden) load(); }, 10 * 60_000); return () => clearInterval(t); }, [load]);
  // 화면에 보일 때만 움직인다
  useEffect(() => {
    if (still) { player.current?.pause(); return; }
    const o = new IntersectionObserver(([e]) => (e.isIntersecting ? player.current?.play() : player.current?.pause()));
    o.observe(box.current);
    return () => o.disconnect();
  }, [still, narrow]);

  const text = view.message ?? `${view.place} ${view.temp}도, ${view.label}. ${view.facts.map(([k, v]) => `${k} ${v}`).join(', ')}`;
  return (
    <div ref={box}>
      <p className="sky-read" role="status">{text}</p>
      <div aria-hidden="true">
        <Player key={narrow ? 'n' : 'w'} ref={player} component={Weather} inputProps={view} durationInFrames={LOOP} fps={30}
          compositionWidth={narrow ? 800 : 1920} compositionHeight={narrow ? 600 : 420} style={{ width: '100%' }} loop initialFrame={30} numberOfSharedAudioTags={0} initiallyMuted />
      </div>
      {away && <div className="sky-ask"><span>현재 위치를 알 수 없어 서울을 기준으로 해요.</span><button type="button" onClick={load}>내 위치로 보기</button></div>}
    </div>
  );
}
createRoot(document.getElementById('sky')).render(<App />);

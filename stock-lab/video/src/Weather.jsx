import React from 'react';
import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { CASTS } from './WeatherFriends.jsx';

// 날씨 영상. 페이지의 Remotion Player가 실제 날씨를 넣어 재생한다. 모든 움직임은 LOOP에 맞춰 이어진다.
export const LOOP = 360;
const TAU = Math.PI * 2;
// sky: 위, 아래 하늘색 / glow: 유리 뒤로 비칠 빛 / dark: 어두운 하늘이라 흰 글씨를 쓴다
const SCENES = {
  sun: { sky: ['#3fa2e8', '#bfe6fb'], glow: ['#ffd65a', '#ffffff', '#7fd0ff'], hill: ['#8fcf7c', '#6bb868'] },
  night: { sky: ['#101c46', '#3d5596'], glow: ['#f3dc8c', '#6f8fe0', '#27408c'], hill: ['#2c4a63', '#1f3850'], dark: true },
  cloud: { sky: ['#7d9db8', '#d3e0e8'], glow: ['#ffffff', '#ffe9b8', '#a9c5da'], hill: ['#93b893', '#769f7c'] },
  rain: { sky: ['#2f5270', '#7fa3b8'], glow: ['#9ad0ee', '#4f86ad', '#c5dde8'], hill: ['#4b7a70', '#3a655e'], dark: true },
  snow: { sky: ['#6f9cc9', '#dcebf7'], glow: ['#ffffff', '#ffd9d0', '#b4d6f2'], hill: ['#ffffff', '#e3eef7'] },
  storm: { sky: ['#232a48', '#5d6688'], glow: ['#ffd84d', '#7a83c4', '#39426e'], hill: ['#39505a', '#2b3f49'], dark: true },
  mist: { sky: ['#93a7ab', '#dde5e3'], glow: ['#ffffff', '#f5ecd4', '#b5c8c8'], hill: ['#a9bdae', '#8fa797'] },
};

const Particles = ({ scene, W, H, f }) => {
  if (scene === 'night') return Array.from({ length: Math.round(W / 45) }, (_, i) => (
    <circle key={i} cx={random(`sx${i}`) * W} cy={random(`sy${i}`) * H * .6} r={1.5 + random(`sr${i}`) * 2.5} fill="#fff8dc" opacity={.55 + .4 * Math.sin(TAU * (f / LOOP * 3 + random(`sp${i}`)))} />
  ));
  const rainy = scene === 'rain' || scene === 'storm';
  if (!rainy && scene !== 'snow') return null;
  return Array.from({ length: Math.round(W / (rainy ? 22 : 26)) }, (_, i) => {
    const laps = rainy ? 9 + Math.floor(random(`l${i}`) * 4) : 1 + Math.floor(random(`l${i}`) * 2);
    const t = (f / LOOP * laps + random(`t${i}`)) % 1, y = -40 + t * (H + 80), x = random(`x${i}`) * (W + 80);
    return rainy
      ? <path key={i} d={`M${x - t * 60} ${y}l-6 28`} stroke="#dff2ff" strokeWidth={3} strokeLinecap="round" opacity={.55} />
      : <circle key={i} cx={x + 24 * Math.sin(TAU * (t * 2 + i))} cy={y} r={3 + random(`r${i}`) * 6} fill="#fff" opacity={.9} />;
  });
};

// 땅 위를 오가는 캐릭터. 끝에서는 몸을 돌려 되돌아온다
const Walker = ({ Body, from, to, phase, size, y, f, i }) => {
  const a = TAU * (f / LOOP + phase), x = (from + to) / 2 + (to - from) / 2 * Math.cos(a);
  const turn = Math.max(-1, Math.min(1, -Math.sin(a) * 16)), pace = Math.min(1, Math.abs(Math.sin(a)) * 3);
  const step = Math.sin(TAU * (f / LOOP * 16 + i * .3)), hop = Math.abs(step) * 9 * pace;
  const flip = Math.abs(turn) < .4 ? .4 * (turn < 0 ? -1 : 1) : turn;
  const blink = (f + i * 41) % 90 < 4 ? .1 : 1;
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <ellipse rx={44} ry={7} fill="#12303a" opacity={.18} />
      <g transform={`scale(${flip} 1)`}>
        <Body step={step * pace} hop={hop} blink={blink} t={f / LOOP} />
      </g>
    </g>
  );
};

const Glass = ({ dark, style, children }) => (
  <div style={{
    position: 'absolute', boxSizing: 'border-box', borderRadius: 40, padding: '30px 42px',
    color: dark ? '#fff' : '#12304a',
    background: dark ? 'linear-gradient(135deg, rgba(14,28,56,.46), rgba(14,28,56,.26))' : 'linear-gradient(135deg, rgba(255,255,255,.62), rgba(255,255,255,.34))',
    backdropFilter: 'blur(18px) saturate(1.5)', WebkitBackdropFilter: 'blur(18px) saturate(1.5)',
    border: `2px solid rgba(255,255,255,${dark ? .34 : .75})`,
    boxShadow: 'inset 0 2px 0 rgba(255,255,255,.45), 0 18px 44px rgba(12,34,60,.22)', ...style,
  }}>{children}</div>
);

export const Weather = ({ scene = 'cloud', place = '', temp = null, label = '', facts = [], message = '' }) => {
  const f = useCurrentFrame(), { width: W, height: H } = useVideoConfig();
  const s = SCENES[scene] ?? SCENES.cloud, wide = W > 1000, ground = H - 44, a = TAU * f / LOOP;
  const cast = CASTS[scene] ?? CASTS.cloud;
  const paths = wide
    ? [[1130, 1800, .08, 1.12], [120, 1500, .42, .95], [560, 1780, .74, .82]]
    : [[330, 720, .08, 1.05], [80, 560, .42, .9], [150, 700, .74, .78]];
  const glows = wide ? [[1560, 110, 210], [330, 250, 230], [960, 330, 200]] : [[640, 110, 170], [130, 260, 190], [480, 440, 170]];
  const flash = scene === 'storm' ? Math.max(0, 1 - Math.abs(f - 200) / 14) * .28 : 0; // 한 바퀴에 한 번만 은은하게
  const jua = { fontFamily: 'Jua, "Malgun Gothic", sans-serif' }, plain = { fontFamily: '"Gowun Dodum", "Malgun Gothic", sans-serif' };
  return (
    <AbsoluteFill style={{ background: `linear-gradient(${s.sky[0]}, ${s.sky[1]})`, overflow: 'hidden' }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute' }}>
        <defs>{s.glow.map((c, i) => <radialGradient key={i} id={`wg${i}`}><stop offset="0" stopColor={c} /><stop offset=".45" stopColor={c} stopOpacity=".65" /><stop offset="1" stopColor={c} stopOpacity="0" /></radialGradient>)}</defs>
        {glows.map(([x, y, r], i) => <circle key={i} cx={x + 40 * Math.cos(a + i * 2)} cy={y + 18 * Math.sin(a + i * 2)} r={r} fill={`url(#wg${i})`} />)}
        {scene !== 'snow' && <Particles {...{ scene, W, H, f }} />}
        <path d={`M0 ${H - 92}Q${W * .22} ${H - 150} ${W * .5} ${H - 96}T${W} ${H - 112}V${H}H0Z`} fill={s.hill[0]} />
        <path d={`M0 ${H - 56}Q${W * .3} ${H - 84} ${W * .6} ${H - 58}T${W} ${H - 66}V${H}H0Z`} fill={s.hill[1]} />
        {[1, 2, 0].map((i) => { const [from, to, phase, size] = paths[i]; return <Walker key={i} Body={cast[i]} {...{ from, to, phase, size, f, i }} y={ground - (i ? 10 : 0)} />; })}
        {scene === 'snow' && <Particles {...{ scene, W, H, f }} />}
        {flash > 0 && <rect width={W} height={H} fill="#fff6cf" opacity={flash} />}
      </svg>
      {message
        ? <Glass dark={s.dark} style={wide ? { left: 80, top: 62, width: 820 } : { left: 32, right: 32, top: 36 }}><div style={{ ...jua, fontSize: wide ? 44 : 42, lineHeight: 1.35, wordBreak: 'keep-all' }}>{message}</div></Glass>
        : <>
          <Glass dark={s.dark} style={wide ? { left: 80, top: 48, width: 560, height: 258 } : { left: 32, right: 32, top: 32, height: 212 }}>
            <div style={{ ...plain, fontSize: 36, lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{place}</div>
            <div style={{ ...jua, display: 'flex', alignItems: 'baseline', gap: 26, whiteSpace: 'nowrap' }}>
              <span style={{ fontSize: wide ? 136 : 112, lineHeight: 1.1 }}>{temp}°</span><span style={{ fontSize: 50 }}>{label}</span>
            </div>
          </Glass>
          <Glass dark={s.dark} style={wide ? { left: 668, top: 48, width: 400, height: 258, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' } : { left: 32, right: 32, top: 260, height: 122, padding: '18px 36px', display: 'flex', justifyContent: 'space-between' }}>
            {facts.map(([k, v]) => <div key={k} style={{ display: 'flex', flexDirection: wide ? 'row' : 'column', justifyContent: 'space-between', alignItems: wide ? 'baseline' : 'flex-start', whiteSpace: 'nowrap' }}>
              <span style={{ ...plain, fontSize: 32, lineHeight: 1.2 }}>{k}</span><span style={{ ...jua, fontSize: 42, lineHeight: 1.2 }}>{v}</span></div>)}
          </Glass>
        </>}
    </AbsoluteFill>
  );
};

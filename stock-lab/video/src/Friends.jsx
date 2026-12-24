import React from 'react';
import { interpolate } from 'remotion';
import { NAVER, SAMSUNG, SKHYNIX } from './logos.js';

// 로고를 아이싱으로 얹은 쿠키 캐릭터. 원점은 발밑 가운데
const DOUGH = '#e9b56c', CRUST = '#c98f4e', CHOCO = '#54301f', CREAM = '#fff4dc';
const KINDS = [
  { icing: <ellipse cy={-39} rx={45} ry={19} fill="#1428a0" />,
    logo: <path d={SAMSUNG} fill="#fff" transform="translate(-38.4 -77.4) scale(3.2)" />, cup: '#1428a0' },
  { icing: <rect x={-42} y={-62} width={84} height={46} rx={22} fill="#fffdf6" />,
    logo: <g transform="translate(-33.500 -57) scale(2.35)"><g transform={`translate(${SKHYNIX.x} ${SKHYNIX.y})`}>{SKHYNIX.paths.map(([c, d], i) => <path key={i} d={d} fill={c} />)}</g></g>, cup: '#f47725' },
  { icing: <rect x={-24} y={-62} width={48} height={46} rx={13} fill="#03c75a" />,
    logo: <path d={NAVER} fill="#fff" transform="translate(-14.400 -53.400) scale(1.2)" />, cup: '#03a94c' },
];
const CHIPS = [[-41, -72, 4], [40, -78, 4.5], [-46, -48, 3.5], [46, -50, 4], [-29, -16, 4], [30, -15, 3.5], [0, -10, 3]];
// 등장: 아래에서 솟아올라 점점 낮게 세 번 통통 튄다 [길이, 높이]
const RISE = 7, BOUNCES = [[13, 44], [10, 23], [8, 9]];
function bounce(t) {
  if (t < RISE) return -180 * (1 - t / RISE);
  t -= RISE;
  for (const [len, h] of BOUNCES) { if (t < len) return h * 4 * (t / len) * (1 - t / len); t -= len; }
  return 0;
}
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };

const Muffin = ({ x, y, cup, top }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-11 -15H11L8 0H-8Z" fill={cup} /><path d="M-4.500 -14L-3 -1M4.500 -14L3 -1" stroke="#fff" strokeOpacity={.5} strokeWidth={1.8} />
    <path d="M-14 -14C-17 -23 -9 -31 0 -31S17 -23 14 -14C10 -11 -10 -11 -14 -14Z" fill={top} />
    <circle cy={-32} r={4} fill="#d8423f" /><path d="M-7 -22l3 1M5 -24l3 2M-1 -18h3" stroke="#fff1c4" strokeWidth={2} strokeLinecap="round" />
  </g>
);

export const Friend = ({ kind, x, y, frame, inAt, cheerAt, lookAt }) => {
  if (frame < inAt) return null;
  const k = KINDS[kind], c = frame - cheerAt, cheering = c > 0 && c < 36;
  const heightAt = (f) => { const q = f - cheerAt; return bounce(f - inAt) + (q > 0 && q < 36 ? Math.abs(Math.sin(q * Math.PI / 12)) * 20 : 0); };
  const up = heightAt(frame), moving = cheering || frame - inAt < RISE + 31;
  // 바닥에 닿는 순간 납작해지고 떠 있을 때 살짝 길어진다
  const sy = moving ? interpolate(up, [0, 7, 40], [.9, 1.02, 1.06], clamp) : 1 + .012 * Math.sin(frame / 6 + kind);
  // 머핀은 한 박자 늦게 따라와 쟁반 위에서 살짝 뜬다
  const float = Math.min(9, Math.max(0, heightAt(Math.max(inAt, frame - 2)) - up) * .8);
  const cheer = interpolate(c, [0, 5], [0, 1], clamp);
  const dx = lookAt[0] - x, dy = lookAt[1] - (y - 80), far = Math.hypot(dx, dy) || 1, ex = dx / far * 2.8, ey = dy / far * 2.8;
  const blink = (frame + kind * 17) % 52 < 3 ? .12 : 1;
  return (
    <g transform={`translate(${x} ${y - up}) scale(${2 - sy} ${sy})`}>
      <g stroke={CRUST} strokeWidth={12} strokeLinecap="round" fill="none">
        <path d="M-18 -14V-6M18 -14V-6" />
        <path d="M0 0L0 24" transform={`translate(-47 -52) rotate(${35 + cheer * (105 + 14 * Math.sin(frame / 2.2))})`} />
        <path d="M46 -48Q64 -34 80 -46" />
      </g>
      <circle cy={-58} r={52} fill={CRUST} /><circle cy={-59} r={48} fill={DOUGH} />
      {CHIPS.map(([a, b, r], i) => <circle key={i} cx={a} cy={b} r={r} fill={CHOCO} />)}
      <g stroke="#fff" strokeWidth={4} strokeDasharray="0.1 7" strokeLinecap="round">{k.icing}</g>
      {k.logo}
      {[-16, 16].map((e) => (
        <g key={e} transform={`translate(${e} -82) scale(1 ${blink})`}>
          <circle r={8.5} fill="#fff" /><circle cx={ex} cy={ey} r={5.4} fill={CHOCO} /><circle cx={ex + 1.8} cy={ey - 2} r={1.7} fill="#fff" />
        </g>
      ))}
      <ellipse cx={-30} cy={-71} rx={6} ry={4} fill="#ff8f8f" opacity={.8} /><ellipse cx={30} cy={-71} rx={6} ry={4} fill="#ff8f8f" opacity={.8} />
      <path d={`M-5 -73q5 ${5 + cheer * 5} 10 0`} fill={cheer > .5 ? '#c2304a' : 'none'} stroke={CHOCO} strokeWidth={2.5} strokeLinecap="round" />
      <path d="M-24 -104C-46 -110 -40 -136 -22 -132C-16 -147 16 -147 22 -132C40 -136 46 -110 24 -104Z" fill="#fffdf6" />
      <path d="M-10 -122v12M10 -122v12" stroke="#ead9bd" strokeWidth={2.5} strokeLinecap="round" />
      <rect x={-27} y={-112} width={54} height={13} rx={5} fill={CREAM} stroke="#ead9bd" strokeWidth={1.5} />
      <g transform="translate(94 -52)">
        {[-27, 0, 27].map((a, i) => <Muffin key={a} x={a} y={-3 - float * (i === 1 ? 1.25 : 1)} cup={k.cup} top={i === 1 ? '#7d4a30' : '#f8d37c'} />)}
        <path d="M-47 -5H47L40 5H-40Z" fill="#e8edf0" stroke="#aab6bd" strokeWidth={2} strokeLinejoin="round" />
      </g>
    </g>
  );
};

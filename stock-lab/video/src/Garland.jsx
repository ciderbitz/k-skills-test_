import React from 'react';
import { AbsoluteFill, Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { Friend } from './Friends.jsx';

// 주가 화면(public/index.html)과 같은 색
const PINE = '#1b433b', PINE_KNIT = '#204c43', YARN = '#d9465f', SNOW = '#fbf8fb', MUSTARD = '#f0b84b';
const WARM = ['#ffc95c', '#ff9d6e', '#ffe2a0'];

const LINE_START = 5, LINE_END = 82, FADE_START = 136, FADE_END = 149;
// 주가처럼 오르내리다 별로 끝나는 선 (x, y 모두 0~1)
const WIDE = [[0, .66], [.08, .5], [.15, .6], [.25, .34], [.33, .48], [.42, .4], [.51, .62], [.61, .44], [.69, .52], [.79, .29], [.86, .38], [.94, .2]];
const NARROW = [[0, .66], [.16, .46], [.3, .58], [.46, .36], [.6, .54], [.76, .3], [.9, .2]];
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' };

const yAt = (pts, x) => {
  const i = Math.max(1, pts.findIndex((p) => p[0] >= x));
  const [a, b] = [pts[i - 1], pts[i]];
  return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
};
// 꺾이는 곳만 살짝 둥글린다
const softPath = (pts) => pts.map((p, i) => {
  if (!i) return `M${p[0]} ${p[1]}`;
  if (i === pts.length - 1) return `L${p[0]} ${p[1]}`;
  const cut = (q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]), k = 16 / d; return `${p[0] + (q[0] - p[0]) * k} ${p[1] + (q[1] - p[1]) * k}`; };
  return `L${cut(pts[i - 1])}Q${p[0]} ${p[1]} ${cut(pts[i + 1])}`;
}).join('');
const star = (r, inner) => Array.from({ length: 10 }, (_, i) => {
  const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * inner : r;
  return `${q * Math.cos(a)},${q * Math.sin(a)}`;
}).join(' ');

const Bulb = ({ x, y, color, on, id }) => (
  <g transform={`translate(${x} ${y})`}>
    <circle cy={36} r={62} fill={`url(#${id})`} opacity={on * .75} />
    <path d="M0 0V12" stroke="#5d8a7c" strokeWidth={4} />
    <rect x={-7} y={10} width={14} height={11} rx={3} fill="#5d8a7c" />
    <path d="M-8 21C-20 34-13 54 0 58C13 54 20 34 8 21Z" fill="#3d6a5f" />
    <path d="M-8 21C-20 34-13 54 0 58C13 54 20 34 8 21Z" fill={color} opacity={on} />
    <path d="M-7 31q-3 7 0 13" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" opacity={.2 + on * .6} />
  </g>
);
const Flake = ({ r }) => (
  <g stroke={SNOW} strokeWidth={r * .22} strokeLinecap="round">
    {[0, 60, 120].map((a) => <path key={a} transform={`rotate(${a})`} d={`M0 ${-r}V${r}M${-r * .3} ${-r * .8}L0 ${-r * .5}L${r * .3} ${-r * .8}M${-r * .3} ${r * .8}L0 ${r * .5}L${r * .3} ${r * .8}`} fill="none" />)}
  </g>
);

export const Garland = ({ bulbs }) => {
  const f = useCurrentFrame();
  const { width: W, height: H, fps } = useVideoConfig();
  const pts = W > 1000 ? WIDE : NARROW, endX = pts.at(-1)[0];
  const px = pts.map(([x, y]) => [x * W, y * H]);
  const d = softPath(px);
  const [sx, sy] = px.at(-1);
  const head = interpolate(f, [LINE_START, LINE_END], [0, endX], { ...clamp, easing: Easing.inOut(Easing.sin) });
  // 첫 장면(빈 초록 배경)으로 조용히 돌아가 반복이 이어진다
  const scene = interpolate(f, [FADE_START, FADE_END], [1, 0], { ...clamp, easing: Easing.inOut(Easing.quad) });
  const pop = spring({ frame: f - LINE_END + 2, fps, config: { damping: 9, stiffness: 130 } });
  const glint = .5 + .5 * Math.sin((f - LINE_END) / 5);
  const snowIn = interpolate(f, [88, 104], [0, 1], clamp);
  const flakes = Math.round(W / 62);

  return (
    <AbsoluteFill style={{ backgroundColor: PINE }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <defs>
          <pattern id="knit" width={16} height={16} patternUnits="userSpaceOnUse">
            <path fill={PINE_KNIT} d="M0 0l8 8v8.800l-8-8zM16 0l-8 8v8.800l8-8z" />
          </pattern>
          {WARM.map((c, i) => <radialGradient key={c} id={`g${i}`}><stop offset="0" stopColor={c} stopOpacity=".85" /><stop offset=".45" stopColor={c} stopOpacity=".28" /><stop offset="1" stopColor={c} stopOpacity="0" /></radialGradient>)}
          <clipPath id="drawn"><rect x={-20} y={0} width={head * W + 20} height={H} /></clipPath>
        </defs>
        <rect width={W} height={H} fill="url(#knit)" />
        <g opacity={scene}>
          {Array.from({ length: bulbs }, (_, i) => {
            const x = endX * (i + .6) / (bulbs + .35);
            const hit = interpolate(head, [x - .004, x + .012], [0, 1], clamp);
            // 선이 지나간 뒤 전구가 나타나고, 잠시 뒤 따뜻하게 켜진다
            const passed = Math.acos(1 - 2 * x / endX) / Math.PI * (LINE_END - LINE_START) + LINE_START;
            const on = interpolate(f, [passed + 5, passed + 17], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
            const breathe = 1 - .1 * on * (1 + Math.sin(f / 9 + i * 1.7)) / 2;
            return <g key={i} opacity={hit}><Bulb x={x * W} y={yAt(pts, x) * H} color={WARM[i % 3]} on={on * breathe} id={`g${i % 3}`} /></g>;
          })}
          <g clipPath="url(#drawn)" fill="none" strokeLinejoin="round" strokeLinecap="round">
            <path d={d} stroke={YARN} strokeWidth={9} />
            <path d={d} stroke="#fff" strokeWidth={2.6} strokeDasharray="3 10" opacity={.6} />
          </g>
          <g transform={`translate(${sx} ${sy})`}>
            <circle r={92} fill="url(#g0)" opacity={Math.min(1, pop) * (.45 + .4 * glint)} />
            <g transform={`scale(${pop * (1 + .07 * glint)}) rotate(${(1 - pop) * -50})`}>
              <polygon points={star(34, .52)} fill={MUSTARD} stroke={MUSTARD} strokeWidth={9} strokeLinejoin="round" />
              <polygon points={star(17, .52)} fill="#ffe9b8" opacity={.35 + .5 * glint} />
            </g>
          </g>
          {(W > 1000 ? [.25, .43, .62] : [.142, .46, .76]).map((x, i) => {
            // 선이 머리 위를 지날 때 머핀 쟁반을 들고 통통 튀며 나타나고, 별이 켜지면 차례로 뛴다
            const inAt = Math.acos(1 - 2 * x / endX) / Math.PI * (LINE_END - LINE_START) + LINE_START - 8;
            return <Friend key={i} kind={i} x={x * W} y={H - 14} frame={f} inAt={inAt} cheerAt={LINE_END + 4 + i * 4} lookAt={[head * W, yAt(pts, Math.max(head, .001)) * H]} />;
          })}
          <g opacity={snowIn}>
            {Array.from({ length: flakes }, (_, i) => {
              const r = 5 + random(`r${i}`) * 9, t = f - 88;
              const x = (i + random(`x${i}`)) / flakes * W + Math.sin(t / 16 + i) * 9;
              const y = random(`y${i}`) * H * .85 - 20 + t * (.7 + r * .07);
              return <g key={i} transform={`translate(${x} ${y}) rotate(${t * (i % 2 ? .8 : -.8)})`} opacity={.55 + random(`o${i}`) * .4}>{r > 8 ? <Flake r={r} /> : <circle r={r * .6} fill={SNOW} />}</g>;
            })}
          </g>
        </g>
      </svg>
    </AbsoluteFill>
  );
};

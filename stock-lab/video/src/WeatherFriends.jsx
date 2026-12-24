import React from 'react';

// 날씨 캐릭터. 원점은 발밑 가운데, 오른쪽을 보고 걷는다. 눈과 볼은 기존 쿠키 캐릭터와 같은 생김새
const INK = '#3b2633';
const Legs = ({ step, color, gap = 16, boot }) => (
  <g>{[-1, 1].map((s) => (
    <g key={s} transform={`translate(${s * gap} -26) rotate(${s * step * 28})`}>
      <path d="M0 -6V17" stroke={color} strokeWidth={10} strokeLinecap="round" /><path d="M-5 20H12" stroke={boot ?? color} strokeWidth={12} strokeLinecap="round" />
    </g>))}</g>
);
const Face = ({ x = 6, y, blink, happy }) => (
  <g transform={`translate(${x} ${y})`}>
    {[-16, 16].map((e) => <g key={e} transform={`translate(${e} 0) scale(1 ${blink})`}><circle r={8.5} fill="#fff" /><circle cx={2.2} r={5.6} fill={INK} /><circle cx={4} cy={-2.2} r={1.8} fill="#fff" /></g>)}
    <ellipse cx={-28} cy={12} rx={6.5} ry={4.5} fill="#ff8f8f" opacity={.8} /><ellipse cx={28} cy={12} rx={6.5} ry={4.5} fill="#ff8f8f" opacity={.8} />
    <path d={happy ? 'M-7 10q7 12 14 0Z' : 'M-6 11q6 6 12 0'} fill={happy ? '#c2304a' : 'none'} stroke={INK} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
  </g>
);
const Arm = ({ x, y, r, color }) => <path d="M0 0V24" transform={`translate(${x} ${y}) rotate(${r})`} stroke={color} strokeWidth={10} strokeLinecap="round" />;
const up = (h) => `translate(0 ${-h})`;

const Sun = ({ step, hop, blink, t }) => (
  <g><Legs step={step} color="#e8902a" /><g transform={up(hop)}>
    <g transform={`translate(0 -78) rotate(${t * 360})`}>{Array.from({ length: 12 }, (_, i) => <path key={i} transform={`rotate(${i * 30})`} d="M-8 -54L0 -72L8 -54Z" fill="#ff9f2e" stroke="#ff9f2e" strokeWidth={4} strokeLinejoin="round" />)}</g>
    <Arm x={-46} y={-70} r={50 + step * 20} color="#e8902a" /><Arm x={46} y={-70} r={-60 + step * 20} color="#e8902a" />
    <circle cy={-78} r={50} fill="#ffcf3f" /><circle cx={-16} cy={-98} r={12} fill="#ffe489" /><Face y={-82} blink={blink} happy />
  </g></g>
);
const Moon = ({ step, hop, blink }) => (
  <g><Legs step={step} color="#d9b95c" /><g transform={up(hop)}>
    <Arm x={-46} y={-66} r={40 + step * 20} color="#d9b95c" /><Arm x={46} y={-66} r={-40 + step * 20} color="#d9b95c" />
    <circle cy={-74} r={50} fill="#ffeeb0" /><g fill="#ecd588"><circle cx={-30} cy={-50} r={8} /><circle cx={28} cy={-42} r={6} /><circle cx={-36} cy={-82} r={5} /></g><Face y={-76} blink={blink} />
    <path d="M-42 -102Q-8 -166 -66 -142Q-60 -120 -42 -102Q0 -136 42 -102Q14 -158 -40 -146" fill="#5c7de0" /><path d="M-44 -101Q0 -130 44 -101" fill="none" stroke="#fff" strokeWidth={12} strokeLinecap="round" /><circle cx={-66} cy={-138} r={9} fill="#fff" />
  </g></g>
);
const Star = ({ step, hop, blink }) => (
  <g><Legs step={step} color="#e6ac30" gap={13} /><g transform={up(hop)}>
    <path d="M0 -136L17 -98L58 -94L27 -66L36 -26L0 -46L-36 -26L-27 -66L-58 -94L-17 -98Z" fill="#ffd95e" stroke="#ffd95e" strokeWidth={14} strokeLinejoin="round" /><Face x={3} y={-80} blink={blink} happy />
  </g></g>
);
const Puff = ({ fill, shade }) => <g><path d="M-50 -34C-84 -34 -82 -80 -52 -80C-50 -118 -4 -126 12 -102C40 -116 62 -94 56 -76C84 -72 80 -34 50 -34Z" fill={fill} /><path d="M-58 -44Q0 -30 58 -44Q56 -34 50 -34H-50Q-58 -36 -58 -44Z" fill={shade} /></g>;
const Cloud = ({ step, hop, blink }) => (
  <g><Legs step={step} color="#8fb0c9" boot="#5f86a5" /><g transform={up(hop)}><Puff fill="#fff" shade="#d5e4ef" /><Face y={-70} blink={blink} /></g></g>
);
const Bolt = ({ step, hop, blink }) => (
  <g><Legs step={step} color="#4c557c" boot="#ffd23f" /><g transform={up(hop)}>
    <path d="M60 -60L92 -84L84 -62L104 -64L70 -30L78 -52Z" fill="#ffd23f" stroke="#ffd23f" strokeWidth={5} strokeLinejoin="round" />
    <Puff fill="#8f99c9" shade="#707ab0" /><Face y={-68} blink={blink} /><path d="M-22 -88l13 5M34 -88l-13 5" stroke={INK} strokeWidth={4} strokeLinecap="round" />
  </g></g>
);
const Drop = ({ step, hop, blink }) => (
  <g><Legs step={step} color="#2f7fb8" boot="#f0b84b" gap={14} /><g transform={up(hop)}>
    <path d="M0 -146C10 -118 48 -96 48 -66A48 44 0 0 1 -48 -66C-48 -96 -10 -118 0 -146Z" fill="#5cb8ec" /><path d="M-32 -74Q-32 -92 -18 -104" fill="none" stroke="#c5ebff" strokeWidth={7} strokeLinecap="round" /><Face y={-68} blink={blink} happy />
    <path d="M46 -56Q62 -52 66 -66" fill="none" stroke="#2f7fb8" strokeWidth={10} strokeLinecap="round" />
  </g></g>
);
const Umbrella = (p) => (
  <g><g transform={up(p.hop)}><path d="M66 -58V-176" stroke="#7a4b25" strokeWidth={6} strokeLinecap="round" /></g><Drop {...p} />
    <g transform={up(p.hop)}><path d="M-46 -156C-38 -226 158 -226 166 -156Q148 -170 130 -156Q98 -172 60 -156Q24 -172 -10 -156Q-28 -170 -46 -156Z" fill="#d8423f" /><path d="M-10 -156Q8 -204 60 -208Q112 -204 130 -156Q98 -172 60 -156Q24 -172 -10 -156Z" fill="#f2726b" /></g></g>
);
const Snowman = ({ step, hop, blink }) => (
  <g><Legs step={step} color="#b9cfe2" boot="#7a4b25" /><g transform={up(hop)}>
    <g stroke="#7a4b25" strokeWidth={5} strokeLinecap="round" fill="none"><path d="M-40 -56L-66 -78M-58 -72L-70 -66" /><path d={`M40 -56L68 ${-74 - step * 10}`} /></g>
    <circle cy={-54} r={44} fill="#fff" stroke="#d3e3f0" strokeWidth={3} /><g fill={INK}><circle cx={6} cy={-48} r={4} /><circle cx={6} cy={-32} r={4} /></g>
    <circle cy={-112} r={38} fill="#fff" stroke="#d3e3f0" strokeWidth={3} /><Face x={4} y={-116} blink={blink} /><path d="M6 -110L40 -104L6 -100Z" fill="#f5862e" />
    <path d="M-34 -84Q0 -66 36 -84" fill="none" stroke="#c2304a" strokeWidth={13} strokeLinecap="round" /><path d="M-26 -80L-34 -48" stroke="#c2304a" strokeWidth={12} strokeLinecap="round" />
    <path d="M-34 -140Q0 -152 34 -140" fill="none" stroke="#24544a" strokeWidth={9} strokeLinecap="round" /><path d="M-22 -144L-20 -178H20L22 -144Q0 -152 -22 -144Z" fill="#24544a" /><path d="M-21 -154Q0 -161 21 -154" fill="none" stroke="#f0b84b" strokeWidth={6} />
  </g></g>
);
const Flake = ({ step, hop, blink }) => (
  <g><Legs step={step} color="#7fb2dc" gap={13} /><g transform={up(hop)}>
    <g transform="translate(0 -78)" stroke="#a5d2f3" strokeWidth={9} strokeLinecap="round" fill="none">{[0, 60, 120, 180, 240, 300].map((r) => <path key={r} transform={`rotate(${r + 30})`} d="M0 0V-62M-14 -56L0 -42L14 -56" />)}</g>
    <circle cy={-78} r={37} fill="#e6f5ff" /><Face x={3} y={-80} blink={blink} happy />
  </g></g>
);
const Fog = ({ step, hop, blink, t }) => (
  <g transform={`translate(0 ${-14 - hop * .5})`}>
    <path d={`M-48 -8V-74A48 48 0 0 1 48 -74V-8Q36 ${-24 + step * 6} 24 -8Q12 ${6 - step * 6} 0 -8Q-12 ${-24 + step * 6} -24 -8Q-36 ${6 - step * 6} -48 -8Z`} fill="#f7faf8" />
    {[-58, -40, -22].map((y, i) => <path key={y} d={`M${-70 + 10 * Math.sin(Math.PI * 2 * (t * 3 + i / 3))} ${y + 12}h34`} stroke="#c6d5d3" strokeWidth={7} strokeLinecap="round" />)}
    <Face y={-76} blink={blink} />
  </g>
);

// 첫 번째가 주인공이고 유리 패널이 없는 쪽을 주로 다닌다
export const CASTS = {
  sun: [Sun, Cloud, Sun], night: [Moon, Star, Cloud], cloud: [Cloud, Sun, Cloud], rain: [Umbrella, Cloud, Drop],
  snow: [Snowman, Flake, Snowman], storm: [Bolt, Umbrella, Cloud], mist: [Fog, Cloud, Fog],
};

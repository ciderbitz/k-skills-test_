import React from 'react';
import { Composition, registerRoot } from 'remotion';
import { Garland } from './Garland.jsx';
import { LOOP, Weather } from './Weather.jsx';

// 스튜디오에서 날씨 화면을 볼 때 쓰는 예시 값. 페이지에는 실제 날씨가 들어간다
const sample = { scene: 'snow', place: '예시 도시', temp: -2, label: '눈', facts: [['체감', '-6°'], ['습도', '70%'], ['바람', '3.1m/s']] };

const base = { component: Garland, durationInFrames: 150, fps: 30, height: 400 };
registerRoot(() => (
  <>
    <Composition id="wide" width={1920} defaultProps={{ bulbs: 13 }} {...base} />
    <Composition id="narrow" width={800} defaultProps={{ bulbs: 7 }} {...base} />
    <Composition id="weather-wide" component={Weather} width={1920} height={420} fps={30} durationInFrames={LOOP} defaultProps={sample} />
    <Composition id="weather-narrow" component={Weather} width={800} height={600} fps={30} durationInFrames={LOOP} defaultProps={sample} />
  </>
));

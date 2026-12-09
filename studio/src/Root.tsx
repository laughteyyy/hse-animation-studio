import React from 'react';
import {Composition, staticFile} from 'remotion';
import {Episode} from './Episode';
import {RigTest} from './RigTest';
import {DepthTest} from './DepthTest';
import {ClipTest} from './ClipTest';
import {JetTest} from './JetTest';
import {StopTest} from './StopTest';
import {HistorySample} from './HistorySample';
import type {Episode as Ep} from './types';

type Props = {episode: string; ep?: Ep};

export const Root: React.FC = () => (
  <>
  <Composition id="HistorySample" component={HistorySample} width={1080} height={1920} fps={24} durationInFrames={1450} />
  <Composition id="StopTest" component={StopTest} width={1080} height={1920} fps={24} durationInFrames={264} />
  <Composition id="JetTest" component={JetTest} width={1080} height={1920} fps={30} durationInFrames={180} />
  <Composition id="ClipTest" component={ClipTest} width={1080} height={1920} fps={30} durationInFrames={540} />
  <Composition id="DepthTest" component={DepthTest} width={1080} height={1920} fps={60} durationInFrames={360} />
  <Composition id="RigTest" component={RigTest} width={1080} height={1920} fps={60} durationInFrames={300} />
  <Composition
    id="Episode"
    component={({ep}: Props) => <Episode ep={ep!} />}
    width={1080} height={1920} fps={30} durationInFrames={300}
    defaultProps={{episode: 'demo'} as Props}
    calculateMetadata={async ({props}) => {
      const res = await fetch(staticFile(`episodes/${props.episode}/timeline.json`));
      const ep: Ep = await res.json();
      return {durationInFrames: Math.ceil(ep.durationSec * 30), props: {...props, ep}};
    }}
  />
  </>
);

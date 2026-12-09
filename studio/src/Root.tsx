import React from 'react';
import {Composition, staticFile} from 'remotion';
import {Episode} from './Episode';
import type {Episode as Ep} from './types';

type Props = {episode: string; ep?: Ep};

export const Root: React.FC = () => (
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
);

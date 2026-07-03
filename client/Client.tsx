import { App } from '@client/App.tsx';

import { setup } from 'goober';

import '@client/styles/global.ts';

import { h, render } from 'preact';

setup(h);

render(<App />, document.getElementById('app')!);

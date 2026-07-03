import { glob } from 'goober/global';

import { DEFAULT_FONT_FAMILY } from '@client/styles/style.ts';

glob`
  * {
    box-sizing: border-box;
  }

  html,
  body,
  #app {
    width: 100%;
    height: 100%;
    margin: 0;
  }

  body {
    background: #111111;
    color: #f5f5f5;
    font-family: ${DEFAULT_FONT_FAMILY};
    overflow: hidden;
  }
`;

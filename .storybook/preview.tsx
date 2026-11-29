import type { Preview } from '@storybook/react-vite';
import { useEffect } from 'react';
import '../src/front-end/global.css';
import '../src/front-end/app.css';

type Theme = 'light' | 'dark';

const preview: Preview = {
  globalTypes: {
    theme: {
      description: "Thème de l'application",
      toolbar: {
        title: 'Thème',
        icon: 'mirror',
        items: [
          { value: 'light', title: 'Clair' },
          { value: 'dark', title: 'Sombre' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: 'light',
  },
  decorators: [
    (Story, context) => {
      const theme = context.globals.theme as Theme;
      useEffect(() => {
        document.documentElement.dataset.theme = theme;
      }, [theme]);

      return <Story />;
    },
  ],
  parameters: {
    layout: 'fullscreen',
  },
};

export default preview;

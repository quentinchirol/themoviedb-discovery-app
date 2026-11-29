import type { Meta, StoryObj } from '@storybook/react-vite';
import MostPopularMovieWidget from './MostPopularMovieWidget';

const meta = {
  title: 'Widgets/Film le plus populaire',
  component: MostPopularMovieWidget,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 360 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MostPopularMovieWidget>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Nominal: Story = {
  args: {
    status: 'ready',
    movie: {
      title: 'Deadpool & Wolverine',
      releaseYear: 2024,
      posterPath: '/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg',
      popularity: 1036.49,
    },
  },
};

export const MissingPoster: Story = {
  args: {
    status: 'ready',
    movie: {
      title:
        'Un titre de film particulièrement long qui doit rester lisible sur plusieurs lignes',
      releaseYear: 2024,
      posterPath: null,
      popularity: 1036.49,
    },
  },
};

export const UnknownPopularity: Story = {
  args: {
    status: 'ready',
    movie: {
      title: 'Deadpool & Wolverine',
      releaseYear: 2024,
      posterPath: '/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg',
      popularity: null,
    },
  },
};

export const Loading: Story = {
  args: { status: 'loading' },
};

export const Error: Story = {
  args: { status: 'error' },
};

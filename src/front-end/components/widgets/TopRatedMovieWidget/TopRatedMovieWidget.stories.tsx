import type { Meta, StoryObj } from '@storybook/react-vite';
import TopRatedMovieWidget from './TopRatedMovieWidget';

const meta = {
  title: 'Widgets/Film le mieux noté',
  component: TopRatedMovieWidget,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 360 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TopRatedMovieWidget>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Nominal: Story = {
  args: {
    status: 'ready',
    movie: {
      title: 'Le Voyage de Chihiro',
      releaseYear: 2001,
      posterPath: '/12TAqK0AUgdcYE9ZYZ9r7ASbH5Q.jpg',
      rating: 9.1,
    },
  },
};

export const MissingPoster: Story = {
  args: {
    status: 'ready',
    movie: {
      title:
        'Un titre de film particulièrement long qui doit rester lisible sur plusieurs lignes',
      releaseYear: null,
      posterPath: null,
      rating: 9.1,
    },
  },
};

export const NoRatedMovie: Story = {
  args: { status: 'ready', movie: null },
};

export const Loading: Story = {
  args: { status: 'loading' },
};

export const Error: Story = {
  args: { status: 'error' },
};

import type { Meta, StoryObj } from '@storybook/react-vite';
import LeastProfitableMovieWidget from './LeastProfitableMovieWidget';

const meta = {
  title: 'Widgets/Film le moins rentable',
  component: LeastProfitableMovieWidget,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 360 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof LeastProfitableMovieWidget>;

export default meta;

type Story = StoryObj<typeof meta>;

export const TotalLoss: Story = {
  args: {
    status: 'ready',
    movie: {
      title: 'The Adventures of Pluto Nash',
      releaseYear: 2002,
      posterPath: '/1J0z0cK1XkDbxlB9KkyxXDO0dKL.jpg',
      roi: -100,
    },
  },
};

export const ZeroRoi: Story = {
  args: {
    status: 'ready',
    movie: {
      title: 'Film à l’équilibre',
      releaseYear: 2019,
      posterPath: '/1J0z0cK1XkDbxlB9KkyxXDO0dKL.jpg',
      roi: 0,
    },
  },
};

export const UnknownRoi: Story = {
  args: {
    status: 'ready',
    movie: {
      title: 'The Adventures of Pluto Nash',
      releaseYear: 2002,
      posterPath: '/1J0z0cK1XkDbxlB9KkyxXDO0dKL.jpg',
      roi: null,
    },
  },
};

export const MissingPoster: Story = {
  args: {
    status: 'ready',
    movie: {
      title: 'The Adventures of Pluto Nash',
      releaseYear: 2002,
      posterPath: null,
      roi: -100,
    },
  },
};

export const Loading: Story = {
  args: { status: 'loading' },
};

export const Error: Story = {
  args: { status: 'error' },
};

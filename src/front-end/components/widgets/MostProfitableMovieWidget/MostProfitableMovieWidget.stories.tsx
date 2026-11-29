import type { Meta, StoryObj } from '@storybook/react-vite';
import MostProfitableMovieWidget from './MostProfitableMovieWidget';

const meta = {
  title: 'Widgets/Film le plus rentable',
  component: MostProfitableMovieWidget,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 360 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MostProfitableMovieWidget>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Nominal: Story = {
  args: {
    status: 'ready',
    movie: {
      title: 'Paranormal Activity',
      releaseYear: 2007,
      posterPath: '/tmclkKUj6cTODCEPBMG3VvEp7Ox.jpg',
      roi: 69667.36,
    },
  },
};

export const MissingPoster: Story = {
  args: {
    status: 'ready',
    movie: {
      title: 'Paranormal Activity',
      releaseYear: 2007,
      posterPath: null,
      roi: 69667.36,
    },
  },
};

export const NoEligibleMovie: Story = {
  args: { status: 'ready', movie: null },
};

export const Loading: Story = {
  args: { status: 'loading' },
};

export const Error: Story = {
  args: { status: 'error' },
};

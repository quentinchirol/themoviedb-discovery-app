import type { Meta, StoryObj } from '@storybook/react-vite';
import BestRatedGenreWidget from './BestRatedGenreWidget';

const meta = {
  title: 'Widgets/Meilleure note par genre',
  component: BestRatedGenreWidget,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 320 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof BestRatedGenreWidget>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Nominal: Story = {
  args: { status: 'ready', genreName: 'Animation', averageRating: 7.41 },
};

export const GenreWithoutRating: Story = {
  args: { status: 'ready', genreName: 'Documentaire', averageRating: null },
};

export const LongName: Story = {
  args: {
    status: 'ready',
    genreName: 'Science-Fiction & Fantastique',
    averageRating: 7.41,
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 200 }}>
        <Story />
      </div>
    ),
  ],
};

export const Loading: Story = {
  args: { status: 'loading' },
};

export const Error: Story = {
  args: { status: 'error' },
};

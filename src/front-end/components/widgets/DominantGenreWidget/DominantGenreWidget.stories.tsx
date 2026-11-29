import type { Meta, StoryObj } from '@storybook/react-vite';
import DominantGenreWidget from './DominantGenreWidget';

const meta = {
  title: 'Widgets/Genre dominant',
  component: DominantGenreWidget,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 320 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof DominantGenreWidget>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Nominal: Story = {
  args: { status: 'ready', genreName: 'Drame', movieCount: 322 },
};

export const LongName: Story = {
  args: {
    status: 'ready',
    genreName: 'Science-Fiction & Fantastique',
    movieCount: 1,
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 200 }}>
        <Story />
      </div>
    ),
  ],
};

export const NoGenre: Story = {
  args: { status: 'ready', genreName: null, movieCount: null },
};

export const Loading: Story = {
  args: { status: 'loading' },
};

export const Error: Story = {
  args: { status: 'error' },
};

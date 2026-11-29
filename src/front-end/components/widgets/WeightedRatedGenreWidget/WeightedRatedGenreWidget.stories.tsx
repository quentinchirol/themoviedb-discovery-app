import type { Meta, StoryObj } from '@storybook/react-vite';
import WeightedRatedGenreWidget from './WeightedRatedGenreWidget';

const meta = {
  title: 'Widgets/Meilleure note pondérée par genre',
  component: WeightedRatedGenreWidget,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 320 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof WeightedRatedGenreWidget>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Nominal: Story = {
  args: { status: 'ready', genreName: 'Animation', weightedRating: 7.68 },
};

export const UnknownWeightedRating: Story = {
  args: { status: 'ready', genreName: 'Animation', weightedRating: null },
};

export const NoEligibleGenre: Story = {
  args: { status: 'ready', genreName: null, weightedRating: null },
};

export const Loading: Story = {
  args: { status: 'loading' },
};

export const Error: Story = {
  args: { status: 'error' },
};

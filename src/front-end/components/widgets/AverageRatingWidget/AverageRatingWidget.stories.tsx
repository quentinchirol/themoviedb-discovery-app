import type { Meta, StoryObj } from '@storybook/react-vite';
import AverageRatingWidget from './AverageRatingWidget';

const meta = {
  title: 'Widgets/Note moyenne',
  component: AverageRatingWidget,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 320 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof AverageRatingWidget>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Nominal: Story = {
  args: { status: 'ready', averageRating: 6.78 },
};

export const ZeroRating: Story = {
  args: { status: 'ready', averageRating: 0 },
};

export const NoRatings: Story = {
  args: { status: 'ready', averageRating: null },
};

export const Loading: Story = {
  args: { status: 'loading' },
};

export const Error: Story = {
  args: { status: 'error' },
};

import type { Meta, StoryObj } from '@storybook/react-vite';
import MoviesCountWidget from './MoviesCountWidget';

const meta = {
  title: 'Widgets/Films en base',
  component: MoviesCountWidget,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 320 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof MoviesCountWidget>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Nominal: Story = {
  args: { status: 'ready', count: 1250 },
};

export const SingleMovie: Story = {
  args: { status: 'ready', count: 1 },
};

export const EmptyDatabase: Story = {
  args: { status: 'ready', count: 0 },
};

export const UnknownCount: Story = {
  args: { status: 'ready', count: null },
};

export const Loading: Story = {
  args: { status: 'loading' },
};

export const Error: Story = {
  args: { status: 'error' },
};

import type { Meta, StoryObj } from '@storybook/react-vite';
import GenresCountWidget from './GenresCountWidget';

const meta = {
  title: 'Widgets/Genres représentés',
  component: GenresCountWidget,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 320 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof GenresCountWidget>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Nominal: Story = {
  args: { status: 'ready', genreCount: 19 },
};

export const ZeroGenre: Story = {
  args: { status: 'ready', genreCount: 0 },
};

export const UnknownCount: Story = {
  args: { status: 'ready', genreCount: null },
};

export const Loading: Story = {
  args: { status: 'loading' },
};

export const Error: Story = {
  args: { status: 'error' },
};

export const Mobile: Story = {
  args: { status: 'ready', genreCount: 19 },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 200 }}>
        <Story />
      </div>
    ),
  ],
};

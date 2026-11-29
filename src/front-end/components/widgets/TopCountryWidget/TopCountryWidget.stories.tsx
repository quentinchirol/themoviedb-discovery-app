import type { Meta, StoryObj } from '@storybook/react-vite';
import TopCountryWidget from './TopCountryWidget';

const meta = {
  title: 'Widgets/Pays le plus représenté',
  component: TopCountryWidget,
  parameters: { layout: 'padded' },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 320 }}>
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof TopCountryWidget>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Nominal: Story = {
  args: {
    status: 'ready',
    countryName: 'United States of America',
    movieCount: 725,
  },
};

export const LongName: Story = {
  args: {
    status: 'ready',
    countryName: 'Saint-Vincent-et-les-Grenadines',
    movieCount: 1,
  },
  decorators: [
    (Story) => (
      <div style={{ maxWidth: 220 }}>
        <Story />
      </div>
    ),
  ],
};

export const NoCountry: Story = {
  args: { status: 'ready', countryName: null, movieCount: null },
};

export const Loading: Story = {
  args: { status: 'loading' },
};

export const Error: Story = {
  args: { status: 'error' },
};

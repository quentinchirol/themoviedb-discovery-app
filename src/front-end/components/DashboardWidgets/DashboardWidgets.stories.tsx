import type { Meta, StoryObj } from '@storybook/react-vite';
import DashboardWidgets, { type DashboardStats } from './DashboardWidgets';
import { dashboardDemoStats } from './dashboard-demo-stats';

const emptyStats: DashboardStats = {
  movieCount: null,
  averageRuntime: null,
  averageRating: null,
  topCountry: null,
  topRatedMovie: null,
  mostPopularMovie: null,
  mostProfitableMovie: null,
  leastProfitableMovie: null,
  genreCount: null,
  dominantGenre: null,
  bestRatedGenre: null,
  weightedRatedGenre: null,
};

const meta = {
  title: 'Dashboard/Tous les widgets',
  component: DashboardWidgets,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof DashboardWidgets>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Nominal: Story = {
  args: { status: 'ready', stats: dashboardDemoStats },
};

export const NoData: Story = {
  args: { status: 'ready', stats: emptyStats },
};

export const Loading: Story = {
  args: { status: 'loading' },
};

export const Error: Story = {
  args: { status: 'error' },
};

import type { DashboardStats } from './DashboardWidgets';

/**
 * Demonstration values from the backlog stories, displayed until an API
 * provides the indicators computed from the SQLite database.
 */
export const dashboardDemoStats: DashboardStats = {
  movieCount: 1250,
  averageRuntime: 107,
  averageRating: 6.78,
  topCountry: { name: 'United States of America', movieCount: 725 },
  topRatedMovie: {
    title: 'Le Voyage de Chihiro',
    releaseYear: 2001,
    posterPath: '/12TAqK0AUgdcYE9ZYZ9r7ASbH5Q.jpg',
    rating: 9.1,
  },
  mostPopularMovie: {
    title: 'Deadpool & Wolverine',
    releaseYear: 2024,
    posterPath: '/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg',
    popularity: 1036.49,
  },
  mostProfitableMovie: {
    title: 'Paranormal Activity',
    releaseYear: 2007,
    posterPath: '/tmclkKUj6cTODCEPBMG3VvEp7Ox.jpg',
    roi: 69667.36,
  },
  leastProfitableMovie: {
    title: 'The Adventures of Pluto Nash',
    releaseYear: 2002,
    posterPath: '/1J0z0cK1XkDbxlB9KkyxXDO0dKL.jpg',
    roi: -100,
  },
  genreCount: 19,
  dominantGenre: { name: 'Drame', movieCount: 322 },
  bestRatedGenre: { name: 'Animation', averageRating: 7.41 },
  weightedRatedGenre: { name: 'Animation', weightedRating: 7.68 },
};

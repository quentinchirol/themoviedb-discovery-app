import AverageRatingWidget from '../widgets/AverageRatingWidget/AverageRatingWidget';
import AverageRuntimeWidget from '../widgets/AverageRuntimeWidget/AverageRuntimeWidget';
import BestRatedGenreWidget from '../widgets/BestRatedGenreWidget/BestRatedGenreWidget';
import DominantGenreWidget from '../widgets/DominantGenreWidget/DominantGenreWidget';
import GenresCountWidget from '../widgets/GenresCountWidget/GenresCountWidget';
import LeastProfitableMovieWidget, {
  type UnprofitableMovie,
} from '../widgets/LeastProfitableMovieWidget/LeastProfitableMovieWidget';
import MostPopularMovieWidget, {
  type MostPopularMovie,
} from '../widgets/MostPopularMovieWidget/MostPopularMovieWidget';
import MostProfitableMovieWidget, {
  type ProfitableMovie,
} from '../widgets/MostProfitableMovieWidget/MostProfitableMovieWidget';
import MoviesCountWidget from '../widgets/MoviesCountWidget/MoviesCountWidget';
import TopCountryWidget from '../widgets/TopCountryWidget/TopCountryWidget';
import TopRatedMovieWidget, {
  type TopRatedMovie,
} from '../widgets/TopRatedMovieWidget/TopRatedMovieWidget';
import WeightedRatedGenreWidget from '../widgets/WeightedRatedGenreWidget/WeightedRatedGenreWidget';
import type { WidgetStatus } from '../widgets/WidgetFrame/WidgetFrame';
import './DashboardWidgets.css';

/** Indicators displayed by the dashboard, computed upstream. */
export interface DashboardStats {
  movieCount: number | null;
  averageRuntime: number | null;
  averageRating: number | null;
  topCountry: { name: string; movieCount: number | null } | null;
  topRatedMovie: TopRatedMovie | null;
  mostPopularMovie: MostPopularMovie | null;
  mostProfitableMovie: ProfitableMovie | null;
  leastProfitableMovie: UnprofitableMovie | null;
  genreCount: number | null;
  dominantGenre: { name: string; movieCount: number | null } | null;
  bestRatedGenre: { name: string; averageRating: number | null } | null;
  weightedRatedGenre: { name: string; weightedRating: number | null } | null;
}

export interface DashboardWidgetsProps {
  /** Shared data state of the dashboard widgets. */
  status: WidgetStatus;
  /** Indicators to display; ignored while loading or in error. */
  stats?: DashboardStats | null;
  /** Optional message replacing the default error message. */
  errorMessage?: string;
}

/** Lays out every dashboard widget in three responsive groups. */
export default function DashboardWidgets({
  status,
  stats,
  errorMessage,
}: DashboardWidgetsProps) {
  const common = { status, errorMessage };

  return (
    <div className="dashboard-groups">
      <section
        className="dashboard-group"
        aria-labelledby="dashboard-group-catalogue"
      >
        <h2 id="dashboard-group-catalogue">Catalogue</h2>
        <div className="dashboard-grid">
          <MoviesCountWidget {...common} count={stats?.movieCount} />
          <AverageRuntimeWidget
            {...common}
            averageRuntime={stats?.averageRuntime}
          />
          <AverageRatingWidget
            {...common}
            averageRating={stats?.averageRating}
          />
          <TopCountryWidget
            {...common}
            countryName={stats?.topCountry?.name}
            movieCount={stats?.topCountry?.movieCount}
          />
        </div>
      </section>

      <section
        className="dashboard-group"
        aria-labelledby="dashboard-group-movies"
      >
        <h2 id="dashboard-group-movies">Films remarquables</h2>
        <div className="dashboard-grid dashboard-grid-wide">
          <TopRatedMovieWidget {...common} movie={stats?.topRatedMovie} />
          <MostPopularMovieWidget {...common} movie={stats?.mostPopularMovie} />
          <MostProfitableMovieWidget
            {...common}
            movie={stats?.mostProfitableMovie}
          />
          <LeastProfitableMovieWidget
            {...common}
            movie={stats?.leastProfitableMovie}
          />
        </div>
      </section>

      <section
        className="dashboard-group"
        aria-labelledby="dashboard-group-genres"
      >
        <h2 id="dashboard-group-genres">Genres</h2>
        <div className="dashboard-grid">
          <GenresCountWidget {...common} genreCount={stats?.genreCount} />
          <DominantGenreWidget
            {...common}
            genreName={stats?.dominantGenre?.name}
            movieCount={stats?.dominantGenre?.movieCount}
          />
          <BestRatedGenreWidget
            {...common}
            genreName={stats?.bestRatedGenre?.name}
            averageRating={stats?.bestRatedGenre?.averageRating}
          />
          <WeightedRatedGenreWidget
            {...common}
            genreName={stats?.weightedRatedGenre?.name}
            weightedRating={stats?.weightedRatedGenre?.weightedRating}
          />
        </div>
      </section>
    </div>
  );
}

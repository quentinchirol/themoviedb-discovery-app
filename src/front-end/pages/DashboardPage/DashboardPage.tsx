import DashboardWidgets from '../../components/DashboardWidgets/DashboardWidgets';
import { dashboardDemoStats } from '../../components/DashboardWidgets/dashboard-demo-stats';
import './DashboardPage.css';

export default function DashboardPage() {
  return (
    <main className="app-shell dashboard-page">
      <header className="dashboard-hero">
        <p className="dashboard-eyebrow">TMDB Discovery</p>
        <h1>Tableau de bord des films</h1>
        <p className="dashboard-intro">
          Comparez les films par année de sortie selon leurs genres, leurs pays
          de production, leurs notes, leur popularité, leurs durées, leurs
          budgets et leurs recettes.
        </p>
      </header>

      <p className="dashboard-notice" role="note">
        Données de démonstration : les indicateurs seront calculés à partir de
        la base des films dans une prochaine version.
      </p>

      <DashboardWidgets status="ready" stats={dashboardDemoStats} />
    </main>
  );
}

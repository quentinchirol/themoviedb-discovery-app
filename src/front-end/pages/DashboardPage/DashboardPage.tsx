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

      <section
        className="dashboard-widgets"
        aria-labelledby="dashboard-widgets-title"
      >
        <h2 id="dashboard-widgets-title">Widgets</h2>
        <div className="dashboard-empty" role="status">
          <p className="dashboard-empty-title">
            Aucun widget n'est encore configuré.
          </p>
          <p>
            Les indicateurs du tableau de bord apparaîtront ici dès qu'ils
            seront disponibles.
          </p>
        </div>
      </section>
    </main>
  );
}

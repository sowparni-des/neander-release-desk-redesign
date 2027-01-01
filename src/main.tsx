import { createRoot } from 'react-dom/client';
import { useEffect, useRef, useState } from 'react';
import { releases, statuses } from './releases';
import { ReleaseDetail } from './ReleaseDetail';
import { currentStatus, resetReviews, useReviews } from './reviews';
import { DateLabel, StatusBadge } from './ui';
import { clearUnsent } from './unsent';
import './styles.css';

function useRoute() {
  const [route, setRoute] = useState(window.location.hash);

  useEffect(() => {
    const update = () => setRoute(window.location.hash);
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  return route;
}

function App() {
  const route = useRoute();
  const reviews = useReviews();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [resetNotice, setResetNotice] = useState('');
  const main = useRef<HTMLElement>(null);

  const release = releases.find(({ id }) => route === `#/releases/${id}`);
  const isOverview = route === '' || route === '#/';
  const query = search.trim().toLowerCase();
  const visibleReleases = releases.filter((item) => {
    const matchesStatus = filter === '' || currentStatus(item, reviews) === filter;
    const text = [item.title, item.id, item.owner, item.area, item.description].join(' ').toLowerCase();
    return matchesStatus && text.includes(query);
  });

  useEffect(() => {
    document.title = release ? `${release.title} | Release Desk` : 'Release Desk';
    window.scrollTo(0, 0);
    if (route) main.current?.querySelector('h1')?.focus({ preventScroll: true });
  }, [route, release]);

  function resetDemo() {
    if (!window.confirm('Reset all demo review decisions and added comments?')) return;
    resetReviews();
    clearUnsent();
    setSearch('');
    setFilter('');
    setResetNotice('Demo data reset.');
    if (!isOverview) window.location.hash = '#/';
  }

  return (
    <>
      <header className="topbar">
        <a className="brand" href="#/">Release Desk</a>
        <span className="workspace">Product workspace</span>
      </header>
      <div className="layout">
        <aside className="sidebar">
          <nav aria-label="Main">
            <a href="#/" aria-current={isOverview ? 'page' : undefined}>Releases</a>
          </nav>
          <button type="button" className="reset" onClick={resetDemo}>Reset demo data</button>
        </aside>
        <main ref={main} className="main">
          <p className="reset-notice" role="status">{resetNotice}</p>
          {isOverview && (
            <>
              <div className="panel page-heading">
                <h1 tabIndex={-1}>Release overview</h1>
                <p>Track upcoming product changes and review decisions.</p>
              </div>
              <section className="summary" aria-label="Release counts">
                {statuses.map((status) => (
                  <div className="panel stat" key={status}>
                    <span>{status}</span>
                    <strong>{releases.filter((item) => currentStatus(item, reviews) === status).length}</strong>
                  </div>
                ))}
              </section>
              <section className="panel list-panel" aria-label="Releases">
                <div className="filters">
                  <label>
                    Search releases
                    <input
                      type="search"
                      placeholder="Search by title, owner or area"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                    />
                  </label>
                  <label>
                    Status
                    <select value={filter} onChange={(event) => setFilter(event.target.value)}>
                      <option value="">All statuses</option>
                      {statuses.map((status) => <option key={status}>{status}</option>)}
                    </select>
                  </label>
                </div>
                <p className="result-count" role="status">
                  {visibleReleases.length} of {releases.length} releases
                </p>
                {visibleReleases.length ? (
                  <ul className="release-list">
                    {visibleReleases.map((item) => (
                      <li className="release-row" key={item.id}>
                        <div>
                          <a className="release-link" href={`#/releases/${item.id}`}>{item.title}</a>
                          <p className="description">{item.description}</p>
                          <div className="row-meta">
                            <span>{item.owner}</span>
                            <span>{item.area}</span>
                            <span>Review <DateLabel date={item.reviewDate} /></span>
                          </div>
                        </div>
                        <div className="row-badges">
                          <span className="badge priority" data-priority={item.priority}>{item.priority} priority</span>
                          <StatusBadge status={currentStatus(item, reviews)} />
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="empty">No releases match your search and status filters.</p>
                )}
              </section>
            </>
          )}
          {release && <ReleaseDetail key={release.id} release={release} reviews={reviews} backHref="#/" />}
          {!isOverview && !release && (
            <div className="panel page-heading">
              <h1 tabIndex={-1}>Release unavailable</h1>
              <p><a href="#/">Back to releases</a></p>
            </div>
          )}
        </main>
      </div>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<App />);

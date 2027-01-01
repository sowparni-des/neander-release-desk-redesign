import { createRoot } from 'react-dom/client';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { releases, statuses } from './releases';
import type { Decision, Release } from './releases';
import { Discussion } from './Discussion';
import { currentStatus, recordDecision, resetReviews, useReviews } from './reviews';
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
          {release && <ReleaseDetail key={release.id} release={release} />}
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

function ReleaseDetail({ release }: { release: Release }) {
  const reviews = useReviews();
  const reviewHistory = reviews[release.id] ?? [];
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const commentInput = useRef<HTMLTextAreaElement>(null);

  function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const button = (event.nativeEvent as SubmitEvent).submitter;
    if (!(button instanceof HTMLButtonElement)) return;

    const decision = button.value as Decision;
    const text = comment.trim();
    if (decision === 'Changes requested' && !text) {
      setError('Enter a comment explaining what needs to change.');
      setNotice('');
      commentInput.current?.focus();
      return;
    }

    recordDecision(release.id, decision, text);
    setComment('');
    setError('');
    setNotice(decision === 'Approved' ? 'Release approved.' : 'Changes requested.');
  }

  return (
    <>
      <a className="back-link" href="#/">← Back to releases</a>
      <header className="panel page-heading detail-heading">
        <p className="release-id">{release.id}</p>
        <h1 tabIndex={-1}>{release.title}</h1>
        <p>{release.description}</p>
        <div className="row-badges">
          <StatusBadge status={currentStatus(release, reviews)} />
          <span className="badge priority" data-priority={release.priority}>{release.priority} priority</span>
        </div>
      </header>
      <div className="detail-grid">
        <div className="detail-column">
          <section className="panel detail-panel">
            <h2>Release context</h2>
            <p>{release.context}</p>
            <dl className="details">
              <div><dt>Owner</dt><dd>{release.owner}</dd></div>
              <div><dt>Product area</dt><dd>{release.area}</dd></div>
              <div><dt>Review date</dt><dd><DateLabel date={release.reviewDate} /></dd></div>
            </dl>
          </section>
          <section className="panel detail-panel">
            <h2>Proposed change preview</h2>
            <figure className="preview">
              <figcaption>{release.preview.title}</figcaption>
              <dl className="preview-rows">
                {release.preview.rows.map(([label, value]) => (
                  <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                ))}
              </dl>
              <span className="preview-action">{release.preview.action}</span>
            </figure>
          </section>
        </div>
        <div className="detail-column">
          <section className="panel detail-panel">
            <h2>Review release</h2>
            <form className="review-form" onSubmit={submitReview}>
              <label htmlFor="review-comment">Review comment</label>
              <textarea
                id="review-comment"
                ref={commentInput}
                rows={4}
                maxLength={1000}
                value={comment}
                onChange={(event) => {
                  setComment(event.target.value);
                  if (event.target.value.trim()) setError('');
                }}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? 'comment-hint comment-error' : 'comment-hint'}
              />
              <p id="comment-hint">A comment is required when requesting changes.</p>
              {error && <p id="comment-error" role="alert">{error}</p>}
              <div className="review-buttons">
                <button className="approve" type="submit" value="Approved">Approve</button>
                <button className="changes" type="submit" value="Changes requested">Request changes</button>
              </div>
              <p className="notice" role="status">{notice}</p>
            </form>
          </section>
          <div className="panel detail-panel">
            <Discussion release={release} added={reviewHistory} />
          </div>
        </div>
      </div>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<App />);

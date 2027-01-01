import { createRoot } from 'react-dom/client';
import { useEffect, useRef, useState } from 'react';
import { releases } from './releases';
import { ReleaseDetail } from './ReleaseDetail';
import { listRoute, readFilters, ReleaseList } from './ReleaseList';
import type { Filters } from './ReleaseList';
import { resetReviews, useReviews } from './reviews';
import { clearUnsent } from './unsent';
import '@fontsource-variable/plus-jakarta-sans';
import './styles.css';

function App() {
  const [route, setRoute] = useState(window.location.hash);
  const [backHref, setBackHref] = useState('#/');
  const [notice, setNotice] = useState('');
  const reviews = useReviews();
  const main = useRef<HTMLElement>(null);

  const page = route.split('?')[0];
  const isList = page === '' || page === '#/';
  const release = releases.find(({ id }) => page === `#/releases/${id}`);

  useEffect(() => {
    const update = () => setRoute(window.location.hash);
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  useEffect(() => {
    if (isList) setBackHref(route || '#/');
  }, [isList, route]);

  useEffect(() => {
    document.title = release ? `${release.title} | Release Desk` : 'Release Desk';
    window.scrollTo(0, 0);
    if (page) main.current?.querySelector('h1')?.focus({ preventScroll: true });
  }, [page, release]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(''), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  function changeFilters(filters: Filters) {
    // Replace rather than push, so typing a search doesn't fill up the back button.
    const next = listRoute(filters);
    setRoute(next);
    try {
      window.history.replaceState(null, '', next);
    } catch {
      // Embedded previews can block address changes. Filtering still works without it.
    }
  }

  function resetDemo() {
    if (!window.confirm('Reset all demo review decisions and added comments?')) return;
    resetReviews();
    clearUnsent();
    setNotice('Demo data reset.');
    window.location.hash = '#/';
  }

  return (
    <>
      <header className="topbar">
        <a className="brand" href="#/">Release Desk</a>
        <span className="workspace">Product workspace</span>
      </header>
      <main ref={main} className="main">
        {isList && <ReleaseList reviews={reviews} filters={readFilters(route)} onChange={changeFilters} />}
        {release && <ReleaseDetail key={release.id} release={release} reviews={reviews} backHref={backHref} />}
        {!isList && !release && (
          <div className="empty">
            <h1 tabIndex={-1}>We can’t find that release</h1>
            <p><a href="#/">Back to releases</a></p>
          </div>
        )}
      </main>
      <footer className="footer">
        <p>Demo data. Your changes are saved only in this browser.</p>
        <button type="button" className="text-button" onClick={resetDemo}>Reset demo data</button>
      </footer>
      <p className="toast" role="status">{notice}</p>
    </>
  );
}

createRoot(document.getElementById('root')!).render(<App />);

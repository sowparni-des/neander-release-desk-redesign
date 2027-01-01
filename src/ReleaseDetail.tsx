import { releases } from './releases';
import type { Release } from './releases';
import { DecisionPanel } from './DecisionPanel';
import { Discussion } from './Discussion';
import { byUrgency, currentStatus } from './reviews';
import type { Reviews } from './reviews';
import { DateLabel, PriorityLabel, StatusBadge } from './ui';

interface Props {
  release: Release;
  reviews: Reviews;
  backHref: string;
}

export function ReleaseDetail({ release, reviews, backHref }: Props) {
  const [background, focus] = splitContext(release.context);
  const next = releases
    .filter((item) => item.id !== release.id && currentStatus(item, reviews) === 'Pending review')
    .sort(byUrgency)[0];

  return (
    <>
      <a className="back-link" href={backHref}>← Back to releases</a>
      <div className="detail">
        <article className="detail-main">
          <header>
            <p className="eyebrow">{release.id} · {release.area}</p>
            <h1 tabIndex={-1}>{release.title}</h1>
            <p className="lede">{release.description}</p>
            <div className="facts">
              <StatusBadge status={currentStatus(release, reviews)} />
              <PriorityLabel priority={release.priority} />
              <span>Owner: {release.owner}</span>
              <span>Review date: <DateLabel date={release.reviewDate} /></span>
            </div>
          </header>

          <section aria-labelledby="context-heading">
            <h2 id="context-heading">About this release</h2>
            <p>{background}</p>
            {focus && (
              <div className="focus">
                <h3>What to check</h3>
                <p>{focus}</p>
              </div>
            )}
          </section>

          <section aria-labelledby="preview-heading">
            <div className="preview-heading">
              <h2 id="preview-heading">Proposed screen</h2>
              <span className="preview-tag">Preview only</span>
            </div>
            <figure className="stage">
              <div className="mock">
                <div className="mock-bar" aria-hidden="true"><i /><i /><i /></div>
                <div className="mock-body">
                  <p className="mock-title">{release.preview.title}</p>
                  <dl>
                    {release.preview.rows.map(([label, value]) => (
                      <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
                    ))}
                  </dl>
                  <span className="mock-button">{release.preview.action}</span>
                </div>
              </div>
              <figcaption>A picture of how this could look in the product. It isn’t clickable.</figcaption>
            </figure>
          </section>

          <Discussion release={release} added={reviews[release.id] ?? []} />
        </article>
        <DecisionPanel release={release} reviews={reviews} next={next} />
      </div>
    </>
  );
}

// Several releases say what the review covers partway through their context. Pull
// that sentence out so it's easy to find. Releases without one show as plain text.
function splitContext(context: string) {
  const sentences = context.split(/(?<=\.) /);
  const isFocus = (sentence: string) => /^(The|This) review covers /.test(sentence);
  return [
    sentences.filter((sentence) => !isFocus(sentence)).join(' '),
    sentences.filter(isFocus).join(' '),
  ];
}

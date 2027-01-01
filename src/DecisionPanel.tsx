import { useRef, useState } from 'react';
import type { Decision, Release } from './releases';
import { currentStatus, latestDecision, recordDecision, setDecisionNote, undoDecision } from './reviews';
import type { Reviews } from './reviews';
import { DateLabel } from './ui';
import { useUnsent } from './unsent';

interface Props {
  release: Release;
  reviews: Reviews;
  next?: Release;
}

export function DecisionPanel({ release, reviews, next }: Props) {
  // '' shows the buttons or the result. 'request' and 'change' open a text box.
  const [mode, setMode] = useUnsent(release.id, 'mode');
  const [text, setText] = useUnsent(release.id, 'decision');
  const [target, setTarget] = useState<Decision | null>(null);
  const [error, setError] = useState('');
  // A decision can be undone silently until you leave the page. After that, other
  // people may have acted on it, so changing it needs a reason they can read.
  const [justDecided, setJustDecided] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);

  const status = currentStatus(release, reviews);
  const mine = latestDecision(release.id, reviews);
  const decided = status === 'Approved' || status === 'Changes requested';

  // The buttons are swapped out as you use them, so move focus to what replaced them.
  const focusHeading = () => requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  const focusInput = () => requestAnimationFrame(() => input.current?.focus({ preventScroll: true }));

  function open(nextMode: 'request' | 'change') {
    setMode(nextMode);
    setTarget(null);
    setError('');
    // When changing a decision, the outcome comes before the text, so start at the top.
    if (nextMode === 'change') focusHeading();
    else focusInput();
  }

  function close() {
    setMode('');
    setError('');
    setNote(null);
    focusHeading();
  }

  function decide(decision: Decision) {
    // Text left over from a cancelled request shouldn't end up on an approval.
    const reason = mode ? text.trim() : '';
    if (decision !== 'Approved' && !reason) {
      setError(decision === 'Changes requested'
        ? 'Say what needs to change so the owner can act on it.'
        : 'Say why, so the team knows this wasn’t an accident.');
      input.current?.focus();
      return;
    }
    recordDecision(release.id, decision, reason);
    setText('');
    setJustDecided(decision !== 'Pending review');
    close();
  }

  function undo() {
    setText(status === 'Changes requested' ? mine?.text ?? '' : '');
    undoDecision(release.id);
    setJustDecided(false);
    close();
  }

  function saveNote() {
    setDecisionNote(release.id, (note ?? '').trim());
    close();
  }

  if (status === 'Draft') {
    return (
      <section className="decision" aria-labelledby="decision-heading">
        <h2 id="decision-heading">Still a draft</h2>
        <p>It isn’t ready for review yet. You can still comment.</p>
      </section>
    );
  }

  if (decided && mode !== 'change') {
    return (
      <section className="decision" data-result={status} aria-labelledby="decision-heading">
        <div className={justDecided ? 'result is-new' : 'result'}>
          <ResultIcon approved={status === 'Approved'} />
          <div className="result-text">
            <h2 id="decision-heading" ref={heading} tabIndex={-1}>
              {!mine && status}
              {mine && (status === 'Approved' ? 'You approved this' : 'You requested changes')}
            </h2>
            {mine && !justDecided && <p><DateLabel date={mine.date} /></p>}
            {justDecided && status === 'Approved' && note === null && (
              <button
                type="button"
                className="link-button"
                onClick={() => {
                  setNote(mine?.text ?? '');
                  focusInput();
                }}
              >
                {mine?.text ? 'Edit note' : 'Add a note'}
              </button>
            )}
          </div>
          {justDecided && note === null && (
            <button type="button" className="undo" onClick={undo}>Undo</button>
          )}
        </div>
        {note !== null && (
          <>
            <div className="decision-field">
              <label htmlFor="decision-note">Note for the team</label>
              <textarea
                id="decision-note"
                ref={input}
                rows={3}
                maxLength={1000}
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
            </div>
            <div className="decision-submit">
              <button type="button" className="button primary" onClick={saveNote}>Save note</button>
              <button type="button" className="button quiet" onClick={close}>Cancel</button>
            </div>
          </>
        )}
        {note === null && justDecided && (
          <div className="up-next">
            <p className="up-next-label">{next ? 'Up next' : 'Nothing else is waiting for review.'}</p>
            {next && <p className="up-next-title">{next.title}</p>}
            <a className="button primary" href={next ? `#/releases/${next.id}` : '#/'}>
              {next ? 'Review next item' : 'Back to releases'}
            </a>
          </div>
        )}
        {note === null && !justDecided && (
          <div className="decision-actions">
            <button type="button" className="button" onClick={() => open('change')}>Change decision</button>
          </div>
        )}
      </section>
    );
  }

  if (mode === '') {
    return (
      <section className="decision" aria-labelledby="decision-heading">
        <h2 id="decision-heading" ref={heading} tabIndex={-1}>Your decision</h2>
        <div className="decision-actions">
          <button type="button" className="button primary" onClick={() => decide('Approved')}>Approve</button>
          <button type="button" className="button" onClick={() => open('request')}>Request changes</button>
        </div>
      </section>
    );
  }

  // Changing a decision starts with where it should go. A new request skips that step.
  const options: Decision[] = status === 'Approved'
    ? ['Changes requested', 'Pending review']
    : ['Approved', 'Pending review'];
  const outcome: Decision = mode === 'request' ? 'Changes requested' : target ?? options[0];

  return (
    <section className="decision" aria-labelledby="decision-heading">
      <h2 id="decision-heading" ref={heading} tabIndex={-1}>
        {mode === 'request' ? 'Request changes' : 'Change decision'}
      </h2>
      {mode === 'change' && (
        <fieldset className="outcomes">
          <legend>Change from “{status}” to</legend>
          {options.map((option) => (
            <label key={option}>
              <input
                type="radio"
                name="outcome"
                checked={outcome === option}
                onChange={() => {
                  setTarget(option);
                  setError('');
                }}
              />
              {option}
            </label>
          ))}
        </fieldset>
      )}
      <div className="decision-field">
        <label htmlFor="decision-text">{fieldLabels[outcome]}</label>
        <textarea
          id="decision-text"
          ref={input}
          rows={3}
          maxLength={1000}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setError('');
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'decision-hint decision-error' : 'decision-hint'}
        />
        {error && <p id="decision-error" className="field-error" role="alert">{error}</p>}
        <p id="decision-hint" className="field-hint">Your team will see this in the discussion.</p>
      </div>
      <div className="decision-submit">
        <button type="button" className="button primary" onClick={() => decide(outcome)}>
          {submitLabels[outcome]}
        </button>
        <button type="button" className="button quiet" onClick={close}>Cancel</button>
      </div>
    </section>
  );
}

const fieldLabels: Record<Decision, string> = {
  'Changes requested': 'What needs to change?',
  'Pending review': 'Why does it need another review?',
  Approved: 'Note (optional)',
};

const submitLabels: Record<Decision, string> = {
  'Changes requested': 'Request changes',
  'Pending review': 'Move back to review',
  Approved: 'Approve',
};

function ResultIcon({ approved }: { approved: boolean }) {
  return (
    <svg className="result-icon" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
      <circle cx="10" cy="10" r="10" />
      <path d={approved ? 'M5.8 10.4l2.8 2.8 5.6-6' : 'M10 5.2v5.8M10 14.3v.2'} />
    </svg>
  );
}

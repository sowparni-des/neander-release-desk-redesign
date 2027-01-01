import { useRef, useState } from 'react';
import type { Comment, Decision, Release } from './releases';
import { currentStatus, latestDecision, recordDecision, undoDecision } from './reviews';
import type { Reviews } from './reviews';
import { DateLabel } from './ui';
import { useUnsent } from './unsent';

interface Props {
  release: Release;
  reviews: Reviews;
  next?: Release;
}

export function DecisionPanel({ release, reviews, next }: Props) {
  // mode is '' (just the buttons), 'note' (approving with a note) or 'changes'.
  const [mode, setMode] = useUnsent(release.id, 'mode');
  const [text, setText] = useUnsent(release.id, 'decision');
  const [changing, setChanging] = useState(mode !== '');
  const [error, setError] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);

  const status = currentStatus(release, reviews);
  const mine = latestDecision(release.id, reviews);
  const decided = status === 'Approved' || status === 'Changes requested';

  // The buttons are swapped out as you use them, so move focus to what replaced them.
  const focusHeading = () => requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }));
  const focusInput = () => requestAnimationFrame(() => input.current?.focus({ preventScroll: true }));

  function open(nextMode: string) {
    setMode(nextMode);
    setError('');
    focusInput();
  }

  function close() {
    setMode('');
    setChanging(false);
    setError('');
    focusHeading();
  }

  function decide(decision: Decision) {
    if (decision === 'Changes requested' && !text.trim()) {
      setError('Say what needs to change so the owner can act on it.');
      input.current?.focus();
      return;
    }
    recordDecision(release.id, decision, mode ? text.trim() : '');
    setText('');
    close();
  }

  function undo(decision: Comment) {
    undoDecision(release.id);
    setText(decision.text);
    if (release.status === 'Pending review' && decision.text) {
      setMode(decision.decision === 'Approved' ? 'note' : 'changes');
    }
    focusHeading();
  }

  function changeDecision() {
    setChanging(true);
    if (status === 'Approved') open('changes');
    else focusHeading();
  }

  if (status === 'Draft') {
    return (
      <section className="decision" aria-labelledby="decision-heading">
        <h2 id="decision-heading">Still a draft</h2>
        <p>It isn’t ready for review yet. You can still comment.</p>
      </section>
    );
  }

  if (decided && !changing) {
    return (
      <section className="decision" data-result={status} aria-labelledby="decision-heading">
        <div className={mine ? 'result is-mine' : 'result'} key={mine?.date}>
          <h2 id="decision-heading" ref={heading} tabIndex={-1}>
            <ResultIcon approved={status === 'Approved'} />
            {!mine && status}
            {mine && (status === 'Approved' ? 'You approved this' : 'You requested changes')}
          </h2>
          {mine && <p className="result-date"><DateLabel date={mine.date} /></p>}
        </div>
        <div className="decision-actions">
          {mine ? (
            <>
              {next
                ? <a className="button primary" href={`#/releases/${next.id}`}>Next to review</a>
                : <a className="button primary" href="#/">All reviewed. Back to list</a>}
              <button type="button" className="button" onClick={() => undo(mine)}>Undo</button>
            </>
          ) : (
            <button type="button" className="button" onClick={changeDecision}>Change decision</button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="decision" aria-labelledby="decision-heading">
      <h2 id="decision-heading" ref={heading} tabIndex={-1}>
        {mode === 'changes' ? 'Request changes' : 'Your decision'}
      </h2>
      {mode && (
        <div className="decision-field">
          <label htmlFor="decision-text">
            {mode === 'changes' ? 'What needs to change?' : 'Note (optional)'}
          </label>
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
            aria-describedby={error ? 'decision-error' : undefined}
          />
          {error && <p id="decision-error" className="field-error" role="alert">{error}</p>}
        </div>
      )}
      <div className="decision-actions">
        {mode === 'changes' ? (
          <button type="button" className="button primary" onClick={() => decide('Changes requested')}>
            Send request
          </button>
        ) : (
          <button type="button" className="button primary" onClick={() => decide('Approved')}>Approve</button>
        )}
        {mode === '' && status !== 'Changes requested' && (
          <button type="button" className="button" onClick={() => open('changes')}>Request changes</button>
        )}
        {(mode !== '' || changing) && (
          <button type="button" className="button" onClick={close}>Cancel</button>
        )}
      </div>
      {mode === '' && (
        <button type="button" className="text-button" onClick={() => open('note')}>Approve with a note</button>
      )}
    </section>
  );
}

function ResultIcon({ approved }: { approved: boolean }) {
  return (
    <svg className="result-icon" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
      <circle cx="10" cy="10" r="10" />
      <path d={approved ? 'M5.8 10.4l2.8 2.8 5.6-6' : 'M10 5.2v5.8M10 14.3v.2'} />
    </svg>
  );
}

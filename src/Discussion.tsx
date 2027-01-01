import { useRef, useState } from 'react';
import type { Comment, Release } from './releases';
import { addComment } from './reviews';
import { DateLabel } from './ui';
import { useUnsent } from './unsent';

export function Discussion({ release, added }: { release: Release; added: Comment[] }) {
  const [text, setText] = useUnsent(release.id, 'comment');
  const [error, setError] = useState('');
  const input = useRef<HTMLTextAreaElement>(null);
  const entries: Comment[] = [...release.comments, ...added];

  function post() {
    if (!text.trim()) {
      setError('Write a comment first.');
      input.current?.focus();
      return;
    }
    addComment(release.id, text.trim());
    setText('');
    setError('');
  }

  return (
    <section className="discussion" aria-labelledby="discussion-heading">
      <h2 id="discussion-heading">Discussion</h2>
      <ol className="thread" aria-live="polite">
        {entries.map((entry, index) => (
          <li key={index} data-decision={entry.decision}>
            <div className="thread-meta">
              <strong>
                {entry.author}
                {entry.decision === 'Approved' && ' approved this release'}
                {entry.decision === 'Changes requested' && ' requested changes'}
                {entry.decision === 'Pending review' && ' moved this back to review'}
              </strong>
              <DateLabel date={entry.date} />
            </div>
            {entry.text && <p>{entry.text}</p>}
          </li>
        ))}
      </ol>
      <div className="composer">
        <label htmlFor="comment">Add a comment</label>
        <textarea
          id="comment"
          ref={input}
          rows={2}
          maxLength={1000}
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setError('');
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'comment-hint comment-error' : 'comment-hint'}
        />
        {error && <p id="comment-error" className="field-error" role="alert">{error}</p>}
        <div className="composer-footer">
          <p id="comment-hint">{release.owner} owns this release. Comments don’t change its status.</p>
          <button type="button" className="button" onClick={post}>Comment</button>
        </div>
      </div>
    </section>
  );
}

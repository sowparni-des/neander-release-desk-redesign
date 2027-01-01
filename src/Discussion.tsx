import { useRef, useState } from 'react';
import type { Comment, Release } from './releases';
import { addComment, deleteComment, editComment, restoreComment } from './reviews';
import { Avatar, DateLabel, DecisionIcon } from './ui';
import { useUnsent } from './unsent';

export function Discussion({ release, added }: { release: Release; added: Comment[] }) {
  const [text, setText] = useUnsent(release.id, 'comment');
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Comment | null>(null);
  const [deleted, setDeleted] = useState<Comment | null>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const undoButton = useRef<HTMLButtonElement>(null);

  function post() {
    if (!text.trim()) {
      setError('Write a comment first.');
      input.current?.focus();
      return;
    }
    addComment(release.id, text.trim());
    setText('');
    setError('');
    setDeleted(null);
  }

  function remove(comment: Comment) {
    deleteComment(release.id, comment);
    setDeleted(comment);
    requestAnimationFrame(() => undoButton.current?.focus({ preventScroll: true }));
  }

  return (
    <section className="discussion" aria-labelledby="discussion-heading">
      <h2 id="discussion-heading">Discussion</h2>
      <ol className="thread" aria-live="polite">
        {release.comments.map((entry) => (
          <Entry key={entry.date + entry.author} entry={entry} />
        ))}
        {added.map((entry) =>
          entry.date === editing?.date ? (
            <li key={entry.date}>
              <Avatar name={entry.author} />
              <CommentEditor
                comment={entry}
                onSave={(next) => {
                  editComment(release.id, entry, next);
                  setEditing(null);
                }}
                onCancel={() => setEditing(null)}
              />
            </li>
          ) : (
            // Decisions stay as they were recorded. Only plain comments can be changed.
            <Entry
              key={entry.date}
              entry={entry}
              onEdit={entry.decision ? undefined : () => setEditing(entry)}
              onDelete={entry.decision ? undefined : () => remove(entry)}
            />
          ),
        )}
      </ol>
      <div role="status">
        {deleted && (
          <p className="deleted">
            Comment deleted.
            <button
              type="button"
              className="link-button"
              ref={undoButton}
              onClick={() => {
                restoreComment(release.id, deleted);
                setDeleted(null);
              }}
            >
              Undo
            </button>
          </p>
        )}
      </div>
      <div className="composer">
        <label className="field-label" htmlFor="comment">
          Add a comment
        </label>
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
        {error && (
          <p id="comment-error" className="field-error" role="alert">
            {error}
          </p>
        )}
        <div className="composer-footer">
          <p id="comment-hint">{release.owner} owns this release. Comments don’t change its status.</p>
          <button type="button" className="button" onClick={post}>
            Comment
          </button>
        </div>
      </div>
    </section>
  );
}

interface EntryProps {
  entry: Comment;
  onEdit?: () => void;
  onDelete?: () => void;
}

function Entry({ entry, onEdit, onDelete }: EntryProps) {
  return (
    <li>
      {entry.decision ? <DecisionIcon decision={entry.decision} /> : <Avatar name={entry.author} />}
      <div>
        <div className="thread-meta">
          <strong>
            {entry.author}
            {entry.decision === 'Approved' && ' approved this release'}
            {entry.decision === 'Changes requested' && ' requested changes'}
            {entry.decision === 'Pending review' && ' moved this back to review'}
          </strong>
          <span>
            <DateLabel date={entry.date} />
            {entry.edited && ' (edited)'}
          </span>
        </div>
        {entry.text && <p>{entry.text}</p>}
        {onEdit && (
          <div className="thread-actions">
            <button type="button" className="link-button" aria-label="Edit your comment" onClick={onEdit}>
              Edit
            </button>
            <button type="button" className="link-button" aria-label="Delete your comment" onClick={onDelete}>
              Delete
            </button>
          </div>
        )}
      </div>
    </li>
  );
}

interface EditorProps {
  comment: Comment;
  onSave: (text: string) => void;
  onCancel: () => void;
}

function CommentEditor({ comment, onSave, onCancel }: EditorProps) {
  const [text, setText] = useState(comment.text);
  const [error, setError] = useState('');

  function save() {
    const next = text.trim();
    if (!next) setError('A comment can’t be empty. You can delete it instead.');
    else if (next === comment.text) onCancel();
    else onSave(next);
  }

  return (
    <div className="comment-editor">
      <label className="field-label" htmlFor="edit-comment">
        Edit your comment
      </label>
      <textarea
        id="edit-comment"
        autoFocus
        rows={3}
        maxLength={1000}
        value={text}
        onFocus={(event) => event.target.setSelectionRange(text.length, text.length)}
        onChange={(event) => {
          setText(event.target.value);
          setError('');
        }}
        onKeyDown={(event) => event.key === 'Escape' && onCancel()}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'edit-error' : undefined}
      />
      {error && (
        <p id="edit-error" className="field-error" role="alert">
          {error}
        </p>
      )}
      <div className="comment-editor-actions">
        <button type="button" className="button primary" onClick={save}>
          Save
        </button>
        <button type="button" className="button quiet" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}

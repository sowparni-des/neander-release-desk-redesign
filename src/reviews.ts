import { useSyncExternalStore } from 'react';
import type { Comment, Decision, Release } from './releases';

const storageKey = 'release-desk-reviews-v1';

// Comments and decisions share one timeline. Only entries with a decision change the status.
export type Reviews = Record<string, Comment[]>;

function readReviews(): Reviews {
  try {
    const value = window.localStorage.getItem(storageKey);
    const parsed = value ? JSON.parse(value) : null;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

let reviews = readReviews();
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

window.addEventListener('storage', (event) => {
  if (event.key === storageKey || event.key === null) {
    reviews = readReviews();
    notify();
  }
});

export function useReviews() {
  return useSyncExternalStore(subscribe, () => reviews);
}

function saveReviews(next: Reviews) {
  reviews = next;
  try {
    if (Object.keys(next).length > 0) {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    } else {
      window.localStorage.removeItem(storageKey);
    }
  } catch {
    // Keep the session usable when the browser blocks storage.
  }
  notify();
}

function addEntry(releaseId: string, entry: Pick<Comment, 'text' | 'decision'>) {
  const earlier = reviews[releaseId] ?? [];
  const added = { author: 'You', date: new Date().toISOString(), ...entry };
  saveReviews({ ...reviews, [releaseId]: [...earlier, added] });
}

export function addComment(releaseId: string, text: string) {
  addEntry(releaseId, { text });
}

export function recordDecision(releaseId: string, decision: Decision, text: string) {
  addEntry(releaseId, { text, decision });
}

export function editComment(releaseId: string, comment: Comment, text: string) {
  const entries = reviews[releaseId] ?? [];
  saveReviews({
    ...reviews,
    [releaseId]: entries.map((entry) => (entry === comment ? { ...entry, text, edited: true } : entry)),
  });
}

export function deleteComment(releaseId: string, comment: Comment) {
  const entries = reviews[releaseId] ?? [];
  saveReviews({ ...reviews, [releaseId]: entries.filter((entry) => entry !== comment) });
}

export function restoreComment(releaseId: string, comment: Comment) {
  const entries = [...(reviews[releaseId] ?? []), comment];
  saveReviews({ ...reviews, [releaseId]: entries.sort((a, b) => a.date.localeCompare(b.date)) });
}

export function setDecisionNote(releaseId: string, text: string) {
  const entries = reviews[releaseId] ?? [];
  const latest = latestDecision(releaseId, reviews);
  saveReviews({ ...reviews, [releaseId]: entries.map((entry) => (entry === latest ? { ...entry, text } : entry)) });
}

// Removes your latest decision, so the release goes back to the status it had before.
export function undoDecision(releaseId: string) {
  const entries = reviews[releaseId] ?? [];
  const index = entries.map((entry) => Boolean(entry.decision)).lastIndexOf(true);
  if (index === -1) return;
  const { [releaseId]: _, ...others } = reviews;
  const remaining = entries.filter((_, position) => position !== index);
  saveReviews(remaining.length ? { ...others, [releaseId]: remaining } : others);
}

export function resetReviews() {
  saveReviews({});
}

export function latestDecision(releaseId: string, reviews: Reviews) {
  return reviews[releaseId]?.filter((entry) => entry.decision).at(-1);
}

const priorityOrder = { High: 0, Medium: 1, Low: 2 };

// Most urgent first: by priority, then by the earliest review date.
export function byUrgency(a: Release, b: Release) {
  return priorityOrder[a.priority] - priorityOrder[b.priority] || a.reviewDate.localeCompare(b.reviewDate);
}

export function currentStatus(release: Release, reviews: Reviews) {
  return latestDecision(release.id, reviews)?.decision ?? release.status;
}

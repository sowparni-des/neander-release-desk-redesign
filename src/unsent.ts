import { useState } from 'react';

// Keeps half-written text while you move around the app in this tab.
const prefix = 'release-desk-unsent-';

export function useUnsent(releaseId: string, field: string) {
  const key = `${prefix}${releaseId}-${field}`;
  const [value, setValue] = useState(() => {
    try {
      return window.sessionStorage.getItem(key) ?? '';
    } catch {
      return '';
    }
  });

  function update(next: string) {
    setValue(next);
    try {
      if (next) window.sessionStorage.setItem(key, next);
      else window.sessionStorage.removeItem(key);
    } catch {
      // Storage can be blocked. The text still works until you leave the page.
    }
  }

  return [value, update] as const;
}

export function clearUnsent() {
  try {
    Object.keys(window.sessionStorage)
      .filter((key) => key.startsWith(prefix))
      .forEach((key) => window.sessionStorage.removeItem(key));
  } catch {
    // Nothing was stored.
  }
}

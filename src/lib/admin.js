// Admin mode unlocks the upload UI (Uploader, TokenPanel, SiteDetails).
//
// It is a UX boundary, not a security boundary. Anyone who finds the URL
// can *see* the upload form, but they still need a GitHub token to commit
// anything — and that token lives only in the admin's own browser.
//
// Unlock:  visit any URL with ?admin      (e.g. /?admin)
// Lock:    visit any URL with ?admin=0    (e.g. /?admin=0)
// The unlock sticks via localStorage on that browser until locked again.

const ADMIN_KEY = 'sovereign_admin';

export function enableAdmin() {
  try {
    localStorage.setItem(ADMIN_KEY, '1');
  } catch {
    // storage unavailable (private mode, etc.) — flag won't persist
  }
}

export function disableAdmin() {
  try {
    localStorage.removeItem(ADMIN_KEY);
  } catch {
    // ignore
  }
}

export function isAdmin() {
  try {
    const qs = new URLSearchParams(window.location.search);
    if (qs.get('admin') === '0') {
      disableAdmin();
      return false;
    }
    if (qs.has('admin')) {
      enableAdmin();
      return true;
    }
  } catch {
    // URL parsing failed — fall through to localStorage check
  }

  try {
    return localStorage.getItem(ADMIN_KEY) === '1';
  } catch {
    return false;
  }
}
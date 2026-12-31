// Per-app download-code unlock state, persisted in localStorage.
//
// Once a visitor enters the correct code for an app, that browser stops
// asking. This is a speed bump, not security: the code lives in the
// compiled client bundle and the APK URL (/downloads/apks/<file>) is
// publicly reachable. It is only meant to keep casual visitors honest.

const PREFIX = 'sovereign_unlock_';

export function isUnlocked(appId) {
  try {
    return localStorage.getItem(PREFIX + appId) === '1';
  } catch {
    return false;
  }
}

export function markUnlocked(appId) {
  try {
    localStorage.setItem(PREFIX + appId, '1');
  } catch {
    // storage unavailable (private mode, etc.) — unlock won't persist
  }
}

export function resetUnlock(appId) {
  try {
    localStorage.removeItem(PREFIX + appId);
  } catch {
    // ignore
  }
}
const PREFS_KEY = 'fuelguard_user_prefs_v1';
const DEVICE_KEY = 'fuelguard_trusted_device_v1';

export function loadUserPreferences(profileKey = 'default') {
try {
const raw = localStorage.getItem(PREFS_KEY);
const parsed = raw ? JSON.parse(raw) : {};
return parsed[profileKey] || {
  activeTab: 'overview',
  compactTables: false,
  lastLoginEmail: '',
};
} catch {
return { activeTab: 'overview', compactTables: false, lastLoginEmail: '' };
}
}

export function saveUserPreferences(profileKey = 'default', patch = {}) {
try {
const raw = localStorage.getItem(PREFS_KEY);
const parsed = raw ? JSON.parse(raw) : {};
parsed[profileKey] = {
  ...(parsed[profileKey] || {}),
  ...patch,
  updatedAt: new Date().toISOString(),
};
localStorage.setItem(PREFS_KEY, JSON.stringify(parsed));
} catch {
// Ignore storage quota or private-mode errors
}
}

export function setTrustedDevicePreference(enabled, identifier = '') {
try {
if (!enabled) {
  localStorage.removeItem(DEVICE_KEY);
  return;
}
localStorage.setItem(
  DEVICE_KEY,
  JSON.stringify({
    trusted: true,
    identifier,
    rememberedAt: new Date().toISOString(),
  })
);
} catch {
// Ignore storage errors
}
}

export function getTrustedDevicePreference() {
try {
const raw = localStorage.getItem(DEVICE_KEY);
return raw ? JSON.parse(raw) : null;
} catch {
return null;
}
}

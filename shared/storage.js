// Default settings for the extension
const DEFAULT_SETTINGS = Object.freeze({
  language: 'python',
  theme: 'dark',
  fontSize: 14,
  autoSave: true,
});

// Get a value from chrome.storage.local by key
export function get(key) {
  return new Promise((resolve) => {
    chrome.storage.local.get(key, (result) => {
      if (key === null) {
        resolve(result);
      } else {
        resolve(result?.[key] ?? null);
      }
    });
  });
}

// Set a key-value pair in chrome.storage.local
export function set(key, value) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ [key]: value }, resolve);
  });
}

// Remove a key (or array of keys) from chrome.storage.local
export function remove(key) {
  return new Promise((resolve) => {
    chrome.storage.local.remove(key, resolve);
  });
}

// Get saved code for a specific problem
export function getProblemCode(problemId) {
  return get(`problem_${problemId}`);
}

// Save code for a specific problem
export function saveProblemCode(problemId, code) {
  return set(`problem_${problemId}`, code);
}

// Get user settings with defaults applied
export function getSettings() {
  return get('settings').then((saved) => {
    if (!saved) {
      return { ...DEFAULT_SETTINGS };
    }
    return { ...DEFAULT_SETTINGS, ...saved };
  });
}

// Save user settings
export function saveSettings(settings) {
  return set('settings', settings);
}

// Get virtual file system data for a problem
export function getVFS(problemId) {
  return get(`vfs_${problemId}`);
}

// Save virtual file system data for a problem
export function saveVFS(problemId, data) {
  return set(`vfs_${problemId}`, data);
}

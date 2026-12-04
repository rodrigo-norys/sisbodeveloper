export const SETTINGS_FILE = '.claude/settings.json';
export const LOCAL_SETTINGS_FILE = '.claude/settings.local.json';

export function parseSettings(text) {
  if (text === null) return { settings: null, error: null };
  try {
    const settings = JSON.parse(text);
    if (settings === null || typeof settings !== 'object' || Array.isArray(settings)) {
      return { settings: null, error: 'not a JSON object' };
    }
    return { settings, error: null };
  } catch (error) {
    return { settings: null, error: `invalid JSON: ${error.message}` };
  }
}

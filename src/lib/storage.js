const KEY = 'mvc_prefs_v1';

const DEFAULT_SERVER_URL = 'https://call-dos-cria-2.onrender.com';

const defaults = {
  nickname: '',
  roomCode: '',
  serverUrl: DEFAULT_SERVER_URL,
  audioInputId: '',
  audioOutputId: '',
  micSensitivity: 65,
  micVolume: 100,
  speakerVolume: 100,
  turnEnabled: false,
  turnUrls: '',
  turnUsername: '',
  turnCredential: '',
};

export { DEFAULT_SERVER_URL };

export function loadPrefs() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...defaults };
    const parsed = JSON.parse(raw);
    const merged = { ...defaults, ...parsed };
    // Migra valores antigos/placeholder para o servidor padrão (Render)
    if (
      !merged.serverUrl ||
      merged.serverUrl === 'http://localhost:3001' ||
      merged.serverUrl.includes('SEU-APP.onrender.com') ||
      merged.serverUrl === 'https://call-dos-cria.onrender.com'
    ) {
      merged.serverUrl = DEFAULT_SERVER_URL;
    }
    return merged;
  } catch {
    return { ...defaults };
  }
}

export function savePrefs(patch) {
  const current = loadPrefs();
  const next = { ...current, ...patch };
  localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

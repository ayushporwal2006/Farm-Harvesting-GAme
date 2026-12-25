const SAVE_KEY = 'sunny_acres_pro_save_v1';

const Storage = {
  save(state) {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('Could not save game:', err);
    }
  },
  load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      console.warn('Could not load save:', err);
      return null;
    }
  },
  clear() {
    localStorage.removeItem(SAVE_KEY);
  }
};

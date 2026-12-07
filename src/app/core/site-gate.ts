const SITE_PASSWORD = 'retro';
const UNLOCKED_KEY = 'retro-site-unlocked';
const UNLOCKED_VALUE = '1';

export const isSiteUnlocked = (): boolean => {
  try {
    return localStorage.getItem(UNLOCKED_KEY) === UNLOCKED_VALUE;
  } catch {
    return false;
  }
};

export const unlockSite = (password: string): boolean => {
  if (password.trim().toLowerCase() !== SITE_PASSWORD) {
    return false;
  }
  try {
    localStorage.setItem(UNLOCKED_KEY, UNLOCKED_VALUE);
  } catch {
    return true;
  }
  return true;
};

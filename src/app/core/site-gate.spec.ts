import { isSiteUnlocked, unlockSite } from './site-gate';

describe('site gate', () => {
  afterEach(() => localStorage.clear());

  it('stays locked with a wrong password', () => {
    expect(unlockSite('falsch')).toBe(false);
    expect(isSiteUnlocked()).toBe(false);
  });

  it('unlocks with the password and remembers it', () => {
    expect(unlockSite(' Retro ')).toBe(true);
    expect(isSiteUnlocked()).toBe(true);
  });
});

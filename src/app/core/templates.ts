import { RetroSettings, TemplateDef } from './model';

export const DEFAULT_SETTINGS: RetroSettings = {
  anonymous: false,
  enabledPhases: { checkin: true, review: true },
  checkInQuestion: 'Wie geht es dir mit dem letzten Sprint? (1 = schlecht, 5 = super)',
  timerMinutes: { checkin: 2, retro: 7 },
};

const settings = (overrides: Partial<RetroSettings> = {}): RetroSettings => ({
  ...DEFAULT_SETTINGS,
  ...overrides,
  enabledPhases: { ...DEFAULT_SETTINGS.enabledPhases, ...overrides.enabledPhases },
  timerMinutes: { ...DEFAULT_SETTINGS.timerMinutes, ...overrides.timerMinutes },
});

export const TEMPLATES: TemplateDef[] = [
  {
    id: 'good-bad-better',
    name: 'Gut, Schlecht, Besser machen',
    description: 'Unsere Standard-Retro',
    columns: [
      { name: 'Lief gut', prompt: 'Was lief gut?', color: '#2f9e44' },
      { name: 'Lief schlecht', prompt: 'Was lief schlecht?', color: '#e03131' },
      { name: 'Besser machen', prompt: 'Was können wir besser machen?', color: '#1971c2' },
    ],
    settings: settings(),
  },
  {
    id: 'start-stop-continue',
    name: 'Start, Stop, Continue',
    description: 'Standard-Sprint-Retro',
    columns: [
      { name: 'Anfangen', prompt: 'Was sollten wir anfangen?', color: '#2f9e44' },
      { name: 'Aufhören', prompt: 'Womit sollten wir aufhören?', color: '#e03131' },
      { name: 'Beibehalten', prompt: 'Was sollten wir beibehalten?', color: '#1971c2' },
    ],
    settings: settings(),
  },
  {
    id: 'mad-sad-glad',
    name: 'Mad, Sad, Glad',
    description: 'Stimmung und Zusammenarbeit',
    columns: [
      { name: 'Wütend', prompt: 'Was hat dich geärgert?', color: '#e03131' },
      { name: 'Traurig', prompt: 'Was hat dich enttäuscht?', color: '#1971c2' },
      { name: 'Froh', prompt: 'Was hat dich gefreut?', color: '#2f9e44' },
    ],
    settings: settings(),
  },
  {
    id: '4l',
    name: '4L',
    description: 'Nach Projekten oder Releases',
    columns: [
      { name: 'Liked', prompt: 'Was hat dir gefallen?', color: '#2f9e44' },
      { name: 'Learned', prompt: 'Was hast du gelernt?', color: '#1971c2' },
      { name: 'Lacked', prompt: 'Was hat gefehlt?', color: '#e03131' },
      { name: 'Longed for', prompt: 'Was hättest du dir gewünscht?', color: '#9c36b5' },
    ],
    settings: settings(),
  },
  {
    id: 'sailboat',
    name: 'Segelboot',
    description: 'Ziele und Risiken',
    columns: [
      { name: 'Wind', prompt: 'Was treibt uns an?', color: '#2f9e44' },
      { name: 'Anker', prompt: 'Was bremst uns?', color: '#e03131' },
      { name: 'Riffe', prompt: 'Welche Risiken siehst du?', color: '#f08c00' },
      { name: 'Insel', prompt: 'Wo wollen wir hin?', color: '#1971c2' },
    ],
    settings: settings(),
  },
  {
    id: 'starfish',
    name: 'Starfish',
    description: 'Feinere Variante von Start, Stop, Continue',
    columns: [
      { name: 'Mehr', prompt: 'Wovon brauchen wir mehr?', color: '#2f9e44' },
      { name: 'Weniger', prompt: 'Wovon brauchen wir weniger?', color: '#f08c00' },
      { name: 'Weiter so', prompt: 'Was soll bleiben?', color: '#1971c2' },
      { name: 'Anfangen', prompt: 'Was sollten wir anfangen?', color: '#0c8599' },
      { name: 'Aufhören', prompt: 'Womit sollten wir aufhören?', color: '#e03131' },
    ],
    settings: settings(),
  },
  {
    id: 'lean-coffee',
    name: 'Lean Coffee',
    description: 'Offene Runde ohne festes Thema',
    columns: [{ name: 'Themen', prompt: 'Worüber möchtest du sprechen?', color: '#1971c2' }],
    settings: settings({ enabledPhases: { checkin: false, review: true } }),
  },
];

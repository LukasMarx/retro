import { RetroSettings, TemplateDef } from './model';

const DEFAULT_VOTES_PER_PERSON = 3;

export const DEFAULT_SETTINGS: RetroSettings = {
  anonymous: false,
  votesPerPerson: DEFAULT_VOTES_PER_PERSON,
  allowMultiVote: true,
  enabledPhases: { checkin: true, review: true, group: true, vote: true },
  checkInQuestion: 'Wie geht es dir mit dem letzten Sprint? (1 = schlecht, 5 = super)',
  groupingOpen: true,
  lateCards: false,
  timerMinutes: { checkin: 2, collect: 7, group: 5, vote: 3, discuss: 5 },
};

const settings = (overrides: Partial<RetroSettings> = {}): RetroSettings => ({
  ...DEFAULT_SETTINGS,
  ...overrides,
  enabledPhases: { ...DEFAULT_SETTINGS.enabledPhases, ...overrides.enabledPhases },
  timerMinutes: { ...DEFAULT_SETTINGS.timerMinutes, ...overrides.timerMinutes },
});

export const TEMPLATES: TemplateDef[] = [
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
    id: 'went-well',
    name: 'Lief gut, Lief schlecht, Ideen',
    description: 'Einstieg für neue Teams',
    columns: [
      { name: 'Lief gut', prompt: 'Was lief gut?', color: '#2f9e44' },
      { name: 'Lief schlecht', prompt: 'Was lief schlecht?', color: '#e03131' },
      { name: 'Ideen', prompt: 'Was könnten wir ausprobieren?', color: '#f08c00' },
      { name: 'Danke', prompt: 'Wem möchtest du danken?', color: '#9c36b5' },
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
    settings: settings({ enabledPhases: { checkin: false, review: true, group: false, vote: true } }),
  },
];

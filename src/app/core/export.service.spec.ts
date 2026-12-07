import { CURRENT_FORMAT_VERSION, exportFileName, parseImport, toJson, toMarkdown } from './export-format';
import { ActionItem, RoomSnapshot } from './model';
import { DEFAULT_SETTINGS } from './templates';

const action = (id: string, status: ActionItem['status'], openSinceRetros = 0): ActionItem => ({
  id,
  title: `Maßnahme ${id}`,
  description: 'Beschreibung',
  owner: 'Alex',
  dueDate: '2026-12-01',
  status,
  discardReason: 'alt',
  openSinceRetros,
  linearUrl: '',
  createdAt: 1,
  imported: false,
});

const snapshot = (anonymous = false): RoomSnapshot => ({
  meta: {
    title: 'Sprint 12 Rückblick',
    phase: 'close',
    settings: { ...DEFAULT_SETTINGS, anonymous },
    columns: [{ id: 'c1', name: 'Gut', prompt: '', color: '#000' }],
    checkInRevealed: true,
    cardsHidden: false,
    timer: { endsAt: null, pausedRemainingMs: null, durationMs: 0 },
    closedAt: null,
    createdAt: Date.UTC(2026, 10, 26, 12),
    previousRetroTitle: null,
  },
  cards: [
    { id: 'k1', columnId: 'c1', text: 'Deployments sind schneller', authorName: 'Birgit', createdAt: 1 },
    { id: 'k2', columnId: 'c1', text: 'Weniger Meetings', authorName: 'Chris', createdAt: 2 },
  ],
  checkIn: { 'voter-secret': 4 },
  roti: { 'voter-secret': 5 },
  actionItems: [action('a1', 'open'), action('a2', 'in_progress', 2), action('a3', 'done'), action('a4', 'discarded')],
  moderators: ['mod-secret'],
});

describe('export', () => {
  it('roundtrips open and in-progress action items', () => {
    const result = parseImport(JSON.stringify(toJson(snapshot())));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.title).toBe('Sprint 12 Rückblick');
      expect(result.items.map((item) => item.id)).toEqual(['a1', 'a2']);
      expect(result.items.map((item) => item.openSinceRetros)).toEqual([1, 3]);
      expect(result.items.every((item) => item.imported && item.discardReason === '')).toBe(true);
    }
  });

  it('writes the format version and no identities', () => {
    const json = JSON.stringify(toJson(snapshot()));
    expect(toJson(snapshot()).formatVersion).toBe(CURRENT_FORMAT_VERSION);
    expect(json).not.toContain('voter-secret');
    expect(json).not.toContain('mod-secret');
  });

  it('rejects newer format versions', () => {
    const result = parseImport(JSON.stringify({ formatVersion: CURRENT_FORMAT_VERSION + 1, actionItems: [] }));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain('neueren Version');
    }
  });

  it('rejects invalid JSON and missing format version', () => {
    expect(parseImport('kein json').ok).toBe(false);
    expect(parseImport('{"actionItems": []}').ok).toBe(false);
  });

  it('omits author names in anonymous mode', () => {
    const anonymous = snapshot(true);
    expect(JSON.stringify(toJson(anonymous))).not.toContain('Birgit');
    expect(toMarkdown(anonymous)).not.toContain('Birgit');
    expect(toMarkdown(snapshot())).toContain('Birgit');
  });

  it('renders action items and the cards per column in markdown', () => {
    const markdown = toMarkdown(snapshot());
    expect(markdown).toContain('Maßnahme a1');
    expect(markdown).toContain('### Gut');
    expect(markdown).toContain('- Deployments sind schneller (Birgit)');
    expect(markdown.indexOf('Deployments')).toBeLessThan(markdown.indexOf('Weniger Meetings'));
  });

  it('still imports action items from format version 1', () => {
    const legacy = { formatVersion: 1, title: 'Alt', actionItems: [{ ...action('a9', 'open'), sourceTopicId: 't1', sourceTopicTitle: 'Thema' }] };
    const result = parseImport(JSON.stringify(legacy));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.items.map((item) => item.id)).toEqual(['a9']);
    }
  });

  it('builds a slugged file name', () => {
    expect(exportFileName(snapshot(), 'md', Date.UTC(2026, 10, 26))).toBe('retro-2026-11-26-sprint-12-rueckblick.md');
  });
});

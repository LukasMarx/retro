import { ACTION_STATUS_LABELS, ActionItem, ColumnDef, RetroSettings, RoomSnapshot } from './model';
import { topicsOf, voteTotals } from './topics';

export const CURRENT_FORMAT_VERSION = 1;

const IMPORTABLE_STATUSES: ActionItem['status'][] = ['open', 'in_progress'];
const SCALE_VALUES = [1, 2, 3, 4, 5];
const TITLE_FALLBACK = 'retro';
const DATE_LENGTH = 10;
const SLUG_MAX_LENGTH = 50;
const UMLAUT_REPLACEMENTS: Record<string, string> = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss' };

export interface ExportedCard {
  id: string;
  columnId: string;
  groupId: string | null;
  text: string;
  authorName: string | null;
  createdAt: number;
  note: string;
  discussedAt: number | null;
  votes: number;
}

export interface ExportedGroup {
  id: string;
  title: string;
  createdAt: number;
  note: string;
  discussedAt: number | null;
  votes: number;
}

export interface RetroExport {
  formatVersion: number;
  exportedAt: string;
  title: string;
  createdAt: number;
  columns: ColumnDef[];
  settings: RetroSettings;
  cards: ExportedCard[];
  groups: ExportedGroup[];
  actionItems: ActionItem[];
  checkIn: number[];
  roti: number[];
}

export type ImportResult = { ok: true; items: ActionItem[]; title: string | null } | { ok: false; error: string };

export const average = (values: number[]): number | null =>
  values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;

export const formatAverage = (values: number[]): string => {
  const mean = average(values);
  return mean === null ? '–' : mean.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
};

const isoDate = (timestamp: number): string => new Date(timestamp).toISOString().slice(0, DATE_LENGTH);

const germanDate = (timestamp: number): string => new Date(timestamp).toLocaleDateString('de-DE');

export const exportFileName = (snapshot: RoomSnapshot, extension: 'md' | 'json', now = Date.now()): string => {
  const slug = snapshot.meta.title
    .toLowerCase()
    .replace(/[äöüß]/g, (char) => UMLAUT_REPLACEMENTS[char])
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, SLUG_MAX_LENGTH)
    .replace(/-+$/, '');
  return `retro-${isoDate(now)}-${slug || TITLE_FALLBACK}.${extension}`;
};

export const toJson = (snapshot: RoomSnapshot, now = Date.now()): RetroExport => {
  const totals = voteTotals(snapshot.votes);
  const anonymous = snapshot.meta.settings.anonymous;
  return {
    formatVersion: CURRENT_FORMAT_VERSION,
    exportedAt: new Date(now).toISOString(),
    title: snapshot.meta.title,
    createdAt: snapshot.meta.createdAt,
    columns: snapshot.meta.columns,
    settings: snapshot.meta.settings,
    cards: snapshot.cards.map((card) => ({
      id: card.id,
      columnId: card.columnId,
      groupId: card.groupId,
      text: card.text,
      authorName: anonymous ? null : card.authorName,
      createdAt: card.createdAt,
      note: card.note,
      discussedAt: card.discussedAt,
      votes: totals[card.id] ?? 0,
    })),
    groups: snapshot.groups.map((group) => ({
      id: group.id,
      title: group.title,
      createdAt: group.createdAt,
      note: group.note,
      discussedAt: group.discussedAt,
      votes: totals[group.id] ?? 0,
    })),
    actionItems: snapshot.actionItems,
    checkIn: Object.values(snapshot.checkIn),
    roti: Object.values(snapshot.roti),
  };
};

const actionItemMarkdown = (item: ActionItem): string => {
  const details = [
    ACTION_STATUS_LABELS[item.status],
    item.owner ? `Verantwortlich: ${item.owner}` : 'Ohne Verantwortliche',
    item.dueDate ? `fällig am ${item.dueDate}` : null,
    item.openSinceRetros > 0 ? `seit ${item.openSinceRetros} Retros offen` : null,
    item.status === 'discarded' && item.discardReason ? `Grund: ${item.discardReason}` : null,
  ].filter(Boolean);
  const link = item.linearUrl ? ` ([Ticket](${item.linearUrl}))` : '';
  return `- **${item.title}**${link} – ${details.join(', ')}`;
};

export const toMarkdown = (snapshot: RoomSnapshot): string => {
  const { meta } = snapshot;
  const anonymous = meta.settings.anonymous;
  const totals = voteTotals(snapshot.votes);
  const checkInValues = Object.values(snapshot.checkIn);
  const rotiValues = Object.values(snapshot.roti);
  const cardLine = (text: string, author: string | null): string =>
    `- ${text.replace(/\s*\n\s*/g, ' ')}${!anonymous && author ? ` (${author})` : ''}`;

  const out: string[] = [`# ${meta.title}`, '', `Retro vom ${germanDate(meta.createdAt)}`, ''];

  out.push('## Maßnahmen', '');
  out.push(...(snapshot.actionItems.length ? snapshot.actionItems.map(actionItemMarkdown) : ['Keine Maßnahmen vereinbart.']), '');

  out.push('## Themen', '');
  const topics = topicsOf(snapshot);
  if (!topics.length) {
    out.push('Keine Themen.', '');
  }
  for (const topic of topics) {
    out.push(`### ${topic.title} (${topic.votes} Stimmen)`, '');
    if (topic.note) {
      out.push(`Notiz: ${topic.note}`, '');
    }
    out.push(...topic.cards.map((card) => cardLine(card.text, card.authorName)), '');
  }

  out.push('## Alle Karten', '');
  for (const column of meta.columns) {
    out.push(`### ${column.name}`, '');
    const cards = snapshot.cards.filter((card) => card.columnId === column.id);
    out.push(
      ...(cards.length
        ? cards.map((card) => cardLine(card.text, card.authorName).concat(totals[card.id] ? ` [${totals[card.id]} Stimmen]` : ''))
        : ['Keine Karten.']),
      '',
    );
  }

  out.push('## Check-in', '');
  if (checkInValues.length) {
    out.push(`Durchschnitt: ${formatAverage(checkInValues)} (${checkInValues.length} Antworten)`, '');
    out.push(...SCALE_VALUES.map((value) => `- ${value}: ${checkInValues.filter((entry) => entry === value).length}`), '');
  } else {
    out.push('Kein Check-in.', '');
  }

  out.push('## ROTI', '');
  out.push(rotiValues.length ? `Durchschnitt: ${formatAverage(rotiValues)} (${rotiValues.length} Bewertungen)` : 'Keine Bewertungen.', '');

  return out.join('\n');
};

export const parseImport = (text: string): ImportResult => {
  let data: Partial<RetroExport> | null;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Die Datei ist keine gültige JSON-Datei.' };
  }
  if (!data || typeof data !== 'object' || typeof data.formatVersion !== 'number') {
    return { ok: false, error: 'Die Datei ist kein Export dieses Retro-Tools (formatVersion fehlt).' };
  }
  if (data.formatVersion > CURRENT_FORMAT_VERSION) {
    return {
      ok: false,
      error: 'Diese Datei stammt aus einer neueren Version des Retro-Tools. Bitte aktualisiere das Tool und versuche es erneut.',
    };
  }
  if (!Array.isArray(data.actionItems)) {
    return { ok: false, error: 'Die Datei enthält keine Maßnahmen.' };
  }
  const items = data.actionItems
    .filter((item) => IMPORTABLE_STATUSES.includes(item?.status))
    .map(
      (item): ActionItem => ({
        ...item,
        description: item.description ?? '',
        owner: item.owner ?? '',
        dueDate: item.dueDate ?? null,
        linearUrl: item.linearUrl ?? '',
        discardReason: '',
        openSinceRetros: (item.openSinceRetros ?? 0) + 1,
        imported: true,
      }),
    );
  return { ok: true, items, title: typeof data.title === 'string' ? data.title : null };
};

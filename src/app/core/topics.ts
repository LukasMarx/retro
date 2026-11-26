import { Card, RoomSnapshot, Topic, VoteMap } from './model';

const TITLE_PREVIEW_LENGTH = 60;

export const previewTitle = (text: string): string =>
  text.length > TITLE_PREVIEW_LENGTH ? `${text.slice(0, TITLE_PREVIEW_LENGTH).trimEnd()}…` : text;

export const voteTotals = (votes: Record<string, VoteMap>): Record<string, number> => {
  const totals: Record<string, number> = {};
  for (const voter of Object.values(votes)) {
    for (const [targetId, count] of Object.entries(voter)) {
      totals[targetId] = (totals[targetId] ?? 0) + count;
    }
  }
  return totals;
};

export const usedVotes = (votes: VoteMap | undefined): number =>
  Object.values(votes ?? {}).reduce((sum, count) => sum + count, 0);

export const isCardVisible = (card: Card, ownCardIds: string[]): boolean =>
  card.revealed || ownCardIds.includes(card.id);

export const topicsOf = (snapshot: RoomSnapshot): Topic[] => {
  const totals = voteTotals(snapshot.votes);
  const groupTopics: Topic[] = snapshot.groups
    .map((group) => ({
      id: group.id,
      kind: 'group' as const,
      title: group.title,
      cards: snapshot.cards.filter((card) => card.groupId === group.id),
      votes: totals[group.id] ?? 0,
      note: group.note,
      discussedAt: group.discussedAt,
      createdAt: group.createdAt,
    }))
    .filter((topic) => topic.cards.length > 0);
  const cardTopics: Topic[] = snapshot.cards
    .filter((card) => !card.groupId || !snapshot.groups.some((group) => group.id === card.groupId))
    .map((card) => ({
      id: card.id,
      kind: 'card' as const,
      title: previewTitle(card.text),
      cards: [card],
      votes: totals[card.id] ?? 0,
      note: card.note,
      discussedAt: card.discussedAt,
      createdAt: card.createdAt,
    }));
  return [...groupTopics, ...cardTopics].sort((a, b) => b.votes - a.votes || a.createdAt - b.createdAt);
};

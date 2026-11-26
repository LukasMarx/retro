export const PHASES = ['lobby', 'checkin', 'review', 'collect', 'reveal', 'group', 'vote', 'discuss', 'close'] as const;

export type Phase = (typeof PHASES)[number];

export type OptionalPhase = 'checkin' | 'review' | 'group' | 'vote';

export const PHASE_LABELS: Record<Phase, string> = {
  lobby: 'Lobby',
  checkin: 'Check-in',
  review: 'Rückblick Maßnahmen',
  collect: 'Sammeln',
  reveal: 'Aufdecken',
  group: 'Gruppieren',
  vote: 'Abstimmen',
  discuss: 'Diskutieren',
  close: 'Abschluss',
};

export interface ColumnDef {
  id: string;
  name: string;
  prompt: string;
  color: string;
}

export interface RetroSettings {
  anonymous: boolean;
  votesPerPerson: number;
  allowMultiVote: boolean;
  enabledPhases: Record<OptionalPhase, boolean>;
  checkInQuestion: string;
  groupingOpen: boolean;
  lateCards: boolean;
  timerMinutes: Partial<Record<Phase, number>>;
}

export interface TemplateDef {
  id: string;
  name: string;
  description: string;
  columns: Omit<ColumnDef, 'id'>[];
  settings: RetroSettings;
}

export interface TimerState {
  endsAt: number | null;
  pausedRemainingMs: number | null;
  durationMs: number;
}

export interface RetroMeta {
  title: string;
  phase: Phase;
  settings: RetroSettings;
  columns: ColumnDef[];
  focusTopicId: string | null;
  checkInRevealed: boolean;
  timer: TimerState;
  locked: boolean;
  closedAt: number | null;
  createdAt: number;
  previousRetroTitle: string | null;
}

export interface Card {
  id: string;
  columnId: string;
  groupId: string | null;
  text: string;
  authorName: string | null;
  revealed: boolean;
  createdAt: number;
  note: string;
  discussedAt: number | null;
}

export interface Group {
  id: string;
  title: string;
  createdAt: number;
  note: string;
  discussedAt: number | null;
}

export type ActionStatus = 'open' | 'in_progress' | 'done' | 'discarded';

export const ACTION_STATUS_LABELS: Record<ActionStatus, string> = {
  open: 'Offen',
  in_progress: 'In Arbeit',
  done: 'Erledigt',
  discarded: 'Verworfen',
};

export interface ActionItem {
  id: string;
  title: string;
  description: string;
  owner: string;
  dueDate: string | null;
  status: ActionStatus;
  discardReason: string;
  openSinceRetros: number;
  linearUrl: string;
  sourceTopicId: string | null;
  sourceTopicTitle: string | null;
  createdAt: number;
  imported: boolean;
}

export type VoteMap = Record<string, number>;

export interface RoomSnapshot {
  meta: RetroMeta;
  cards: Card[];
  groups: Group[];
  votes: Record<string, VoteMap>;
  ready: Record<string, Phase>;
  checkIn: Record<string, number>;
  roti: Record<string, number>;
  actionItems: ActionItem[];
  moderators: string[];
}

export interface Peer {
  clientId: string;
  name: string;
  color: string;
  typing: boolean;
  isSelf: boolean;
}

export interface Topic {
  id: string;
  kind: 'card' | 'group';
  title: string;
  cards: Card[];
  votes: number;
  note: string;
  discussedAt: number | null;
  createdAt: number;
}

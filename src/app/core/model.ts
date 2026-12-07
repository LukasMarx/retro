export const PHASES = ['lobby', 'checkin', 'review', 'retro', 'close'] as const;

export type Phase = (typeof PHASES)[number];

export type OptionalPhase = 'checkin' | 'review';

export const PHASE_LABELS: Record<Phase, string> = {
  lobby: 'Lobby',
  checkin: 'Stimmungsbild',
  review: 'Rückblick',
  retro: 'Retro',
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
  enabledPhases: Record<OptionalPhase, boolean>;
  checkInQuestion: string;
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
  checkInRevealed: boolean;
  cardsHidden: boolean;
  timer: TimerState;
  closedAt: number | null;
  createdAt: number;
  previousRetroTitle: string | null;
}

export interface Card {
  id: string;
  columnId: string;
  text: string;
  authorName: string | null;
  createdAt: number;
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
  createdAt: number;
  imported: boolean;
}

export interface RoomSnapshot {
  meta: RetroMeta;
  cards: Card[];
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

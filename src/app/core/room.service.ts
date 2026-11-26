import { Injectable, computed, inject, signal } from '@angular/core';
import * as Y from 'yjs';
import { WebrtcProvider } from 'y-webrtc';
import { IndexeddbPersistence } from 'y-indexeddb';
import { IdentityService, RoomIdentity } from './identity.service';
import { newId, newPassword } from './ids';
import { ActionItem, Card, Group, Peer, Phase, RetroMeta, RoomSnapshot, TemplateDef, VoteMap } from './model';

const SIGNALING_META_NAME = 'retro-signaling';
const FALLBACK_SIGNALING_URL = 'ws://localhost:4444';
const MAX_PEER_CONNECTIONS = 40;
const ROOM_NAME_PREFIX = 'pixxio-retro-';

interface YParts {
  meta: Y.Map<unknown>;
  cards: Y.Map<Card>;
  groups: Y.Map<Group>;
  votes: Y.Map<VoteMap>;
  ready: Y.Map<Phase>;
  checkIn: Y.Map<number>;
  roti: Y.Map<number>;
  actionItems: Y.Map<ActionItem>;
  moderators: Y.Map<boolean>;
}

interface AwarenessUser {
  clientId: string;
  name: string;
  color: string;
}

export const signalingUrls = (): string[] => {
  const content = document.querySelector<HTMLMetaElement>(`meta[name="${SIGNALING_META_NAME}"]`)?.content;
  const urls = (content ?? '')
    .split(',')
    .map((url) => url.trim())
    .filter(Boolean);
  return urls.length ? urls : [FALLBACK_SIGNALING_URL];
};

@Injectable({ providedIn: 'root' })
export class RoomService {
  private readonly identityService = inject(IdentityService);

  private doc: Y.Doc | null = null;
  private provider: WebrtcProvider | null = null;
  private persistence: IndexeddbPersistence | null = null;

  public readonly roomId = signal<string | null>(null);
  public readonly password = signal<string | null>(null);
  public readonly identity = signal<RoomIdentity | null>(null);
  public readonly snapshot = signal<RoomSnapshot | null>(null);
  public readonly peers = signal<Peer[]>([]);
  public readonly connectedPeerCount = signal(0);
  public readonly signalingConnected = signal(false);

  public readonly meta = computed(() => this.snapshot()?.meta ?? null);
  public readonly phase = computed<Phase>(() => this.snapshot()?.meta.phase ?? 'lobby');
  public readonly settings = computed(() => this.snapshot()?.meta.settings ?? null);
  public readonly selfId = computed(() => this.identity()?.clientId ?? '');
  public readonly voteId = computed(() => this.identity()?.voteId ?? '');
  public readonly ownCardIds = computed(() => this.identity()?.ownCardIds ?? []);
  public readonly isModerator = computed(() => {
    const id = this.selfId();
    return !!id && (this.snapshot()?.moderators.includes(id) ?? false);
  });
  public readonly isClosed = computed(() => this.meta()?.closedAt != null);
  public readonly canEdit = computed(() => !this.isClosed() && (this.isModerator() || !this.meta()?.locked));

  public create(title: string, template: TemplateDef): { roomId: string; password: string } {
    const roomId = newId();
    const password = newPassword();
    this.connect(roomId, password, true);
    this.persistence?.whenSynced.then(() => this.initialize(title, template));
    return { roomId, password };
  }

  public join(roomId: string, password: string): void {
    if (this.roomId() === roomId && this.doc) {
      return;
    }
    this.connect(roomId, password, false);
  }

  public leave(): void {
    this.provider?.destroy();
    this.persistence?.destroy();
    this.doc?.destroy();
    this.provider = null;
    this.persistence = null;
    this.doc = null;
    this.roomId.set(null);
    this.password.set(null);
    this.identity.set(null);
    this.snapshot.set(null);
    this.peers.set([]);
    this.connectedPeerCount.set(0);
    this.signalingConnected.set(false);
  }

  public shareLink(): string {
    return `${location.origin}${location.pathname}#room=${this.roomId()}&key=${this.password()}`;
  }

  public transact(fn: (y: YParts) => void): void {
    const doc = this.doc;
    if (!doc) {
      return;
    }
    doc.transact(() => fn(this.parts(doc)));
  }

  public setMeta(patch: Partial<RetroMeta>): void {
    this.transact((y) => {
      for (const [key, value] of Object.entries(patch)) {
        y.meta.set(key, value);
      }
    });
  }

  public putCard(card: Card): void {
    this.transact((y) => y.cards.set(card.id, card));
  }

  public updateCard(id: string, patch: Partial<Card>): void {
    this.transact((y) => {
      const card = y.cards.get(id);
      if (card) {
        y.cards.set(id, { ...card, ...patch });
      }
    });
  }

  public deleteCard(id: string): void {
    this.transact((y) => y.cards.delete(id));
  }

  public putGroup(group: Group): void {
    this.transact((y) => y.groups.set(group.id, group));
  }

  public updateGroup(id: string, patch: Partial<Group>): void {
    this.transact((y) => {
      const group = y.groups.get(id);
      if (group) {
        y.groups.set(id, { ...group, ...patch });
      }
    });
  }

  public deleteGroup(id: string): void {
    this.transact((y) => y.groups.delete(id));
  }

  public setMyVotes(votes: VoteMap): void {
    const voteId = this.voteId();
    this.transact((y) => y.votes.set(voteId, votes));
  }

  public setReady(phase: Phase | null): void {
    const id = this.selfId();
    this.transact((y) => (phase ? y.ready.set(id, phase) : y.ready.delete(id)));
  }

  public setCheckIn(value: number): void {
    const voteId = this.voteId();
    this.transact((y) => y.checkIn.set(voteId, value));
  }

  public setRoti(value: number): void {
    const voteId = this.voteId();
    this.transact((y) => y.roti.set(voteId, value));
  }

  public putActionItem(item: ActionItem): void {
    this.transact((y) => y.actionItems.set(item.id, item));
  }

  public updateActionItem(id: string, patch: Partial<ActionItem>): void {
    this.transact((y) => {
      const item = y.actionItems.get(id);
      if (item) {
        y.actionItems.set(id, { ...item, ...patch });
      }
    });
  }

  public deleteActionItem(id: string): void {
    this.transact((y) => y.actionItems.delete(id));
  }

  public setModerator(clientId: string, moderator: boolean): void {
    this.transact((y) => (moderator ? y.moderators.set(clientId, true) : y.moderators.delete(clientId)));
  }

  public setTyping(typing: boolean): void {
    this.provider?.awareness.setLocalStateField('typing', typing);
  }

  public setDisplayName(name: string): void {
    this.identityService.setName(name);
    const identity = this.identity();
    if (identity) {
      this.provider?.awareness.setLocalStateField('user', this.awarenessUser(identity));
    }
  }

  public rememberOwnCard(cardId: string): void {
    const roomId = this.roomId();
    if (!roomId) {
      return;
    }
    this.identityService.addOwnCard(roomId, cardId);
    this.identity.set(this.identityService.identityFor(roomId));
  }

  public isOwnCard(cardId: string): boolean {
    return this.ownCardIds().includes(cardId);
  }

  private connect(roomId: string, password: string, creator: boolean): void {
    this.leave();
    const identity = this.identityService.identityFor(roomId, creator);
    const doc = new Y.Doc();
    this.doc = doc;
    this.roomId.set(roomId);
    this.password.set(password);
    this.identity.set(identity);

    if (identity.creator) {
      this.persistence = new IndexeddbPersistence(ROOM_NAME_PREFIX + roomId, doc);
    }

    const provider = new WebrtcProvider(ROOM_NAME_PREFIX + roomId, doc, {
      signaling: signalingUrls(),
      password,
      maxConns: MAX_PEER_CONNECTIONS,
    });
    this.provider = provider;

    provider.awareness.setLocalStateField('user', this.awarenessUser(identity));
    provider.awareness.setLocalStateField('typing', false);
    provider.awareness.on('change', () => this.refreshPeers());
    provider.on('peers', (event: { webrtcPeers: string[]; bcPeers: string[] }) =>
      this.connectedPeerCount.set(event.webrtcPeers.length + event.bcPeers.length),
    );
    provider.on('status', (event: { connected: boolean }) => this.signalingConnected.set(event.connected));

    doc.on('update', () => this.refreshSnapshot());
    this.refreshSnapshot();
    this.refreshPeers();
  }

  private initialize(title: string, template: TemplateDef): void {
    const identity = this.identity();
    this.transact((y) => {
      if (!y.meta.has('phase')) {
        const meta: RetroMeta = {
          title,
          phase: 'lobby',
          settings: structuredClone(template.settings),
          columns: template.columns.map((column) => ({ ...column, id: newId() })),
          focusTopicId: null,
          checkInRevealed: false,
          timer: { endsAt: null, pausedRemainingMs: null, durationMs: 0 },
          locked: false,
          closedAt: null,
          createdAt: Date.now(),
          previousRetroTitle: null,
        };
        for (const [key, value] of Object.entries(meta)) {
          y.meta.set(key, value);
        }
      }
      if (identity) {
        y.moderators.set(identity.clientId, true);
      }
    });
  }

  private parts(doc: Y.Doc): YParts {
    return {
      meta: doc.getMap('meta'),
      cards: doc.getMap<Card>('cards'),
      groups: doc.getMap<Group>('groups'),
      votes: doc.getMap<VoteMap>('votes'),
      ready: doc.getMap<Phase>('ready'),
      checkIn: doc.getMap<number>('checkIn'),
      roti: doc.getMap<number>('roti'),
      actionItems: doc.getMap<ActionItem>('actionItems'),
      moderators: doc.getMap<boolean>('moderators'),
    };
  }

  private refreshSnapshot(): void {
    const doc = this.doc;
    if (!doc) {
      this.snapshot.set(null);
      return;
    }
    const y = this.parts(doc);
    if (!y.meta.has('phase')) {
      this.snapshot.set(null);
      return;
    }
    this.snapshot.set({
      meta: y.meta.toJSON() as RetroMeta,
      cards: [...y.cards.values()].sort((a, b) => a.createdAt - b.createdAt),
      groups: [...y.groups.values()].sort((a, b) => a.createdAt - b.createdAt),
      votes: y.votes.toJSON(),
      ready: y.ready.toJSON(),
      checkIn: y.checkIn.toJSON(),
      roti: y.roti.toJSON(),
      actionItems: [...y.actionItems.values()].sort((a, b) => a.createdAt - b.createdAt),
      moderators: [...y.moderators.keys()],
    });
  }

  private refreshPeers(): void {
    const provider = this.provider;
    if (!provider) {
      this.peers.set([]);
      return;
    }
    const selfId = this.selfId();
    const byClient = new Map<string, Peer>();
    for (const state of provider.awareness.getStates().values()) {
      const user = state['user'] as AwarenessUser | undefined;
      if (!user) {
        continue;
      }
      const existing = byClient.get(user.clientId);
      byClient.set(user.clientId, {
        clientId: user.clientId,
        name: user.name,
        color: user.color,
        typing: (existing?.typing ?? false) || state['typing'] === true,
        isSelf: user.clientId === selfId,
      });
    }
    this.peers.set([...byClient.values()].sort((a, b) => a.name.localeCompare(b.name)));
  }

  private awarenessUser(identity: RoomIdentity): AwarenessUser {
    return { clientId: identity.clientId, name: this.identityService.name() || 'Unbekannt', color: identity.color };
  }
}

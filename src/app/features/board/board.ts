import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { IdentityService } from '../../core/identity.service';
import { newId } from '../../core/ids';
import { Card, ColumnDef, Group } from '../../core/model';
import { RoomService } from '../../core/room.service';
import { isCardVisible, previewTitle, usedVotes } from '../../core/topics';
import { BoardCardComponent, GroupTarget, MAX_CARD_LENGTH, isPlainEnter } from './board-card';

const MAX_GROUP_TITLE_LENGTH = 120;
const FALLBACK_COLUMN_COLOR = '#5b6475';
const SINGLE_VOTE_LIMIT = 1;
const COLLECT_PHASE = 'collect';

type Parts = Parameters<Parameters<RoomService['transact']>[0]>[0];

interface CardUnit {
  kind: 'card';
  key: string;
  createdAt: number;
  card: Card;
}

interface GroupUnit {
  kind: 'group';
  key: string;
  createdAt: number;
  group: Group;
  cards: Card[];
}

type Unit = CardUnit | GroupUnit;

@Component({
  selector: 'app-board',
  imports: [NgTemplateOutlet, BoardCardComponent],
  templateUrl: './board.html',
  styleUrl: './board.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BoardComponent {
  protected readonly room = inject(RoomService);
  private readonly identityService = inject(IdentityService);

  protected readonly maxCardLength = MAX_CARD_LENGTH;
  protected readonly maxGroupTitleLength = MAX_GROUP_TITLE_LENGTH;
  protected readonly previewTitle = previewTitle;

  protected readonly drafts = signal<Record<string, string>>({});
  protected readonly dragCardId = signal<string | null>(null);

  protected readonly myVotes = computed(() => this.room.snapshot()?.votes[this.room.voteId()] ?? {});
  protected readonly remainingVotes = computed(() =>
    Math.max(0, (this.room.settings()?.votesPerPerson ?? 0) - usedVotes(this.myVotes())),
  );
  protected readonly votersDone = computed(() => {
    const snapshot = this.room.snapshot();
    const limit = snapshot?.meta.settings.votesPerPerson ?? 0;
    return Object.values(snapshot?.votes ?? {}).filter((votes) => usedVotes(votes) === limit).length;
  });
  protected readonly unrevealedCount = computed(() => this.room.snapshot()?.cards.filter((card) => !card.revealed).length ?? 0);
  protected readonly composerOpen = computed(
    () => this.room.canEdit() && (this.room.phase() === COLLECT_PHASE || (this.room.settings()?.lateCards ?? false)),
  );
  protected readonly canGroup = computed(
    () => this.room.phase() === 'group' && this.room.canEdit() && (this.room.isModerator() || (this.room.settings()?.groupingOpen ?? false)),
  );
  protected readonly typingHint = computed(() => {
    if (!this.room.isModerator() || this.room.phase() !== COLLECT_PHASE) {
      return '';
    }
    const names = this.room
      .peers()
      .filter((peer) => peer.typing && !peer.isSelf)
      .map((peer) => peer.name);
    if (names.length === 0) {
      return '';
    }
    const subject = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} und ${names[names.length - 1]}`;
    return `${subject} ${names.length === 1 ? 'schreibt' : 'schreiben'} noch…`;
  });

  protected readonly columnMap = computed(() => new Map((this.room.meta()?.columns ?? []).map((column) => [column.id, column])));
  protected readonly dragCard = computed(() => this.room.snapshot()?.cards.find((card) => card.id === this.dragCardId()) ?? null);

  protected readonly unitsByColumn = computed(() => {
    const snapshot = this.room.snapshot();
    const result = new Map<string, Unit[]>();
    if (!snapshot) {
      return result;
    }
    const add = (columnId: string, unit: Unit): void => {
      result.set(columnId, [...(result.get(columnId) ?? []), unit]);
    };
    const groupIds = new Set(snapshot.groups.map((group) => group.id));
    for (const group of snapshot.groups) {
      const cards = snapshot.cards.filter((card) => card.groupId === group.id);
      if (cards.length > 0) {
        add(cards[0].columnId, { kind: 'group', key: group.id, createdAt: cards[0].createdAt, group, cards });
      }
    }
    for (const card of snapshot.cards) {
      if (!card.groupId || !groupIds.has(card.groupId)) {
        add(card.columnId, { kind: 'card', key: card.id, createdAt: card.createdAt, card });
      }
    }
    for (const units of result.values()) {
      units.sort((a, b) => a.createdAt - b.createdAt);
    }
    return result;
  });

  protected readonly groupTargets = computed<GroupTarget[]>(() => {
    const snapshot = this.room.snapshot();
    if (!snapshot || !this.canGroup()) {
      return [];
    }
    const ownCardIds = this.room.ownCardIds();
    const groupIds = new Set(snapshot.groups.map((group) => group.id));
    const groupTargets: GroupTarget[] = snapshot.groups
      .filter((group) => snapshot.cards.some((card) => card.groupId === group.id))
      .map((group) => ({ kind: 'group', id: group.id, label: `Gruppe: ${previewTitle(group.title)}` }));
    const cardTargets: GroupTarget[] = snapshot.cards
      .filter((card) => (!card.groupId || !groupIds.has(card.groupId)) && isCardVisible(card, ownCardIds))
      .map((card) => ({ kind: 'card', id: card.id, label: `Karte: ${previewTitle(card.text)}` }));
    return [...groupTargets, ...cardTargets];
  });

  constructor() {
    inject(DestroyRef).onDestroy(() => this.room.setTyping(false));
  }

  protected unitsFor(columnId: string): Unit[] {
    return this.unitsByColumn().get(columnId) ?? [];
  }

  protected colorOf(card: Card): string {
    return this.columnMap().get(card.columnId)?.color ?? FALLBACK_COLUMN_COLOR;
  }

  protected columnNameOf(card: Card): string | null {
    return this.columnMap().get(card.columnId)?.name ?? null;
  }

  protected isVisible(card: Card): boolean {
    return isCardVisible(card, this.room.ownCardIds());
  }

  protected canMoveCard(card: Card): boolean {
    return this.room.canEdit() && (this.room.isModerator() || this.room.isOwnCard(card.id) || this.canGroup());
  }

  protected draft(columnId: string): string {
    return this.drafts()[columnId] ?? '';
  }

  protected setDraft(columnId: string, text: string): void {
    this.drafts.update((drafts) => ({ ...drafts, [columnId]: text }));
    this.room.setTyping(text.trim().length > 0);
  }

  protected onComposerFocus(columnId: string): void {
    this.room.setTyping(this.draft(columnId).trim().length > 0);
  }

  protected onComposerEnter(event: Event, column: ColumnDef): void {
    if (isPlainEnter(event)) {
      event.preventDefault();
      this.saveCard(column);
    }
  }

  protected saveCard(column: ColumnDef): void {
    const settings = this.room.settings();
    const text = this.draft(column.id).trim().slice(0, MAX_CARD_LENGTH);
    if (!text || !settings || !this.room.canEdit()) {
      return;
    }
    const id = newId();
    this.room.putCard({
      id,
      columnId: column.id,
      groupId: null,
      text,
      authorName: settings.anonymous ? null : this.identityService.name(),
      revealed: this.room.phase() !== COLLECT_PHASE,
      createdAt: Date.now(),
      note: '',
      discussedAt: null,
    });
    this.room.rememberOwnCard(id);
    this.setDraft(column.id, '');
    this.room.setTyping(false);
  }

  protected revealAll(): void {
    this.room.transact((y) => {
      for (const [id, card] of [...y.cards.entries()]) {
        if (!card.revealed) {
          y.cards.set(id, { ...card, revealed: true });
        }
      }
    });
  }

  protected moveToColumn(card: Card, columnId: string): void {
    this.room.updateCard(card.id, { columnId });
  }

  protected releaseCard(card: Card): void {
    this.room.transact((y) => {
      this.setGroup(y, card.id, null);
      this.removeEmptyGroups(y);
    });
  }

  protected groupWith(card: Card, target: GroupTarget): void {
    if (target.kind === 'group') {
      this.addToGroup(card.id, target.id);
      return;
    }
    const targetCard = this.room.snapshot()?.cards.find((candidate) => candidate.id === target.id);
    if (targetCard) {
      this.groupOnto(card.id, targetCard);
    }
  }

  protected saveGroupTitle(group: Group, event: Event): void {
    const input = event.target as HTMLInputElement;
    const title = input.value.trim();
    if (!title) {
      input.value = group.title;
      return;
    }
    if (title !== group.title) {
      this.room.updateGroup(group.id, { title });
    }
  }

  protected startDrag(card: Card): void {
    this.dragCardId.set(card.id);
  }

  protected endDrag(): void {
    this.dragCardId.set(null);
  }

  protected onCardDragOver(event: DragEvent, target: Card): void {
    if (this.canDropOnCard(target)) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  protected dropOnCard(event: DragEvent, target: Card): void {
    const dragged = this.dragCard();
    if (!dragged || !this.canDropOnCard(target)) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.endDrag();
    const targetGroupId = this.groupIdOf(target);
    if (targetGroupId) {
      this.addToGroup(dragged.id, targetGroupId);
    } else {
      this.groupOnto(dragged.id, target);
    }
  }

  protected onGroupDragOver(event: DragEvent, group: Group): void {
    if (this.canDropOnGroup(group)) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  protected dropOnGroup(event: DragEvent, group: Group): void {
    const dragged = this.dragCard();
    if (!dragged || !this.canDropOnGroup(group)) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.endDrag();
    this.addToGroup(dragged.id, group.id);
  }

  protected onColumnDragOver(event: DragEvent, column: ColumnDef): void {
    if (this.canDropOnColumn(column)) {
      event.preventDefault();
    }
  }

  protected dropOnColumn(event: DragEvent, column: ColumnDef): void {
    const dragged = this.dragCard();
    if (!dragged || !this.canDropOnColumn(column)) {
      return;
    }
    event.preventDefault();
    this.endDrag();
    if (this.canGroup() && this.groupIdOf(dragged)) {
      this.room.transact((y) => {
        this.setGroup(y, dragged.id, null, column.id);
        this.removeEmptyGroups(y);
      });
    } else {
      this.moveToColumn(dragged, column.id);
    }
  }

  protected voteCount(targetId: string): number {
    return this.myVotes()[targetId] ?? 0;
  }

  protected canAddVote(targetId: string): boolean {
    const multiVote = this.room.settings()?.allowMultiVote ?? false;
    return this.room.canEdit() && this.remainingVotes() > 0 && (multiVote || this.voteCount(targetId) < SINGLE_VOTE_LIMIT);
  }

  protected canRemoveVote(targetId: string): boolean {
    return this.room.canEdit() && this.voteCount(targetId) > 0;
  }

  protected changeVote(targetId: string, delta: 1 | -1): void {
    if (delta === 1 ? !this.canAddVote(targetId) : !this.canRemoveVote(targetId)) {
      return;
    }
    const votes = { ...this.myVotes() };
    const next = this.voteCount(targetId) + delta;
    if (next > 0) {
      votes[targetId] = next;
    } else {
      delete votes[targetId];
    }
    this.room.setMyVotes(votes);
  }

  private groupIdOf(card: Card): string | null {
    const groups = this.room.snapshot()?.groups ?? [];
    return card.groupId && groups.some((group) => group.id === card.groupId) ? card.groupId : null;
  }

  private canDropOnCard(target: Card): boolean {
    const dragged = this.dragCard();
    return (
      !!dragged &&
      this.canGroup() &&
      dragged.id !== target.id &&
      this.isVisible(dragged) &&
      this.isVisible(target) &&
      !(this.groupIdOf(dragged) && this.groupIdOf(dragged) === this.groupIdOf(target))
    );
  }

  private canDropOnGroup(group: Group): boolean {
    const dragged = this.dragCard();
    return !!dragged && this.canGroup() && this.isVisible(dragged) && this.groupIdOf(dragged) !== group.id;
  }

  private canDropOnColumn(column: ColumnDef): boolean {
    const dragged = this.dragCard();
    if (!dragged) {
      return false;
    }
    const releases = this.canGroup() && this.groupIdOf(dragged) !== null;
    return releases || (this.canMoveCard(dragged) && dragged.columnId !== column.id);
  }

  private addToGroup(cardId: string, groupId: string): void {
    this.room.transact((y) => {
      this.setGroup(y, cardId, groupId);
      this.removeEmptyGroups(y);
    });
  }

  private groupOnto(cardId: string, target: Card): void {
    const group: Group = { id: newId(), title: previewTitle(target.text), createdAt: Date.now(), note: '', discussedAt: null };
    this.room.transact((y) => {
      y.groups.set(group.id, group);
      this.setGroup(y, cardId, group.id);
      this.setGroup(y, target.id, group.id);
      this.removeEmptyGroups(y);
    });
  }

  private setGroup(y: Parts, cardId: string, groupId: string | null, columnId?: string): void {
    const card = y.cards.get(cardId);
    if (card) {
      y.cards.set(cardId, { ...card, groupId, columnId: columnId ?? card.columnId });
    }
  }

  private removeEmptyGroups(y: Parts): void {
    const usedGroupIds = new Set([...y.cards.values()].map((card) => card.groupId));
    for (const id of [...y.groups.keys()]) {
      if (!usedGroupIds.has(id)) {
        y.groups.delete(id);
      }
    }
  }
}

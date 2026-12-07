import { ChangeDetectionStrategy, Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { isCardVisible } from '../../core/cards';
import { IdentityService } from '../../core/identity.service';
import { newId } from '../../core/ids';
import { Card, ColumnDef } from '../../core/model';
import { RoomService } from '../../core/room.service';
import { ActionItemFormComponent } from '../actions/action-item-form';
import { ActionItemsPanelComponent } from '../actions/action-items-panel';
import { BoardCardComponent, MAX_CARD_LENGTH, isPlainEnter } from './board-card';

const FALLBACK_COLUMN_COLOR = '#5b6475';

@Component({
  selector: 'app-board',
  imports: [BoardCardComponent, ActionItemFormComponent, ActionItemsPanelComponent],
  templateUrl: './board.html',
  styleUrl: './board.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BoardComponent {
  protected readonly room = inject(RoomService);
  private readonly identityService = inject(IdentityService);

  protected readonly maxCardLength = MAX_CARD_LENGTH;

  protected readonly drafts = signal<Record<string, string>>({});
  protected readonly dragCardId = signal<string | null>(null);

  protected readonly cardsHidden = computed(() => this.room.meta()?.cardsHidden ?? false);
  protected readonly typingHint = computed(() => {
    if (!this.room.isModerator()) {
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
    return `${subject} ${names.length === 1 ? 'schreibt' : 'schreiben'} gerade…`;
  });

  protected readonly cardsByColumn = computed(() => {
    const result = new Map<string, Card[]>();
    for (const card of this.room.snapshot()?.cards ?? []) {
      result.set(card.columnId, [...(result.get(card.columnId) ?? []), card]);
    }
    return result;
  });
  protected readonly dragCard = computed(() => this.room.snapshot()?.cards.find((card) => card.id === this.dragCardId()) ?? null);

  private readonly columnMap = computed(() => new Map((this.room.meta()?.columns ?? []).map((column) => [column.id, column])));

  constructor() {
    inject(DestroyRef).onDestroy(() => this.room.setTyping(false));
  }

  protected cardsFor(columnId: string): Card[] {
    return this.cardsByColumn().get(columnId) ?? [];
  }

  protected colorOf(card: Card): string {
    return this.columnMap().get(card.columnId)?.color ?? FALLBACK_COLUMN_COLOR;
  }

  protected canMoveCard(card: Card): boolean {
    return this.room.canEdit() && (this.room.isModerator() || this.room.isOwnCard(card.id));
  }

  protected toggleHidden(): void {
    this.room.setMeta({ cardsHidden: !this.cardsHidden() });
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
      text,
      authorName: settings.anonymous ? null : this.identityService.name(),
      createdAt: Date.now(),
    });
    this.room.rememberOwnCard(id);
    this.setDraft(column.id, '');
    this.room.setTyping(false);
  }

  protected moveToColumn(card: Card, columnId: string): void {
    this.room.updateCard(card.id, { columnId });
  }

  protected startDrag(card: Card): void {
    this.dragCardId.set(card.id);
  }

  protected endDrag(): void {
    this.dragCardId.set(null);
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
    this.moveToColumn(dragged, column.id);
  }

  private canDropOnColumn(column: ColumnDef): boolean {
    const dragged = this.dragCard();
    return (
      !!dragged &&
      this.canMoveCard(dragged) &&
      dragged.columnId !== column.id &&
      isCardVisible(dragged, this.room.ownCardIds(), this.cardsHidden())
    );
  }
}

import { ChangeDetectionStrategy, Component, ElementRef, Injector, afterNextRender, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { ColumnDef, Card } from '../../core/model';
import { RoomService } from '../../core/room.service';
import { isCardVisible } from '../../core/topics';

export const MAX_CARD_LENGTH = 500;
const ANONYMOUS_LABEL = 'Anonym';
const DRAG_DATA_TYPE = 'text/plain';

export interface GroupTarget {
  kind: 'card' | 'group';
  id: string;
  label: string;
}

export const isPlainEnter = (event: Event): boolean => {
  const keyboardEvent = event as KeyboardEvent;
  return !keyboardEvent.shiftKey && !keyboardEvent.isComposing;
};

@Component({
  selector: 'app-board-card',
  templateUrl: './board-card.html',
  styleUrl: './board-card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BoardCardComponent {
  public readonly card = input.required<Card>();
  public readonly color = input.required<string>();
  public readonly columns = input.required<ColumnDef[]>();
  public readonly columnName = input<string | null>(null);
  public readonly targets = input<GroupTarget[]>([]);
  public readonly inGroup = input(false);
  public readonly canMove = input(false);
  public readonly canGroup = input(false);
  public readonly movable = input(false);

  public readonly moveTo = output<string>();
  public readonly groupWith = output<GroupTarget>();
  public readonly release = output<void>();
  public readonly dragStarted = output<void>();
  public readonly dragEnded = output<void>();

  protected readonly room = inject(RoomService);
  protected readonly maxLength = MAX_CARD_LENGTH;

  protected readonly editing = signal(false);
  protected readonly editDraft = signal('');
  protected readonly confirmingDelete = signal(false);
  protected readonly menuOpen = signal(false);
  protected readonly dragging = signal(false);

  protected readonly visible = computed(() => isCardVisible(this.card(), this.room.ownCardIds()));
  protected readonly own = computed(() => this.room.isOwnCard(this.card().id));
  protected readonly authorLabel = computed(() => this.card().authorName ?? (this.visible() ? null : ANONYMOUS_LABEL));
  protected readonly showReveal = computed(
    () => this.room.phase() === 'reveal' && !this.card().revealed && this.room.canEdit() && (this.room.isModerator() || this.own()),
  );
  protected readonly showEdit = computed(() => this.visible() && this.own() && this.room.canEdit());
  protected readonly showDelete = computed(() => this.room.canEdit() && (this.own() || this.room.isModerator()));
  protected readonly otherColumns = computed(() => this.columns().filter((column) => column.id !== this.card().columnId));
  protected readonly availableTargets = computed(() =>
    this.targets().filter((target) => target.id !== this.card().id && target.id !== this.card().groupId),
  );
  protected readonly showMenu = computed(
    () => this.visible() && ((this.canMove() && this.otherColumns().length > 0) || (this.canGroup() && (this.inGroup() || this.availableTargets().length > 0))),
  );

  private readonly editField = viewChild<ElementRef<HTMLTextAreaElement>>('editField');
  private readonly injector = inject(Injector);

  protected startEdit(): void {
    this.editDraft.set(this.card().text);
    this.editing.set(true);
    this.menuOpen.set(false);
    afterNextRender(() => this.editField()?.nativeElement.focus(), { injector: this.injector });
  }

  protected saveEdit(): void {
    const text = this.editDraft().trim().slice(0, MAX_CARD_LENGTH);
    if (text && text !== this.card().text) {
      this.room.updateCard(this.card().id, { text });
    }
    this.editing.set(false);
  }

  protected cancelEdit(): void {
    this.editing.set(false);
  }

  protected onEditEnter(event: Event): void {
    if (isPlainEnter(event)) {
      event.preventDefault();
      this.saveEdit();
    }
  }

  protected reveal(): void {
    this.room.updateCard(this.card().id, { revealed: true });
  }

  protected confirmDelete(): void {
    this.room.deleteCard(this.card().id);
  }

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected chooseColumn(columnId: string): void {
    this.menuOpen.set(false);
    this.moveTo.emit(columnId);
  }

  protected chooseTarget(event: Event): void {
    const select = event.target as HTMLSelectElement;
    const target = this.availableTargets().find((candidate) => `${candidate.kind}:${candidate.id}` === select.value);
    select.value = '';
    if (target) {
      this.menuOpen.set(false);
      this.groupWith.emit(target);
    }
  }

  protected chooseRelease(): void {
    this.menuOpen.set(false);
    this.release.emit();
  }

  protected onDragStart(event: DragEvent): void {
    event.dataTransfer?.setData(DRAG_DATA_TYPE, this.card().id);
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
    }
    this.dragging.set(true);
    this.dragStarted.emit();
  }

  protected onDragEnd(): void {
    this.dragging.set(false);
    this.dragEnded.emit();
  }
}

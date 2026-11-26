import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ACTION_STATUS_LABELS, ActionItem, ActionStatus } from '../../core/model';
import { RoomService } from '../../core/room.service';

const LONG_OPEN_RETROS = 3;
const MAX_REASON_LENGTH = 200;
const STATUSES = Object.keys(ACTION_STATUS_LABELS) as ActionStatus[];

@Component({
  selector: 'app-review',
  templateUrl: './review.html',
  styleUrl: './review.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReviewComponent {
  protected readonly room = inject(RoomService);

  protected readonly statuses = STATUSES;
  protected readonly statusLabels = ACTION_STATUS_LABELS;
  protected readonly maxReasonLength = MAX_REASON_LENGTH;
  protected readonly longOpenRetros = LONG_OPEN_RETROS;
  protected readonly discardingId = signal<string | null>(null);
  protected readonly reasonDraft = signal('');

  protected readonly items = computed(() => (this.room.snapshot()?.actionItems ?? []).filter((item) => item.imported));
  protected readonly previousTitle = computed(() => this.room.meta()?.previousRetroTitle ?? null);
  protected readonly summary = computed(() =>
    STATUSES.map((status) => ({ status, count: this.items().filter((item) => item.status === status).length })),
  );
  protected readonly canModerate = computed(() => this.room.isModerator() && this.room.canEdit());
  protected readonly reasonValid = computed(() => this.reasonDraft().trim().length > 0);

  protected isLongOpen(item: ActionItem): boolean {
    return item.openSinceRetros >= LONG_OPEN_RETROS && (item.status === 'open' || item.status === 'in_progress');
  }

  protected changeStatus(item: ActionItem, event: Event): void {
    const status = (event.target as HTMLSelectElement).value as ActionStatus;
    if (status === 'discarded') {
      this.startDiscard(item);
      (event.target as HTMLSelectElement).value = item.status;
      return;
    }
    this.discardingId.set(null);
    this.room.updateActionItem(item.id, { status });
  }

  protected keepOpen(item: ActionItem): void {
    this.discardingId.set(null);
    this.room.updateActionItem(item.id, { status: 'open' });
  }

  protected startDiscard(item: ActionItem): void {
    this.reasonDraft.set(item.discardReason);
    this.discardingId.set(item.id);
  }

  protected cancelDiscard(): void {
    this.discardingId.set(null);
  }

  protected confirmDiscard(item: ActionItem): void {
    if (!this.reasonValid()) {
      return;
    }
    this.room.updateActionItem(item.id, { status: 'discarded', discardReason: this.reasonDraft().trim() });
    this.discardingId.set(null);
  }

  protected setReasonDraft(event: Event): void {
    this.reasonDraft.set((event.target as HTMLInputElement).value);
  }
}

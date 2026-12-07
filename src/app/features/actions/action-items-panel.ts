import { ChangeDetectionStrategy, Component, computed, inject, signal, WritableSignal } from '@angular/core';
import { ACTION_STATUS_LABELS, ActionItem } from '../../core/model';
import { RoomService } from '../../core/room.service';

const MAX_TITLE_LENGTH = 200;

@Component({
  selector: 'app-action-items-panel',
  templateUrl: './action-items-panel.html',
  styleUrl: './action-items-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ActionItemsPanelComponent {
  protected readonly room = inject(RoomService);

  protected readonly statusLabels = ACTION_STATUS_LABELS;
  protected readonly maxTitleLength = MAX_TITLE_LENGTH;
  protected readonly editingId = signal<string | null>(null);
  protected readonly title = signal('');
  protected readonly owner = signal('');
  protected readonly dueDate = signal('');

  protected readonly items = computed(() => (this.room.snapshot()?.actionItems ?? []).filter((item) => !item.imported));
  protected readonly editValid = computed(() => this.title().trim().length > 0 && this.owner().trim().length > 0);

  protected edit(item: ActionItem): void {
    this.title.set(item.title);
    this.owner.set(item.owner);
    this.dueDate.set(item.dueDate ?? '');
    this.editingId.set(item.id);
  }

  protected cancel(): void {
    this.editingId.set(null);
  }

  protected save(item: ActionItem): void {
    if (!this.editValid()) {
      return;
    }
    this.room.updateActionItem(item.id, {
      title: this.title().trim(),
      owner: this.owner().trim(),
      dueDate: this.dueDate() || null,
    });
    this.editingId.set(null);
  }

  protected remove(item: ActionItem): void {
    this.room.deleteActionItem(item.id);
    if (this.editingId() === item.id) {
      this.editingId.set(null);
    }
  }

  protected bind(target: WritableSignal<string>, event: Event): void {
    target.set((event.target as HTMLInputElement).value);
  }
}

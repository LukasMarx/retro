import { ChangeDetectionStrategy, Component, computed, inject, signal, WritableSignal } from '@angular/core';
import { ActionItem } from '../../core/model';
import { newId } from '../../core/ids';
import { RoomService } from '../../core/room.service';

const MAX_TITLE_LENGTH = 200;
const TEAM_OWNER = 'Ganzes Team';
const ALLOWED_URL_PROTOCOLS = ['http:', 'https:'];

@Component({
  selector: 'app-action-item-form',
  templateUrl: './action-item-form.html',
  styleUrl: './action-item-form.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ActionItemFormComponent {
  private readonly room = inject(RoomService);

  protected readonly maxTitleLength = MAX_TITLE_LENGTH;
  protected readonly teamOwner = TEAM_OWNER;
  protected readonly title = signal('');
  protected readonly owner = signal('');
  protected readonly dueDate = signal('');
  protected readonly description = signal('');
  protected readonly linearUrl = signal('');
  protected readonly submitted = signal(false);

  protected readonly canEdit = this.room.canEdit;
  protected readonly isModerator = this.room.isModerator;
  protected readonly titleValid = computed(() => this.title().trim().length > 0);
  protected readonly ownerValid = computed(() => this.owner().trim().length > 0);
  protected readonly urlValid = computed(() => {
    const value = this.linearUrl().trim();
    if (!value) {
      return true;
    }
    try {
      return ALLOWED_URL_PROTOCOLS.includes(new URL(value).protocol);
    } catch {
      return false;
    }
  });

  protected bind(target: WritableSignal<string>, event: Event): void {
    target.set((event.target as HTMLInputElement | HTMLTextAreaElement).value);
  }

  protected submit(): void {
    this.submitted.set(true);
    if (!this.canEdit() || !this.titleValid() || !this.ownerValid() || !this.urlValid()) {
      return;
    }
    const item: ActionItem = {
      id: newId(),
      title: this.title().trim(),
      description: this.description().trim(),
      owner: this.owner().trim(),
      dueDate: this.dueDate() || null,
      status: 'open',
      discardReason: '',
      openSinceRetros: 0,
      linearUrl: this.linearUrl().trim(),
      createdAt: Date.now(),
      imported: false,
    };
    this.room.putActionItem(item);
    this.title.set('');
    this.owner.set('');
    this.dueDate.set('');
    this.description.set('');
    this.linearUrl.set('');
    this.submitted.set(false);
  }
}

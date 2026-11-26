import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import { Topic } from '../../core/model';
import { RoomService } from '../../core/room.service';

const NOTE_SAVE_DEBOUNCE_MS = 600;

@Component({
  selector: 'app-topic-note',
  templateUrl: './topic-note.html',
  styleUrl: './topic-note.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TopicNoteComponent {
  private readonly room = inject(RoomService);

  public readonly topic = input.required<Topic>();

  protected readonly draft = signal('');
  protected readonly editable = computed(() => this.room.canEdit());

  private focused = false;
  private dirty = false;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private currentTopic: Topic | null = null;

  constructor() {
    effect(() => {
      const topic = this.topic();
      if (this.currentTopic && this.currentTopic.id !== topic.id) {
        this.flush();
        this.focused = false;
      }
      const switched = this.currentTopic?.id !== topic.id;
      this.currentTopic = topic;
      if (switched || !this.focused) {
        this.draft.set(topic.note);
      }
    });
    inject(DestroyRef).onDestroy(() => this.flush());
  }

  protected onInput(event: Event): void {
    this.draft.set((event.target as HTMLTextAreaElement).value);
    this.dirty = true;
    if (this.timer) {
      clearTimeout(this.timer);
    }
    this.timer = setTimeout(() => this.flush(), NOTE_SAVE_DEBOUNCE_MS);
  }

  protected onFocus(): void {
    this.focused = true;
  }

  protected onBlur(): void {
    this.focused = false;
    this.flush();
  }

  private flush(): void {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    const topic = this.currentTopic;
    if (!this.dirty || !topic) {
      return;
    }
    this.dirty = false;
    const patch = { note: this.draft() };
    if (topic.kind === 'group') {
      this.room.updateGroup(topic.id, patch);
    } else {
      this.room.updateCard(topic.id, patch);
    }
  }
}

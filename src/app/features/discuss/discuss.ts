import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { Topic } from '../../core/model';
import { RoomService } from '../../core/room.service';
import { topicsOf } from '../../core/topics';
import { ActionItemFormComponent } from './action-item-form';
import { ActionItemsPanelComponent } from './action-items-panel';
import { TopicNoteComponent } from './topic-note';

const MINUTE_MS = 60_000;

@Component({
  selector: 'app-discuss',
  imports: [TopicNoteComponent, ActionItemFormComponent, ActionItemsPanelComponent],
  templateUrl: './discuss.html',
  styleUrl: './discuss.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DiscussComponent {
  protected readonly room = inject(RoomService);

  protected readonly topics = computed(() => {
    const snapshot = this.room.snapshot();
    return snapshot ? topicsOf(snapshot) : [];
  });
  protected readonly discussedCount = computed(() => this.topics().filter((topic) => topic.discussedAt !== null).length);
  protected readonly focused = computed(() => {
    const id = this.room.meta()?.focusTopicId;
    return this.topics().find((topic) => topic.id === id) ?? null;
  });
  protected readonly anonymous = computed(() => this.room.settings()?.anonymous ?? false);
  protected readonly nextTopic = computed(() => {
    const topics = this.topics();
    const currentIndex = topics.findIndex((topic) => topic.id === this.focused()?.id);
    const open = (topic: Topic) => topic.discussedAt === null && topic.id !== this.focused()?.id;
    return topics.slice(currentIndex + 1).find(open) ?? topics.find(open) ?? null;
  });

  protected focus(topic: Topic | null): void {
    if (!topic) {
      return;
    }
    const minutes = this.room.settings()?.timerMinutes.discuss ?? 0;
    this.room.setMeta({
      focusTopicId: topic.id,
      timer: { endsAt: null, pausedRemainingMs: null, durationMs: minutes * MINUTE_MS },
    });
  }

  protected toggleDiscussed(topic: Topic): void {
    const discussedAt = topic.discussedAt === null ? Date.now() : null;
    if (topic.kind === 'group') {
      this.room.updateGroup(topic.id, { discussedAt });
    } else {
      this.room.updateCard(topic.id, { discussedAt });
    }
  }

  protected votesLabel(votes: number): string {
    return `${votes} ${votes === 1 ? 'Stimme' : 'Stimmen'}`;
  }
}

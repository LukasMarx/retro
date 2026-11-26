import { ChangeDetectionStrategy, Component, computed, effect, inject, signal } from '@angular/core';
import { formatAverage } from '../../core/export-format';
import { ExportService } from '../../core/export.service';
import { ACTION_STATUS_LABELS } from '../../core/model';
import { RoomService } from '../../core/room.service';
import { topicsOf } from '../../core/topics';

const TOP_TOPIC_COUNT = 5;
const ROTI_SCALE = [1, 2, 3, 4, 5];
const COPY_FEEDBACK_MS = 2000;

@Component({
  selector: 'app-close',
  templateUrl: './close.html',
  styleUrl: './close.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CloseComponent {
  protected readonly room = inject(RoomService);
  private readonly exportService = inject(ExportService);

  protected readonly statusLabels = ACTION_STATUS_LABELS;
  protected readonly rotiScale = ROTI_SCALE;
  protected readonly copied = signal(false);
  protected readonly exported = signal(false);

  protected readonly actionItems = computed(() => this.room.snapshot()?.actionItems ?? []);
  protected readonly topTopics = computed(() => {
    const snapshot = this.room.snapshot();
    return snapshot ? topicsOf(snapshot).slice(0, TOP_TOPIC_COUNT) : [];
  });
  protected readonly participantCount = computed(() => this.room.peers().length);
  protected readonly checkInAverage = computed(() => formatAverage(Object.values(this.room.snapshot()?.checkIn ?? {})));
  protected readonly rotiValues = computed(() => Object.values(this.room.snapshot()?.roti ?? {}));
  protected readonly rotiAverage = computed(() => formatAverage(this.rotiValues()));
  protected readonly ownRoti = computed(() => this.room.snapshot()?.roti[this.room.voteId()] ?? null);
  protected readonly warnOnUnload = computed(() => this.room.isModerator() && this.room.isClosed() && !this.exported());

  constructor() {
    effect((onCleanup) => {
      if (!this.warnOnUnload()) {
        return;
      }
      const listener = (event: BeforeUnloadEvent): void => event.preventDefault();
      window.addEventListener('beforeunload', listener);
      onCleanup(() => window.removeEventListener('beforeunload', listener));
    });
  }

  protected close(): void {
    this.room.setMeta({ closedAt: Date.now() });
  }

  protected reopen(): void {
    this.room.setMeta({ closedAt: null });
  }

  protected async copyMarkdown(): Promise<void> {
    const snapshot = this.room.snapshot();
    if (!snapshot) {
      return;
    }
    try {
      await this.exportService.copyMarkdown(snapshot);
      this.exported.set(true);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), COPY_FEEDBACK_MS);
    } catch {
      this.copied.set(false);
    }
  }

  protected downloadMarkdown(): void {
    this.runDownload((snapshot) => this.exportService.downloadMarkdown(snapshot));
  }

  protected downloadJson(): void {
    this.runDownload((snapshot) => this.exportService.downloadJson(snapshot));
  }

  private runDownload(download: (snapshot: NonNullable<ReturnType<RoomService['snapshot']>>) => void): void {
    const snapshot = this.room.snapshot();
    if (snapshot) {
      download(snapshot);
      this.exported.set(true);
    }
  }
}

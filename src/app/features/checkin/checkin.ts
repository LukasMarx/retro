import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RoomService } from '../../core/room.service';

const SCALE_VALUES = [1, 2, 3, 4, 5] as const;
const PERCENT = 100;

interface DistributionRow {
  value: number;
  count: number;
  percent: number;
}

@Component({
  selector: 'app-checkin',
  templateUrl: './checkin.html',
  styleUrl: './checkin.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckInComponent {
  protected readonly room = inject(RoomService);

  protected readonly scale = SCALE_VALUES;
  protected readonly question = computed(() => this.room.settings()?.checkInQuestion ?? '');
  protected readonly revealed = computed(() => this.room.meta()?.checkInRevealed ?? false);
  protected readonly myAnswer = computed(() => this.room.snapshot()?.checkIn[this.room.voteId()] ?? null);
  protected readonly answers = computed(() => Object.values(this.room.snapshot()?.checkIn ?? {}));
  protected readonly answeredCount = computed(() => this.answers().length);
  protected readonly peerCount = computed(() => this.room.peers().length);
  protected readonly average = computed(() => {
    const answers = this.answers();
    return answers.length ? (answers.reduce((sum, value) => sum + value, 0) / answers.length).toFixed(1).replace('.', ',') : null;
  });
  protected readonly distribution = computed<DistributionRow[]>(() => {
    const answers = this.answers();
    const max = Math.max(1, ...SCALE_VALUES.map((value) => answers.filter((answer) => answer === value).length));
    return SCALE_VALUES.map((value) => {
      const count = answers.filter((answer) => answer === value).length;
      return { value, count, percent: (count / max) * PERCENT };
    });
  });
  protected readonly canAnswer = computed(() => this.room.canEdit() && !this.revealed());

  protected answer(value: number): void {
    if (this.canAnswer()) {
      this.room.setCheckIn(value);
    }
  }

  protected setRevealed(revealed: boolean): void {
    this.room.setMeta({ checkInRevealed: revealed });
  }
}

import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { newId } from '../../core/ids';
import { ColumnDef, OptionalPhase, PHASE_LABELS, Phase, RetroSettings } from '../../core/model';
import { RoomService } from '../../core/room.service';
import { ImportButtonComponent } from '../close/import-button';

const MAX_COLUMNS = 6;
const MAX_VOTES_PER_PERSON = 10;
const NEW_COLUMN_COLOR = '#868e96';
const OPTIONAL_PHASES: OptionalPhase[] = ['checkin', 'review', 'group', 'vote'];
const TIMED_PHASES: Phase[] = ['checkin', 'collect', 'group', 'vote', 'discuss'];

@Component({
  selector: 'app-lobby',
  imports: [ImportButtonComponent],
  templateUrl: './lobby.html',
  styleUrl: './lobby.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LobbyComponent {
  protected readonly room = inject(RoomService);

  protected readonly labels = PHASE_LABELS;
  protected readonly optionalPhases = OPTIONAL_PHASES;
  protected readonly timedPhases = TIMED_PHASES;
  protected readonly maxColumns = MAX_COLUMNS;

  protected readonly columns = computed(() => this.room.meta()?.columns ?? []);
  protected readonly settings = computed(() => this.room.settings());
  protected readonly importedCount = computed(() => this.room.snapshot()?.actionItems.filter((item) => item.imported).length ?? 0);
  protected readonly readOnly = computed(() => !this.room.isModerator());

  protected updateColumn(id: string, patch: Partial<ColumnDef>): void {
    this.room.setMeta({ columns: this.columns().map((column) => (column.id === id ? { ...column, ...patch } : column)) });
  }

  protected addColumn(): void {
    if (this.columns().length >= MAX_COLUMNS) {
      return;
    }
    this.room.setMeta({ columns: [...this.columns(), { id: newId(), name: 'Neue Spalte', prompt: '', color: NEW_COLUMN_COLOR }] });
  }

  protected removeColumn(id: string): void {
    if (this.columns().length > 1) {
      this.room.setMeta({ columns: this.columns().filter((column) => column.id !== id) });
    }
  }

  protected moveColumn(index: number, step: 1 | -1): void {
    const columns = [...this.columns()];
    const target = index + step;
    if (target < 0 || target >= columns.length) {
      return;
    }
    [columns[index], columns[target]] = [columns[target], columns[index]];
    this.room.setMeta({ columns });
  }

  protected updateSettings(patch: Partial<RetroSettings>): void {
    const settings = this.settings();
    if (settings) {
      this.room.setMeta({ settings: { ...settings, ...patch } });
    }
  }

  protected togglePhase(phase: OptionalPhase, enabled: boolean): void {
    const settings = this.settings();
    if (settings) {
      this.updateSettings({ enabledPhases: { ...settings.enabledPhases, [phase]: enabled } });
    }
  }

  protected setTimerMinutes(phase: Phase, value: string): void {
    const settings = this.settings();
    const minutes = Math.max(0, Math.round(Number(value) || 0));
    if (settings) {
      this.updateSettings({ timerMinutes: { ...settings.timerMinutes, [phase]: minutes } });
    }
  }

  protected setVotes(value: string): void {
    this.updateSettings({ votesPerPerson: Math.min(MAX_VOTES_PER_PERSON, Math.max(1, Math.round(Number(value) || 1))) });
  }

  protected setTitle(value: string): void {
    const title = value.trim();
    if (title) {
      this.room.setMeta({ title });
    }
  }

  protected inputValue(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  protected checked(event: Event): boolean {
    return (event.target as HTMLInputElement).checked;
  }
}

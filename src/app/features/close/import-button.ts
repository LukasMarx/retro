import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { parseImport } from '../../core/export-format';
import { RoomService } from '../../core/room.service';

@Component({
  selector: 'app-import-button',
  templateUrl: './import-button.html',
  styleUrl: './import-button.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImportButtonComponent {
  private readonly room = inject(RoomService);

  protected readonly message = signal('');
  protected readonly failed = signal(false);
  protected readonly hasMessage = computed(() => this.message() !== '');

  protected async onFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }
    const result = parseImport(await file.text());
    if (!result.ok) {
      this.failed.set(true);
      this.message.set(result.error);
      return;
    }
    const settings = this.room.settings();
    this.room.transact((y) => {
      for (const item of result.items) {
        y.actionItems.set(item.id, item);
      }
      y.meta.set('previousRetroTitle', result.title);
      if (settings) {
        y.meta.set('settings', { ...settings, enabledPhases: { ...settings.enabledPhases, review: true } });
      }
    });
    this.failed.set(false);
    this.message.set(
      result.items.length === 1 ? '1 offene Maßnahme importiert' : `${result.items.length} offene Maßnahmen importiert`,
    );
  }
}

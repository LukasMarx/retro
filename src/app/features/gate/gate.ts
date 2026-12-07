import { ChangeDetectionStrategy, Component, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { unlockSite } from '../../core/site-gate';

@Component({
  selector: 'app-gate',
  imports: [FormsModule],
  templateUrl: './gate.html',
  styleUrl: './gate.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GateComponent {
  public readonly unlocked = output<void>();

  protected readonly password = signal('');
  protected readonly wrong = signal(false);

  protected submit(): void {
    if (unlockSite(this.password())) {
      this.unlocked.emit();
      return;
    }
    this.wrong.set(true);
  }

  protected setPassword(value: string): void {
    this.password.set(value);
    this.wrong.set(false);
  }
}

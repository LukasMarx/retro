import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { IdentityService } from '../../core/identity.service';
import { RoomService } from '../../core/room.service';
import { roomHash } from '../../core/route';
import { TEMPLATES } from '../../core/templates';

@Component({
  selector: 'app-home',
  imports: [FormsModule],
  templateUrl: './home.html',
  styleUrl: './home.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {
  private readonly room = inject(RoomService);
  private readonly identity = inject(IdentityService);

  protected readonly templates = TEMPLATES;
  protected readonly name = signal(this.identity.name());
  protected readonly title = signal(`Retro ${new Date().toLocaleDateString('de-DE')}`);
  protected readonly templateId = signal(TEMPLATES[0].id);

  protected create(): void {
    const template = TEMPLATES.find((t) => t.id === this.templateId()) ?? TEMPLATES[0];
    this.identity.setName(this.name().trim());
    const route = this.room.create(this.title().trim() || 'Retro', template);
    location.hash = roomHash(route);
  }
}

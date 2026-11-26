import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { IdentityService } from '../../core/identity.service';
import { RoomService } from '../../core/room.service';
import { BoardComponent } from '../board/board';
import { CheckInComponent } from '../checkin/checkin';
import { CloseComponent } from '../close/close';
import { DiscussComponent } from '../discuss/discuss';
import { LobbyComponent } from '../lobby/lobby';
import { ReviewComponent } from '../review/review';
import { PhaseBarComponent } from './phase-bar';

const COPY_FEEDBACK_MS = 2000;

@Component({
  selector: 'app-room',
  imports: [PhaseBarComponent, LobbyComponent, CheckInComponent, ReviewComponent, BoardComponent, DiscussComponent, CloseComponent],
  templateUrl: './room.html',
  styleUrl: './room.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RoomComponent {
  private readonly identityService = inject(IdentityService);
  protected readonly room = inject(RoomService);

  protected readonly name = this.identityService.name;
  protected readonly nameDraft = signal('');
  protected readonly copied = signal(false);
  protected readonly openPeerMenu = signal<string | null>(null);

  protected readonly otherPeerCount = computed(() => this.room.peers().filter((peer) => !peer.isSelf).length);
  protected readonly moderators = computed(() => this.room.snapshot()?.moderators ?? []);
  protected readonly boardPhase = computed(() => ['collect', 'reveal', 'group', 'vote'].includes(this.room.phase()));

  protected saveName(): void {
    const name = this.nameDraft().trim();
    if (name) {
      this.room.setDisplayName(name);
    }
  }

  protected async copyLink(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.room.shareLink());
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), COPY_FEEDBACK_MS);
    } catch {
      window.prompt('Link kopieren', this.room.shareLink());
    }
  }

  protected leave(): void {
    location.hash = '';
  }

  protected togglePeerMenu(clientId: string): void {
    this.openPeerMenu.update((open) => (open === clientId ? null : clientId));
  }

  protected setModerator(clientId: string, moderator: boolean): void {
    this.room.setModerator(clientId, moderator);
    this.openPeerMenu.set(null);
  }

  protected handOver(clientId: string): void {
    this.room.setModerator(clientId, true);
    this.room.setModerator(this.room.selfId(), false);
    this.openPeerMenu.set(null);
  }

  protected initials(name: string): string {
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('');
  }
}

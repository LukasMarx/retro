import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { RoomService } from './core/room.service';
import { parseRoomHash } from './core/route';
import { HomeComponent } from './features/home/home';
import { RoomComponent } from './features/room/room';

@Component({
  selector: 'app-root',
  imports: [HomeComponent, RoomComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  private readonly room = inject(RoomService);

  protected readonly route = signal(parseRoomHash(location.hash));

  constructor() {
    const onHashChange = (): void => this.route.set(parseRoomHash(location.hash));
    window.addEventListener('hashchange', onHashChange);
    inject(DestroyRef).onDestroy(() => window.removeEventListener('hashchange', onHashChange));

    effect(() => {
      const route = this.route();
      if (route) {
        this.room.join(route.roomId, route.password);
      } else {
        this.room.leave();
      }
    });
  }
}

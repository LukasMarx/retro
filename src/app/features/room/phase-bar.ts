import { ChangeDetectionStrategy, Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { PHASE_LABELS, Phase } from '../../core/model';
import { activePhases, neighbourPhase } from '../../core/phases';
import { RoomService } from '../../core/room.service';

const TICK_MS = 250;
const MINUTE_MS = 60_000;
const SOUND_KEY = 'retro.timerSound';
const BEEP_FREQUENCY_HZ = 880;
const BEEP_SECONDS = 0.6;
const PHASES_WITHOUT_READY: readonly Phase[] = ['lobby', 'close'];

@Component({
  selector: 'app-phase-bar',
  templateUrl: './phase-bar.html',
  styleUrl: './phase-bar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PhaseBarComponent {
  protected readonly room = inject(RoomService);

  protected readonly labels = PHASE_LABELS;
  protected readonly now = signal(Date.now());
  protected readonly soundOn = signal(this.readSoundSetting());

  protected readonly phases = computed(() => {
    const settings = this.room.settings();
    return settings ? activePhases(settings) : [];
  });
  protected readonly previous = computed(() => this.neighbour(-1));
  protected readonly next = computed(() => this.neighbour(1));

  protected readonly timer = computed(() => this.room.meta()?.timer ?? null);
  protected readonly running = computed(() => this.timer()?.endsAt != null);
  protected readonly paused = computed(() => this.timer()?.pausedRemainingMs != null);
  protected readonly remainingMs = computed(() => {
    const timer = this.timer();
    if (!timer) {
      return 0;
    }
    if (timer.endsAt != null) {
      return Math.max(0, timer.endsAt - this.now());
    }
    return timer.pausedRemainingMs ?? timer.durationMs;
  });
  protected readonly expired = computed(() => this.running() && this.remainingMs() === 0);
  protected readonly remainingLabel = computed(() => {
    const totalSeconds = Math.ceil(this.remainingMs() / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  });

  protected readonly showReady = computed(() => !PHASES_WITHOUT_READY.includes(this.room.phase()) && !this.room.isClosed());
  protected readonly selfReady = computed(() => this.room.snapshot()?.ready[this.room.selfId()] === this.room.phase());
  protected readonly readyCount = computed(() => {
    const ready = this.room.snapshot()?.ready ?? {};
    const phase = this.room.phase();
    return this.room.peers().filter((peer) => ready[peer.clientId] === phase).length;
  });

  private beepedFor: number | null = null;

  constructor() {
    const interval = setInterval(() => this.now.set(Date.now()), TICK_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(interval));

    effect(() => {
      const endsAt = this.timer()?.endsAt ?? null;
      if (this.expired() && endsAt !== this.beepedFor) {
        this.beepedFor = endsAt;
        if (this.soundOn()) {
          this.beep();
        }
      }
    });
  }

  protected goTo(phase: Phase | null): void {
    const settings = this.room.settings();
    if (!phase || !settings) {
      return;
    }
    const minutes = settings.timerMinutes[phase] ?? 0;
    this.room.setMeta({
      phase,
      focusTopicId: null,
      timer: { endsAt: null, pausedRemainingMs: null, durationMs: minutes * MINUTE_MS },
    });
  }

  protected start(): void {
    const timer = this.timer();
    if (!timer) {
      return;
    }
    const remaining = timer.pausedRemainingMs ?? (timer.durationMs || this.defaultDuration());
    this.room.setMeta({ timer: { ...timer, durationMs: timer.durationMs || remaining, endsAt: Date.now() + remaining, pausedRemainingMs: null } });
  }

  protected pause(): void {
    const timer = this.timer();
    if (timer?.endsAt != null) {
      this.room.setMeta({ timer: { ...timer, endsAt: null, pausedRemainingMs: Math.max(0, timer.endsAt - Date.now()) } });
    }
  }

  protected addMinute(): void {
    const timer = this.timer();
    if (!timer) {
      return;
    }
    if (timer.endsAt != null) {
      const base = Math.max(timer.endsAt, Date.now());
      this.room.setMeta({ timer: { ...timer, endsAt: base + MINUTE_MS } });
    } else if (timer.pausedRemainingMs != null) {
      this.room.setMeta({ timer: { ...timer, pausedRemainingMs: timer.pausedRemainingMs + MINUTE_MS } });
    } else {
      this.room.setMeta({ timer: { ...timer, durationMs: timer.durationMs + MINUTE_MS } });
    }
  }

  protected resetTimer(): void {
    const timer = this.timer();
    if (timer) {
      this.room.setMeta({ timer: { ...timer, endsAt: null, pausedRemainingMs: null } });
    }
  }

  protected toggleSound(): void {
    const value = !this.soundOn();
    this.soundOn.set(value);
    try {
      localStorage.setItem(SOUND_KEY, value ? '1' : '0');
    } catch {
      return;
    }
  }

  protected toggleReady(): void {
    this.room.setReady(this.selfReady() ? null : this.room.phase());
  }

  protected toggleLock(): void {
    this.room.setMeta({ locked: !this.room.meta()?.locked });
  }

  private neighbour(step: 1 | -1): Phase | null {
    const settings = this.room.settings();
    return settings ? neighbourPhase(this.room.phase(), settings, step) : null;
  }

  private defaultDuration(): number {
    return (this.room.settings()?.timerMinutes[this.room.phase()] ?? 5) * MINUTE_MS;
  }

  private readSoundSetting(): boolean {
    try {
      return localStorage.getItem(SOUND_KEY) !== '0';
    } catch {
      return true;
    }
  }

  private beep(): void {
    try {
      const context = new AudioContext();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = BEEP_FREQUENCY_HZ;
      gain.gain.setValueAtTime(0.2, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + BEEP_SECONDS);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + BEEP_SECONDS);
      oscillator.onended = () => context.close();
    } catch {
      return;
    }
  }
}

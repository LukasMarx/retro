import { DataPayload, MessageAction, Room, joinRoom } from 'trystero';
import { PeerLink } from './peer-sync';

const APP_ID = 'pixxio-retro';
const ACTION_NAME = 'y';

export class TrysteroLink implements PeerLink {
  public onMessage: ((message: Uint8Array, from: string) => void) | null = null;
  public onPeerJoin: ((peerId: string) => void) | null = null;
  public onPeerLeave: ((peerId: string) => void) | null = null;

  private readonly room: Room;
  private readonly channel: MessageAction<DataPayload>;
  private readonly onPageHide = (): void => void this.room.leave();

  constructor(roomId: string, password: string) {
    this.room = joinRoom({ appId: APP_ID, password }, roomId, {
      onJoinError: (details) => console.warn('Verbindung fehlgeschlagen', details),
    });
    this.channel = this.room.makeAction<DataPayload>(ACTION_NAME);
    this.channel.onMessage = (data, { peerId }) => this.onMessage?.(new Uint8Array(data as ArrayBuffer), peerId);
    this.room.onPeerJoin = (peerId) => this.onPeerJoin?.(peerId);
    this.room.onPeerLeave = (peerId) => this.onPeerLeave?.(peerId);
    addEventListener('pagehide', this.onPageHide);
  }

  public send(message: Uint8Array, to?: string): void {
    void this.channel.send(message, to ? { target: to } : undefined);
  }

  public leave(): void {
    removeEventListener('pagehide', this.onPageHide);
    void this.room.leave();
  }
}

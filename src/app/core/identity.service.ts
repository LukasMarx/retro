import { Injectable, signal } from '@angular/core';
import { newId } from './ids';

const NAME_KEY = 'retro.name';
const ROOM_KEY_PREFIX = 'retro.room.';
const PEER_COLORS = ['#1971c2', '#2f9e44', '#e03131', '#f08c00', '#9c36b5', '#0c8599', '#c2255c', '#5c940d'];

export interface RoomIdentity {
  clientId: string;
  voteId: string;
  color: string;
  ownCardIds: string[];
  creator: boolean;
}

@Injectable({ providedIn: 'root' })
export class IdentityService {
  public readonly name = signal(this.read(localStorage, NAME_KEY) ?? '');

  public setName(name: string): void {
    this.name.set(name);
    this.write(localStorage, NAME_KEY, name);
  }

  public identityFor(roomId: string, creator = false): RoomIdentity {
    const key = ROOM_KEY_PREFIX + roomId;
    const fromSession = this.parse(this.read(sessionStorage, key));
    const fromCreatorRecord = this.parse(this.read(localStorage, key));
    const identity: RoomIdentity = fromSession ??
      fromCreatorRecord ?? {
        clientId: newId(),
        voteId: newId(),
        color: PEER_COLORS[Math.floor(Math.random() * PEER_COLORS.length)],
        ownCardIds: [],
        creator,
      };
    this.save(roomId, identity);
    return identity;
  }

  public addOwnCard(roomId: string, cardId: string): void {
    const identity = this.identityFor(roomId);
    if (!identity.ownCardIds.includes(cardId)) {
      this.save(roomId, { ...identity, ownCardIds: [...identity.ownCardIds, cardId] });
    }
  }

  private save(roomId: string, identity: RoomIdentity): void {
    const key = ROOM_KEY_PREFIX + roomId;
    const value = JSON.stringify(identity);
    this.write(sessionStorage, key, value);
    if (identity.creator) {
      this.write(localStorage, key, value);
    }
  }

  private parse(value: string | null): RoomIdentity | null {
    if (!value) {
      return null;
    }
    try {
      return JSON.parse(value) as RoomIdentity;
    } catch {
      return null;
    }
  }

  private read(storage: Storage, key: string): string | null {
    try {
      return storage.getItem(key);
    } catch {
      return null;
    }
  }

  private write(storage: Storage, key: string, value: string): void {
    try {
      storage.setItem(key, value);
    } catch {
      return;
    }
  }
}

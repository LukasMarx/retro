import * as Y from 'yjs';
import { Awareness, applyAwarenessUpdate, encodeAwarenessUpdate, removeAwarenessStates } from 'y-protocols/awareness';
import * as decoding from 'lib0/decoding';
import * as encoding from 'lib0/encoding';

const MESSAGE_STATE_VECTOR = 0;
const MESSAGE_UPDATE = 1;
const MESSAGE_AWARENESS = 2;

export interface PeerLink {
  onMessage: ((message: Uint8Array, from: string) => void) | null;
  onPeerJoin: ((peerId: string) => void) | null;
  onPeerLeave: ((peerId: string) => void) | null;
  send(message: Uint8Array, to?: string): void;
  leave(): void;
}

interface AwarenessChange {
  added: number[];
  updated: number[];
  removed: number[];
}

export class PeerSyncProvider {
  public readonly awareness: Awareness;
  public readonly peers = new Set<string>();
  public onPeersChange: (() => void) | null = null;

  private readonly awarenessClientByPeer = new Map<string, number>();

  private readonly onDocUpdate = (update: Uint8Array, origin: unknown): void => {
    if (origin !== this) {
      this.link.send(this.encode(MESSAGE_UPDATE, (encoder) => encoding.writeVarUint8Array(encoder, update)));
    }
  };

  private readonly onAwarenessUpdate = ({ added, updated, removed }: AwarenessChange, origin: unknown): void => {
    if (origin !== this) {
      this.link.send(this.encodeAwareness([...added, ...updated, ...removed]));
    }
  };

  constructor(
    private readonly doc: Y.Doc,
    private readonly link: PeerLink,
  ) {
    this.awareness = new Awareness(doc);
    doc.on('update', this.onDocUpdate);
    this.awareness.on('update', this.onAwarenessUpdate);
    link.onPeerJoin = (peerId) => this.greet(peerId);
    link.onPeerLeave = (peerId) => this.forget(peerId);
    link.onMessage = (message, from) => this.receive(message, from);
  }

  public destroy(): void {
    this.awareness.setLocalState(null);
    this.doc.off('update', this.onDocUpdate);
    this.awareness.off('update', this.onAwarenessUpdate);
    this.awareness.destroy();
    this.link.leave();
  }

  private greet(peerId: string): void {
    this.peers.add(peerId);
    this.link.send(
      this.encode(MESSAGE_STATE_VECTOR, (encoder) => encoding.writeVarUint8Array(encoder, Y.encodeStateVector(this.doc))),
      peerId,
    );
    this.link.send(this.encodeAwareness([this.doc.clientID]), peerId);
    this.onPeersChange?.();
  }

  private forget(peerId: string): void {
    this.peers.delete(peerId);
    const clientId = this.awarenessClientByPeer.get(peerId);
    this.awarenessClientByPeer.delete(peerId);
    if (clientId !== undefined) {
      removeAwarenessStates(this.awareness, [clientId], this);
    }
    this.onPeersChange?.();
  }

  private receive(message: Uint8Array, from: string): void {
    const decoder = decoding.createDecoder(message);
    switch (decoding.readVarUint(decoder)) {
      case MESSAGE_STATE_VECTOR: {
        const stateVector = decoding.readVarUint8Array(decoder);
        const update = Y.encodeStateAsUpdate(this.doc, stateVector);
        this.link.send(this.encode(MESSAGE_UPDATE, (encoder) => encoding.writeVarUint8Array(encoder, update)), from);
        break;
      }
      case MESSAGE_UPDATE:
        Y.applyUpdate(this.doc, decoding.readVarUint8Array(decoder), this);
        break;
      case MESSAGE_AWARENESS:
        this.awarenessClientByPeer.set(from, decoding.readVarUint(decoder));
        applyAwarenessUpdate(this.awareness, decoding.readVarUint8Array(decoder), this);
        break;
    }
  }

  private encodeAwareness(clientIds: number[]): Uint8Array {
    return this.encode(MESSAGE_AWARENESS, (encoder) => {
      encoding.writeVarUint(encoder, this.doc.clientID);
      encoding.writeVarUint8Array(encoder, encodeAwarenessUpdate(this.awareness, clientIds));
    });
  }

  private encode(type: number, write: (encoder: encoding.Encoder) => void): Uint8Array {
    const encoder = encoding.createEncoder();
    encoding.writeVarUint(encoder, type);
    write(encoder);
    return encoding.toUint8Array(encoder);
  }
}

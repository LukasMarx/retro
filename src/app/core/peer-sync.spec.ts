import { describe, expect, it } from 'vitest';
import * as Y from 'yjs';
import { PeerLink, PeerSyncProvider } from './peer-sync';

class FakeLink implements PeerLink {
  public onMessage: ((message: Uint8Array, from: string) => void) | null = null;
  public onPeerJoin: ((peerId: string) => void) | null = null;
  public onPeerLeave: ((peerId: string) => void) | null = null;
  public readonly remotes = new Map<string, FakeLink>();

  constructor(public readonly id: string) {}

  public send(message: Uint8Array, to?: string): void {
    for (const [peerId, remote] of this.remotes) {
      if (!to || to === peerId) {
        remote.onMessage?.(message.slice(), this.id);
      }
    }
  }

  public leave(): void {
    for (const remote of this.remotes.values()) {
      remote.remotes.delete(this.id);
      remote.onPeerLeave?.(this.id);
    }
    this.remotes.clear();
  }
}

const connect = (a: FakeLink, b: FakeLink): void => {
  a.remotes.set(b.id, b);
  b.remotes.set(a.id, a);
  a.onPeerJoin?.(b.id);
  b.onPeerJoin?.(a.id);
};

const peer = (id: string): { doc: Y.Doc; link: FakeLink; provider: PeerSyncProvider } => {
  const doc = new Y.Doc();
  const link = new FakeLink(id);
  return { doc, link, provider: new PeerSyncProvider(doc, link) };
};

describe('PeerSyncProvider', () => {
  it('syncs existing state to a joining peer', () => {
    const a = peer('a');
    const b = peer('b');
    a.doc.getMap('cards').set('c1', { text: 'Vorher geschrieben' });

    connect(a.link, b.link);

    expect(b.doc.getMap('cards').get('c1')).toEqual({ text: 'Vorher geschrieben' });
  });

  it('merges state that both peers wrote while apart', () => {
    const a = peer('a');
    const b = peer('b');
    a.doc.getMap('cards').set('c1', { text: 'von A' });
    b.doc.getMap('cards').set('c2', { text: 'von B' });

    connect(a.link, b.link);

    expect([...a.doc.getMap('cards').keys()].sort()).toEqual(['c1', 'c2']);
    expect([...b.doc.getMap('cards').keys()].sort()).toEqual(['c1', 'c2']);
  });

  it('forwards live updates in both directions', () => {
    const a = peer('a');
    const b = peer('b');
    connect(a.link, b.link);

    a.doc.getMap('meta').set('phase', 'collect');
    b.doc.getMap('cards').set('c1', { text: 'live' });

    expect(b.doc.getMap('meta').get('phase')).toBe('collect');
    expect(a.doc.getMap('cards').get('c1')).toEqual({ text: 'live' });
  });

  it('shares presence and removes it when a peer leaves', () => {
    const a = peer('a');
    const b = peer('b');
    a.provider.awareness.setLocalStateField('user', { name: 'Anna' });
    connect(a.link, b.link);

    expect(b.provider.awareness.getStates().get(a.doc.clientID)).toEqual({ user: { name: 'Anna' } });
    expect(b.provider.peers.has('a')).toBe(true);

    a.link.leave();

    expect(b.provider.awareness.getStates().has(a.doc.clientID)).toBe(false);
    expect(b.provider.peers.size).toBe(0);
  });
});

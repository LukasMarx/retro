export interface RoomRoute {
  roomId: string;
  password: string;
}

export const parseRoomHash = (hash: string): RoomRoute | null => {
  const params = new URLSearchParams(hash.replace(/^#/, ''));
  const roomId = params.get('room');
  const password = params.get('key');
  return roomId && password ? { roomId, password } : null;
};

export const roomHash = (route: RoomRoute): string => `#room=${route.roomId}&key=${route.password}`;

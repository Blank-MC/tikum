export const queryKeys = {
  room: (code: string) => ['room', code.toUpperCase()] as const,
  participants: (roomId: string) => ['participants', roomId] as const,
  venues: (roomId: string) => ['venues', roomId] as const,
  votes: (roomId: string) => ['votes', roomId] as const,
};

import { io } from 'socket.io-client';
import { SERVER_ORIGIN } from './config';

/*
 * Live updates from the backend (same Socket.IO channel the web app uses).
 * Events: notification:new, notification:read, notification:read-all, data:changed { entity }.
 */
let socket = null;
const listeners = new Map(); // event -> Set<handler>

export function connectSocket(token) {
  disconnectSocket();
  if (!token) return;
  socket = io(SERVER_ORIGIN, { auth: { token }, transports: ['websocket'], reconnectionDelayMax: 10000 });
  for (const [event, set] of listeners) set.forEach((h) => socket.on(event, h));
}

export function disconnectSocket() {
  if (socket) socket.disconnect();
  socket = null;
}

/** Subscribe to an event; returns an unsubscribe function. */
export function onSocket(event, handler) {
  if (!listeners.has(event)) listeners.set(event, new Set());
  listeners.get(event).add(handler);
  socket?.on(event, handler);
  return () => {
    listeners.get(event)?.delete(handler);
    socket?.off(event, handler);
  };
}

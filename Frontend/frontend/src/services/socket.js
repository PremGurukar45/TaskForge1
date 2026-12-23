// Placeholder: the backend has no confirmed real-time endpoint yet, so nothing imports this file.
export function connectSocket(url, onMessage) {
  const socket = new WebSocket(url);
  socket.addEventListener('message', event => onMessage(JSON.parse(event.data)));
  return () => socket.close();
}

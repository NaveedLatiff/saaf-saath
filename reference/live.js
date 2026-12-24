// One small channel per event. The big screen and the organiser's phone listen to it.
const rooms = new Map();
export function listen(eventId, req, res) {
  res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.write('retry: 2000\n\n');
  const room = rooms.get(eventId) || new Set(); rooms.set(eventId, room); room.add(res);
  const beat = setInterval(() => res.write(': still here\n\n'), 20000);
  req.on('close', () => { clearInterval(beat); room.delete(res); if (!room.size) rooms.delete(eventId); });
}
export const say = (eventId, type, data) => rooms.get(eventId)?.forEach(r => r.write(`event: ${type}\ndata: ${JSON.stringify(data)}\n\n`));

/**
 * Servidor de sinalização simples para Call dos Cria.
 * Responsável apenas por:
 * - criar/entrar em salas por código
 * - listar participantes
 * - repassar ofertas/respostas/ICE (WebRTC)
 *
 * Uso:
 *   npm install
 *   npm run dev:server
 *   (ou) PORT=3001 node server/index.js
 */
const http = require('http');
const { Server } = require('socket.io');

const PORT = process.env.PORT || 3001;
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';

const server = http.createServer((req, res) => {
  const url = req.url || '/';

  // Healthcheck (Render/UptimeRobot). Também "acorda" e confirma que o processo está vivo.
  if (url === '/health' || url === '/healthz' || url === '/ping') {
    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    res.end(JSON.stringify({ ok: true, service: 'call-dos-cria-signaling', rooms: rooms.size, ts: Date.now() }));
    return;
  }

  if (url === '/' || url === '/status') {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end('Call dos Cria signaling server online');
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Not found');
});

const io = new Server(server, {
  cors: {
    origin: CORS_ORIGIN === '*' ? '*' : CORS_ORIGIN.split(',').map((s) => s.trim()),
    methods: ['GET', 'POST'],
  },
});

// roomCode -> Map(socketId -> { id, nickname })
const rooms = new Map();

function getRoom(roomCode) {
  if (!rooms.has(roomCode)) rooms.set(roomCode, new Map());
  return rooms.get(roomCode);
}

function roomPeers(roomCode) {
  const room = rooms.get(roomCode);
  if (!room) return [];
  return Array.from(room.values());
}

function cleanupRoom(roomCode) {
  const room = rooms.get(roomCode);
  if (room && room.size === 0) rooms.delete(roomCode);
}

io.on('connection', (socket) => {
  let currentRoom = null;
  let currentNickname = null;

  socket.on('join-room', ({ roomCode, nickname }, ack) => {
    try {
      const cleanCode = String(roomCode || '').trim().toLowerCase();
      const cleanName = String(nickname || '').trim().slice(0, 32) || 'Convidado';

      if (!cleanCode) {
        ack?.({ ok: false, error: 'Código da sala é obrigatório.' });
        return;
      }

      // Sai da sala anterior se houver
      if (currentRoom) {
        socket.leave(currentRoom);
        const prev = rooms.get(currentRoom);
        prev?.delete(socket.id);
        socket.to(currentRoom).emit('peer-left', { peerId: socket.id });
        cleanupRoom(currentRoom);
      }

      currentRoom = cleanCode;
      currentNickname = cleanName;
      socket.join(cleanCode);

      const room = getRoom(cleanCode);
      const peers = roomPeers(cleanCode); // antes de adicionar
      room.set(socket.id, { id: socket.id, nickname: cleanName });

      // Envia para quem entrou a lista de quem já está na sala
      ack?.({
        ok: true,
        roomCode: cleanCode,
        selfId: socket.id,
        peers,
      });

      // Avisa os demais
      socket.to(cleanCode).emit('peer-joined', {
        peerId: socket.id,
        nickname: cleanName,
      });
    } catch (err) {
      console.error('join-room error', err);
      ack?.({ ok: false, error: 'Erro ao entrar na sala.' });
    }
  });

  // Sinalização WebRTC (repasse direto)
  socket.on('signal', ({ to, data }) => {
    if (!to || !data) return;
    io.to(to).emit('signal', {
      from: socket.id,
      nickname: currentNickname,
      data,
    });
  });

  socket.on('peer-media-state', ({ audioEnabled, videoEnabled, screenSharing, deafened }) => {
    if (!currentRoom) return;
    socket.to(currentRoom).emit('peer-media-state', {
      peerId: socket.id,
      audioEnabled,
      videoEnabled,
      screenSharing,
      deafened,
    });
  });

  socket.on('leave-room', () => {
    if (!currentRoom) return;
    const room = rooms.get(currentRoom);
    room?.delete(socket.id);
    socket.leave(currentRoom);
    socket.to(currentRoom).emit('peer-left', { peerId: socket.id });
    cleanupRoom(currentRoom);
    currentRoom = null;
  });

  socket.on('disconnect', () => {
    if (!currentRoom) return;
    const room = rooms.get(currentRoom);
    room?.delete(socket.id);
    socket.to(currentRoom).emit('peer-left', { peerId: socket.id });
    cleanupRoom(currentRoom);
  });
});

server.listen(PORT, () => {
  console.log(`[call-dos-cria] signaling server listening on :${PORT}`);
});

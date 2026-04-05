const { createServer } = require('http')
const { parse } = require('url')
const next = require('next')
const { Server } = require('socket.io')

const dev = process.env.NODE_ENV !== 'production'
// Disable Turbopack — uses webpack which works without node in shell PATH
const app = next({ dev, turbopack: false, webpack: true })
const handle = app.getRequestHandler()

// In-memory room registry: roomId → { users: Map<socketId, {name}>, maxSize: number, creatorId: string }
const rooms = new Map()

// Per-socket rate limiting: socketId → { count, resetAt }
const rateLimits = new Map()
const MAX_MSG_PER_SECOND = 10
const MAX_ROOM_SIZE = 50
const MAX_PAYLOAD_BYTES = 65536 // 64 KB

function getRateLimit(socketId) {
  const now = Date.now()
  let rl = rateLimits.get(socketId)
  if (!rl || now > rl.resetAt) {
    rl = { count: 0, resetAt: now + 1000 }
    rateLimits.set(socketId, rl)
  }
  return rl
}

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    const parsedUrl = parse(req.url, true)
    handle(req, res, parsedUrl)
  })

  const io = new Server(httpServer, {
    cors: {
      origin: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
      methods: ['GET', 'POST'],
    },
    maxHttpBufferSize: MAX_PAYLOAD_BYTES * 2,
  })

  io.on('connection', (socket) => {
    let currentRoom = null

    socket.on('join-room', ({ roomId, displayName, maxSize }) => {
      if (!roomId || !displayName) return

      // Leave previous room if any
      if (currentRoom) {
        const prevRoomData = rooms.get(currentRoom)
        if (prevRoomData) {
          prevRoomData.users.delete(socket.id)
          if (prevRoomData.users.size === 0) rooms.delete(currentRoom)
          else socket.to(currentRoom).emit('user-left', {
            socketId: socket.id,
            displayName,
            userCount: prevRoomData.users.size,
          })
        }
        socket.leave(currentRoom)
      }

      // Create room if new (first joiner sets maxSize)
      if (!rooms.has(roomId)) {
        const limit = Math.min(Math.max(parseInt(maxSize) || MAX_ROOM_SIZE, 2), MAX_ROOM_SIZE)
        rooms.set(roomId, { users: new Map(), maxSize: limit, creatorId: socket.id })
      }
      const roomData = rooms.get(roomId)

      // Enforce per-room size limit
      if (roomData.users.size >= roomData.maxSize) {
        socket.emit('error', { message: `Room is full (max ${roomData.maxSize} users)` })
        return
      }

      roomData.users.set(socket.id, { name: displayName })
      socket.join(roomId)
      currentRoom = roomId

      // Send current participants + room info to the new joiner
      socket.emit('room-users', {
        users: Array.from(roomData.users.entries()).map(([socketId, { name }]) => ({
          socketId,
          displayName: name,
        })),
        maxSize: roomData.maxSize,
        isCreator: roomData.creatorId === socket.id,
      })

      // Broadcast user-joined to everyone else
      socket.to(roomId).emit('user-joined', {
        socketId: socket.id,
        displayName,
        userCount: roomData.users.size,
      })
    })

    socket.on('end-room', ({ roomId }) => {
      if (!roomId || !currentRoom || currentRoom !== roomId) return
      const roomData = rooms.get(roomId)
      if (!roomData) return
      // Broadcast room-ended to all participants then clean up
      io.to(roomId).emit('room-ended', { by: roomData.users.get(socket.id)?.name || 'Someone' })
      rooms.delete(roomId)
    })

    socket.on('send-message', ({ roomId, encryptedPayload, timestamp }) => {
      if (!roomId || !encryptedPayload || !currentRoom) return

      // Payload size check
      if (Buffer.byteLength(encryptedPayload, 'utf8') > MAX_PAYLOAD_BYTES) {
        socket.emit('error', { message: 'Message too large' })
        return
      }

      // Rate limiting
      const rl = getRateLimit(socket.id)
      rl.count++
      if (rl.count > MAX_MSG_PER_SECOND) {
        socket.emit('error', { message: 'Sending too fast, slow down' })
        return
      }

      const roomData = rooms.get(roomId)
      if (!roomData) return
      const sender = roomData.users.get(socket.id)
      if (!sender) return

      // Relay encrypted payload — server never decrypts
      io.to(roomId).emit('receive-message', {
        encryptedPayload,
        senderId: socket.id,       // server-injected, not client-supplied
        senderName: sender.name,   // server-injected from room map
        timestamp: timestamp || Date.now(),
      })
    })

    socket.on('typing', ({ roomId, displayName }) => {
      if (!roomId || !currentRoom) return
      socket.to(roomId).emit('typing', { displayName, socketId: socket.id })
    })

    socket.on('disconnect', () => {
      rateLimits.delete(socket.id)
      if (!currentRoom) return
      const roomData = rooms.get(currentRoom)
      if (!roomData) return
      const user = roomData.users.get(socket.id)
      roomData.users.delete(socket.id)
      if (roomData.users.size === 0) rooms.delete(currentRoom)
      else if (user) {
        socket.to(currentRoom).emit('user-left', {
          socketId: socket.id,
          displayName: user.name,
          userCount: roomData.users.size,
        })
      }
    })
  })

  const PORT = process.env.PORT || 3000
  httpServer.listen(PORT, () => {
    console.log(`> Ready on http://localhost:${PORT}`)
  })
})

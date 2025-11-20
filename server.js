const express = require('express');
const http = require('http');
const socketIo = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

  
app.use(express.static('public'));


const users = {};

io.on('connection', (socket) => {
  console.log('Новый клиент подключился:', socket.id);


  socket.on('user join', ({ name, color }) => {
   
    users[socket.id] = { name, color };

  
    const onlineNames = Object.values(users)
      .map(u => u.name)
      .filter(n => n !== name);

    if (onlineNames.length === 0) {
      socket.emit('system message', 'Добро пожаловать. Вы первый в чате.');
    } else {
      socket.emit('system message', `Добро пожаловать. В чате уже присутствуют: ${onlineNames.join(', ')}.`);
    }

   
    socket.broadcast.emit('system message', `${name} присоединился к чату.`);
    socket.broadcast.emit('user list', Object.values(users).map(u => u.name));

 
    io.emit('user list', Object.values(users).map(u => u.name));
  });

  
  socket.on('chat message', ({ text, to }) => {
    const sender = users[socket.id];
    if (!sender) return;

    const messageData = {
      name: sender.name,
      text: text,
      color: sender.color,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    if (to) {
     
      const recipientId = Object.keys(users).find(id => users[id].name === to);
      if (recipientId) {
        io.to(recipientId).emit('private message', { ...messageData, to });
        socket.emit('private message', { ...messageData, to }); // и отправителю тоже
      }
    } else {
     
      io.emit('chat message', messageData);
    }
  });


  socket.on('disconnect', () => {
    const user = users[socket.id];
    if (user) {
      delete users[socket.id];
      io.emit('system message', `${user.name} покинул чат.`);
      io.emit('user list', Object.values(users).map(u => u.name));
    }
    console.log('Клиент отключился:', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
});

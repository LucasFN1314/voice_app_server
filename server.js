const express = require('express');
const { AccessToken, RoomServiceClient } = require('livekit-server-sdk'); // <--- AGREGAMOS ESTO
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());

// Cliente para hablar con la API de LiveKit (para listar salas)
const svc = new RoomServiceClient(
    process.env.LIVEKIT_URL.replace('ws://', 'http://').replace('wss://', 'https://'), // La API usa HTTP
    process.env.LIVEKIT_API_KEY,
    process.env.LIVEKIT_API_SECRET
);

const createToken = async (participantName, roomName) => {
    // Si no pasan nombre, inventamos uno
    const identity = participantName || `Moto_${Math.floor(Math.random() * 10000)}`;
    
    // Si no pasan sala, usamos una por defecto
    const room = roomName || 'Rodada_General';

    const at = new AccessToken(
        process.env.LIVEKIT_API_KEY,
        process.env.LIVEKIT_API_SECRET,
        {
            identity: identity,
            ttl: '24h', // <--- ACÁ CAMBIAS LA DURACIÓN (ej: '12h', '30m')
        }
    );

    at.addGrant({
        roomJoin: true,
        room: room,      // <--- AHORA LA SALA ES DINÁMICA
        canPublish: true,
        canSubscribe: true,
    });

    return await at.toJwt();
};

// ENDPOINT 1: Pedir Token (con sala opcional)
app.get('/token', async (req, res) => {
    try {
        const { name, room } = req.query; // Leemos ?name=Martin&room=Ruta2
        const token = await createToken(name, room);
        
        console.log(`🎟️ Token creado para ${name || 'Anon'} en sala: ${room || 'General'}`);

        res.json({
            token: token,
            url: process.env.LIVEKIT_URL
        });
    } catch (e) {
        res.status(500).send('Error: ' + e.message);
    }
});

// ENDPOINT 2: Listar Salas Activas
app.get('/rooms', async (req, res) => {
    try {
        // Le preguntamos a LiveKit qué salas existen
        const rooms = await svc.listRooms();
        // Devolvemos solo los nombres
        const roomNames = rooms.map(r => r.name);
        res.json(roomNames);
    } catch (e) {
        console.error(e);
        res.status(500).json([]);
    }
});

app.listen(process.env.PORT || 3000, "0.0.0.0", () => {
    console.log(`🚀 Backend Multi-Sala listo en puerto ${process.env.PORT || 3000}`);
});

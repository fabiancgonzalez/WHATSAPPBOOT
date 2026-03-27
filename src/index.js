require('dotenv').config();
const express = require('express');
const app = express();
const PORT = process.env.PORT || 3000;
const { google } = require("googleapis");
app.use(express.json());

// Inicializar WhatsApp
const whatsappClient = require('./whatsapp');

// Crear nuevo recordatorio
app.post('/api/reminders', async (req, res) => {
  try {
    const { db } = require('./config/firebase');
    const { name, phone, start, reminderSent } = req.body;
    const doc = await db.collection('appointments').add({ name, phone, start, reminderSent: !!reminderSent });
    res.json({ status: 'ok', id: doc.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Eliminar recordatorio
app.delete('/api/reminders/:id', async (req, res) => {
  try {
    const { db } = require('./config/firebase');
    const { id } = req.params;
    await db.collection('appointments').doc(id).delete();
    res.json({ status: 'ok' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Enviar recordatorio manualmente
app.post('/api/reminders/:id/send', async (req, res) => {
  try {
    const { db } = require('./config/firebase');
    const { id } = req.params;
    const doc = await db.collection('appointments').doc(id).get();
    if (!doc.exists) return res.status(404).json({ error: 'No existe el recordatorio' });
    const data = doc.data();
    const whatsappClient = require('./whatsapp');
    if (data.phone) {
      await whatsappClient.sendMessage(data.phone, `Hola ${data.name}, recuerda tu cita a las ${new Date(data.start).toLocaleTimeString()}`);
      await db.collection('appointments').doc(id).update({ reminderSent: true });
      res.json({ status: 'ok' });
    } else {
      res.status(400).json({ error: 'No hay teléfono' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Endpoint para editar un recordatorio
app.put('/api/reminders/:id', async (req, res) => {
  try {
    const { db } = require('./config/firebase');
    const { id } = req.params;
    const { name, phone } = req.body;
    await db.collection('appointments').doc(id).update({ name, phone });
    res.json({ status: 'ok' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Endpoint API para listar recordatorios
app.get('/api/reminders', async (req, res) => {
  try {
    const { db } = require('./config/firebase');
    const snapshot = await db.collection('appointments').orderBy('start', 'desc').limit(100).get();
    const reminders = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    res.json(reminders);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


app.get('/', (req, res) => {
  res.send('WhatsAppBot Fisio API funcionando');
});


// Inicializar Firebase

const admin = require('./config/firebase');
const { oAuth2Client, calendar } = require('./config/google/calendar');
// Endpoint para iniciar autenticación Google OAuth2
app.get('/google/auth', (req, res) => {
  const scopes = [
    'https://www.googleapis.com/auth/calendar',
    'https://www.googleapis.com/auth/calendar.events'
  ];
  const url = oAuth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: scopes
  });
  res.redirect(url);
});

// Endpoint para recibir el callback de Google OAuth2
app.get('/google/callback', async (req, res) => {
  const code = req.query.code;
  if (!code) return res.status(400).send('No code provided');
  try {
    const { tokens } = await oAuth2Client.getToken(code);
    oAuth2Client.setCredentials(tokens);
    // Guardar token en disco
    const fs = require('fs');
    const path = require('path');
    fs.writeFileSync(path.join(__dirname, 'config/google/token.json'), JSON.stringify(tokens));
    res.send('Autenticación exitosa. Puedes cerrar esta ventana.');
  } catch (err) {
    res.status(500).send('Error autenticando: ' + err.message);
  }
});

// Ejemplo: crear evento en Google Calendar
app.post('/calendar/event', async (req, res) => {
  const { summary, description, start, end } = req.body;
  try {
    const event = {
      summary,
      description,
      start: { dateTime: start, timeZone: 'America/Mexico_City' },
      end: { dateTime: end, timeZone: 'America/Mexico_City' }
    };
    const response = await calendar.events.insert({
      calendarId: 'primary',
      resource: event
    });
    res.json({ status: 'ok', eventId: response.data.id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/firebase-test', async (req, res) => {
  try {
    const time = Date.now();
    await admin.firestore().collection('test').doc('ping').set({ time });
    res.json({ status: 'ok', time });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// Guardamos el token en memoria (en producción usá una DB o sesión)
let userTokens = null;

// Creamos el cliente OAuth2
function getOAuthClient() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.REDIRECT_URI
  );
}

// ─── RUTA 1: Iniciar flujo OAuth ─────────────────────────────────────────────
// GET /google/auth → redirige al login de Google
app.get("/google/auth", (req, res) => {
  const oauth2Client = getOAuthClient();

  const authUrl = oauth2Client.generateAuthUrl({
    access_type: "offline",   // para recibir refresh_token
    scope: ["https://www.googleapis.com/auth/calendar"],
  });

  res.redirect(authUrl);
});

// ─── RUTA 2: Callback de Google ───────────────────────────────────────────────
// Google redirige aquí con un ?code=...
app.get("/google/callback", async (req, res) => {
  const { code } = req.query;

  if (!code) return res.status(400).send("Falta el código de autorización");

  try {
    const oauth2Client = getOAuthClient();
    const { tokens } = await oauth2Client.getToken(code);
    userTokens = tokens; // guardamos access_token + refresh_token

    res.send("✅ Autenticación exitosa. Ya podés crear eventos en /calendar/event");
  } catch (error) {
    console.error(error);
    res.status(500).send("Error al obtener tokens");
  }
});

// ─── RUTA 3: Crear evento en Google Calendar ──────────────────────────────────
// POST /calendar/event
// Body: { summary, description, start, end }
app.post("/calendar/event", async (req, res) => {
  if (!userTokens) {
    return res.status(401).send("No autenticado. Visitá /google/auth primero.");
  }

  const { summary, description, start, end } = req.body;

  try {
    const oauth2Client = getOAuthClient();
    oauth2Client.setCredentials(userTokens);

    const calendar = google.calendar({ version: "v3", auth: oauth2Client });

    const event = await calendar.events.insert({
      calendarId: "primary",
      requestBody: {
        summary,
        description,
        start: { dateTime: start, timeZone: "America/Argentina/Cordoba" },
        end:   { dateTime: end,   timeZone: "America/Argentina/Cordoba" },
      },
    });

    res.json({ message: "Evento creado", link: event.data.htmlLink });
  } catch (error) {
    console.error(error);
    res.status(500).send("Error al crear el evento");
  }
});






// Servir archivos estáticos del frontend
const path = require('path');
app.use(express.static(path.join(__dirname, '../frontend')));

app.listen(PORT, () => {
  console.log(`Servidor escuchando en puerto ${PORT}`);
  console.log(`Panel web:  http://localhost:${PORT}/index.html`);
  whatsappClient.initialize();
  // Lanzar recordatorios automáticos cada 5 minutos
  const { sendReminders } = require('./reminders');
  setInterval(sendReminders, 5 * 60 * 1000);
});

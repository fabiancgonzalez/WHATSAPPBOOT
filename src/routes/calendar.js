const express = require("express");
const { google } = require("googleapis");
const { db } = require("../firebase");
const requireAuth = require("../middleware/requireAuth");
const { getOAuthClient } = require("./auth");

const router = express.Router();

// Carga tokens desde Firebase y refresca si están vencidos
async function getAuthenticatedClient(userId) {
  const doc = await db.collection("users").doc(userId).get();
  if (!doc.exists) throw new Error("Usuario no encontrado en Firebase");

  const { tokens } = doc.data();
  const oauth2Client = getOAuthClient();
  oauth2Client.setCredentials(tokens);

  // Cuando el cliente renueva el token, lo guardamos en Firebase
  oauth2Client.on("tokens", async (newTokens) => {
    const updated = { "tokens.access_token": newTokens.access_token, "tokens.expiry_date": newTokens.expiry_date };
    if (newTokens.refresh_token) {
      updated["tokens.refresh_token"] = newTokens.refresh_token;
    }
    await db.collection("users").doc(userId).update(updated);
    console.log(`🔄 Token renovado para ${userId}`);
  });

  return oauth2Client;
}

// POST /calendar/event — protegido por middleware
router.post("/calendar/event", requireAuth, async (req, res) => {
  const { summary, description, start, end } = req.body;

  if (!summary || !start || !end) {
    return res.status(400).json({ error: "Faltan campos: summary, start, end" });
  }

  try {
    const auth = await getAuthenticatedClient(req.session.userId);
    const calendar = google.calendar({ version: "v3", auth });

    const event = await calendar.events.insert({
      calendarId: "primary",
      requestBody: {
        summary,
        description,
        start: { dateTime: start, timeZone: "America/Argentina/Cordoba" },
        end:   { dateTime: end,   timeZone: "America/Argentina/Cordoba" },
      },
    });

    res.json({
      message: "✅ Evento creado",
      link: event.data.htmlLink,
      eventId: event.data.id,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al crear el evento" });
  }
});

module.exports = router;
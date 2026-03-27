const express = require("express");
const { google } = require("googleapis");
const { db } = require("../firebase");

const router = express.Router();

function getOAuthClient() {
  return new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.REDIRECT_URI
  );
}

// GET /google/auth → redirige a Google
router.get("/google/auth", (req, res) => {
  const oauth2Client = getOAuthClient();

  const authUrl = oauth2Client.generateAuthUrl({
    access_type: "offline",
    prompt: "consent", // fuerza el refresh_token en cada login
    scope: [
      "https://www.googleapis.com/auth/calendar",
      "https://www.googleapis.com/auth/userinfo.email",
    ],
  });

  res.redirect(authUrl);
});

// GET /google/callback → recibe el code, guarda tokens en Firebase
router.get("/google/callback", async (req, res) => {
  const { code } = req.query;
  if (!code) return res.status(400).send("Falta el código de autorización");

  try {
    const oauth2Client = getOAuthClient();
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    // Obtenemos el email del usuario como ID único
    const oauth2 = google.oauth2({ version: "v2", auth: oauth2Client });
    const { data: userInfo } = await oauth2.userinfo.get();
    const userId = userInfo.email;

    // Guardamos los tokens en Firestore
    await db.collection("users").doc(userId).set({
      email: userId,
      tokens: {
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token ?? null,
        expiry_date: tokens.expiry_date,
      },
      updatedAt: new Date().toISOString(),
    }, { merge: true }); // merge:true para no pisar el refresh_token si ya existe

    // Guardamos el userId en sesión
    req.session.userId = userId;

    res.send(`✅ Autenticado como ${userId}. Ya podés usar /calendar/event`);
  } catch (error) {
    console.error(error);
    res.status(500).send("Error en el callback de Google");
  }
});

// GET /logout
router.get("/logout", (req, res) => {
  req.session.destroy();
  res.send("Sesión cerrada");
});

module.exports = { router, getOAuthClient };
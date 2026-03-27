const { google } = require('googleapis');
const path = require('path');
const fs = require('fs');

// Cargar credenciales desde variables de entorno o archivo
const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI;

const oAuth2Client = new google.auth.OAuth2(
  CLIENT_ID,
  CLIENT_SECRET,
  REDIRECT_URI
);

// Cargar token si existe
const TOKEN_PATH = path.join(__dirname, 'token.json');
if (fs.existsSync(TOKEN_PATH)) {
  const token = JSON.parse(fs.readFileSync(TOKEN_PATH));
  oAuth2Client.setCredentials(token);
}

module.exports = {
  oAuth2Client,
  calendar: google.calendar({ version: 'v3', auth: oAuth2Client })
};

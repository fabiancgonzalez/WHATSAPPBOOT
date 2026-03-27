const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const { db } = require('./config/firebase');

const client = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: { headless: true }
});

client.on('qr', qr => {
  qrcode.generate(qr, { small: true });
  console.log('Escanea este QR con WhatsApp para iniciar sesión.');
});

client.on('ready', () => {
  console.log('WhatsApp conectado y listo.');
});

client.on('message', async msg => {
  if (msg.body.toLowerCase() === 'hola') {
    await msg.reply('¡Hola! Soy tu asistente de citas. ¿En qué puedo ayudarte?');
  }
  // Aquí puedes agregar más lógica para reservas, cancelaciones, etc.
});

module.exports = client;

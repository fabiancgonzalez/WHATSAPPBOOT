const admin = require('firebase-admin');
const whatsappClient = require('./whatsapp');
const { db } = require('./config/firebase');

// Consulta las citas próximas y envía recordatorios
async function sendReminders() {
  const now = Date.now();
  const oneHour = 60 * 60 * 1000;
  const snapshot = await db.collection('appointments')
    .where('reminderSent', '==', false)
    .where('start', '>=', now)
    .where('start', '<', now + oneHour)
    .get();

  for (const doc of snapshot.docs) {
    const data = doc.data();
    // Enviar recordatorio por WhatsApp
    if (data.phone) {
      await whatsappClient.sendMessage(data.phone, `Hola ${data.name}, recuerda tu cita a las ${new Date(data.start).toLocaleTimeString()}`);
    }
    // Marcar como enviado
    await doc.ref.update({ reminderSent: true });
  }
}

module.exports = { sendReminders };

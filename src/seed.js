
const { db } = require('./config/firebase');

async function seed() {
  // db ya está importado desde config/firebase.js
  const baseDate = new Date('2026-03-27T14:58:00');
  const records = [
    {
      name: 'Fabian Gonzalez',
      phone: '3513729188',
      email: 'ceferinomonier@gmail.com',
      start: baseDate.getTime(),
      reminderSent: false
    },
    {
      name: 'Fabian Gonzalez',
      phone: '3513729188',
      email: 'ceferinomonier@gmail.com',
      start: new Date(baseDate.getTime() + 3600000).getTime(), // +1h
      reminderSent: false
    },
    {
      name: 'Fabian Gonzalez',
      phone: '3513729188',
      email: 'ceferinomonier@gmail.com',
      start: new Date(baseDate.getTime() + 2*3600000).getTime(), // +2h
      reminderSent: false
    }
  ];
  for (const r of records) {
    await db.collection('appointments').add(r);
    console.log('Recordatorio creado:', r);
  }
  console.log('Seed completado.');
  process.exit(0);
}

seed();

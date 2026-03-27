async function deleteReminder(id) {
  if (!confirm('¿Seguro que deseas eliminar este recordatorio?')) return;
  await fetch(`/api/reminders/${id}`, { method: 'DELETE' });
  window.location.reload();
}

window.deleteReminder = deleteReminder;

async function sendReminder(id) {
  await fetch(`/api/reminders/${id}/send`, { method: 'POST' });
  alert('Recordatorio enviado');
  window.location.reload();
}

window.sendReminder = sendReminder;

async function addReminder() {
  const name = prompt('Nombre del paciente:');
  const phone = prompt('Teléfono:');
  const start = prompt('Fecha y hora (YYYY-MM-DDTHH:mm):');
  if (name && phone && start) {
    await fetch('/api/reminders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, phone, start: new Date(start).getTime(), reminderSent: false })
    });
    window.location.reload();
  }
}

window.addReminder = addReminder;

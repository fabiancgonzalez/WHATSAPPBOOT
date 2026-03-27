async function fetchReminders() {
  const res = await fetch('/api/reminders');
  const data = await res.json();
  const tbody = document.querySelector('#reminders tbody');
  tbody.innerHTML = '';
  data.forEach(r => {
    const tr = document.createElement('tr');
    tr.id = 'reminder-' + r.id;
    tr.innerHTML = `
      <td>${r.name}</td>
      <td>${r.phone}</td>
      <td>${new Date(r.start).toLocaleString()}</td>
      <td>${r.reminderSent ? 'Sí' : 'No'}</td>
      <td><button onclick="editReminder('${r.id}')">Editar</button></td>
      <td><button onclick="deleteReminder('${r.id}')">Eliminar</button></td>
      <td><button onclick="sendReminder('${r.id}')">Enviar recordatorio</button></td>
    `;
    tbody.appendChild(tr);
  });
}
document.getElementById('refresh').onclick = fetchReminders;
window.onload = fetchReminders;

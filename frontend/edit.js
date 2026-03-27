async function updateReminder(id, data) {
  const res = await fetch(`/api/reminders/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  return res.json();
}

window.editReminder = function(id) {
  const row = document.getElementById('reminder-' + id);
  const name = prompt('Nuevo nombre:', row.children[0].textContent);
  const phone = prompt('Nuevo teléfono:', row.children[1].textContent);
  if (name && phone) {
    updateReminder(id, { name, phone }).then(() => window.location.reload());
  }
};

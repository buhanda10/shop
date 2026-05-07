function init_fournisseurs() {
  loadFournisseurs();

  document.getElementById('btn-add-fournisseur').addEventListener('click', openAddModal);
  document.querySelector('#fournisseur-modal .close').addEventListener('click', () => {
    document.getElementById('fournisseur-modal').style.display = 'none';
  });
  document.getElementById('fournisseur-form').addEventListener('submit', handleSubmit);
}

async function loadFournisseurs() {
  try {
    const fournisseurs = await apiFetch('/fournisseurs');
    const tbody = document.querySelector('#fournisseurs-table tbody');
    tbody.innerHTML = '';

    fournisseurs.forEach(f => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${f.id}</td>
        <td>${f.nom}</td>
        <td>${f.contact || '-'}</td>
        <td>${f.adresse || '-'}</td>
        <td>
          <button class="action-btn edit-btn" data-id="${f.id}">Modifier</button>
          <button class="action-btn delete-btn" data-id="${f.id}">Supprimer</button>
        </td>
      `;
      tbody.appendChild(row);
    });

    document.querySelectorAll('.edit-btn').forEach(btn => {
      btn.addEventListener('click', () => openEditModal(btn.dataset.id));
    });
    document.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', () => deleteFournisseur(btn.dataset.id));
    });
  } catch (err) {
    alert('Erreur chargement des fournisseurs');
  }
}

function openAddModal() {
  document.getElementById('fournisseur-modal-title').textContent = 'Ajouter un fournisseur';
  document.getElementById('fournisseur-id').value = '';
  document.getElementById('fournisseur-nom').value = '';
  document.getElementById('fournisseur-contact').value = '';
  document.getElementById('fournisseur-adresse').value = '';
  document.getElementById('fournisseur-error').textContent = '';
  document.getElementById('fournisseur-modal').style.display = 'block';
}

async function openEditModal(id) {
  const fournisseurs = await apiFetch('/fournisseurs');
  const f = fournisseurs.find(f => f.id == id);
  if (!f) return;
  document.getElementById('fournisseur-modal-title').textContent = 'Modifier le fournisseur';
  document.getElementById('fournisseur-id').value = f.id;
  document.getElementById('fournisseur-nom').value = f.nom;
  document.getElementById('fournisseur-contact').value = f.contact || '';
  document.getElementById('fournisseur-adresse').value = f.adresse || '';
  document.getElementById('fournisseur-error').textContent = '';
  document.getElementById('fournisseur-modal').style.display = 'block';
}

async function handleSubmit(e) {
  e.preventDefault();
  const id = document.getElementById('fournisseur-id').value;
  const nom = document.getElementById('fournisseur-nom').value.trim();
  const contact = document.getElementById('fournisseur-contact').value.trim();
  const adresse = document.getElementById('fournisseur-adresse').value.trim();

  if (!nom) return;

  const url = id ? `/fournisseurs/${id}` : '/fournisseurs';
  const method = id ? 'PUT' : 'POST';
  const body = { nom, contact, adresse };

  try {
    await apiFetch(url, { method, body: JSON.stringify(body) });
    document.getElementById('fournisseur-modal').style.display = 'none';
    loadFournisseurs();
  } catch (err) {
    document.getElementById('fournisseur-error').textContent = err.message;
  }
}

async function deleteFournisseur(id) {
  if (!confirm('Supprimer ce fournisseur ?')) return;
  try {
    await apiFetch(`/fournisseurs/${id}`, { method: 'DELETE' });
    loadFournisseurs();
  } catch (err) {
    alert('Erreur suppression');
  }
}

window.init_fournisseurs = init_fournisseurs;
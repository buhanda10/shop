var modal = null;

async function init_vendeurs() {
  modal = document.getElementById('vendeur-modal');
  loadVendeurs();

  document.getElementById('btn-add-vendeur').addEventListener('click', openAddModal);
  document.querySelector('#vendeur-modal .close').addEventListener('click', () => modal.style.display = 'none');
  document.getElementById('vendeur-form').addEventListener('submit', handleVendeurSubmit);
}

async function loadVendeurs() {
  try {
    const vendeurs = await apiFetch('/vendeurs');
    const tbody = document.querySelector('#vendeurs-table tbody');
    tbody.innerHTML = '';

    vendeurs.forEach(v => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${v.id}</td>
        <td>${v.nom}</td>
        <td>${v.actif ? 'Actif' : 'Inactif'}</td>
        <td>${formatDate(v.derniere_connexion)}</td>
        <td>
          <button class="action-btn toggle-btn" data-id="${v.id}">${v.actif ? 'Désactiver' : 'Activer'}</button>
          <button class="action-btn edit-btn" data-id="${v.id}">Modifier</button>
          <button class="action-btn delete-btn" data-id="${v.id}">Supprimer</button>
        </td>
        <td>
            <button class="action-btn details-btn" data-id="${v.id}">Détails</button>
        </td>
      `;
      tbody.appendChild(row);
    });

    // Bind events
    document.querySelectorAll('.toggle-btn').forEach(btn => {
      btn.addEventListener('click', () => toggleVendeur(btn.dataset.id));
    });
    document.querySelectorAll('.edit-btn').forEach(btn => {
      btn.addEventListener('click', () => openEditModal(btn.dataset.id));
    });
    document.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', () => deleteVendeur(btn.dataset.id));
    });
    document.querySelectorAll('.details-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const vendeurId = btn.dataset.id;
    // Appelle la navigation avec paramètre
            navigateTo('vendeur-detail', { id: vendeurId });
        });
    });
    } catch (err) {
        alert('Erreur chargement vendeurs');
    }
}

function openAddModal() {
  document.getElementById('modal-title').textContent = 'Ajouter un vendeur';
  document.getElementById('vendeur-id').value = '';
  document.getElementById('vendeur-nom').value = '';
  document.getElementById('vendeur-pass').value = '';
  document.getElementById('vendeur-pass').required = true;
  document.getElementById('vendeur-actif').value = 'true';
  document.getElementById('modal-error').textContent = '';
  modal.style.display = 'block';
}

async function openEditModal(id) {
  document.getElementById('modal-title').textContent = 'Modifier le vendeur';
  const vendeurs = await apiFetch('/vendeurs');
  const v = vendeurs.find(v => v.id == id);
  if (!v) return;
  document.getElementById('vendeur-id').value = v.id;
  document.getElementById('vendeur-nom').value = v.nom;
  document.getElementById('vendeur-pass').value = '';
  document.getElementById('vendeur-pass').required = false;
  document.getElementById('vendeur-actif').value = v.actif.toString();
  document.getElementById('modal-error').textContent = '';
  modal.style.display = 'block';
}

async function handleVendeurSubmit(e) {
  e.preventDefault();
  const id = document.getElementById('vendeur-id').value;
  const nom = document.getElementById('vendeur-nom').value.trim();
  const mot_de_passe = document.getElementById('vendeur-pass').value.trim();
  const actif = document.getElementById('vendeur-actif').value === 'true';

  if (!nom) return;

  const url = id ? `/vendeurs/${id}` : '/vendeurs';
  const method = id ? 'PUT' : 'POST';
  const body = { nom, actif };
  if (mot_de_passe) body.mot_de_passe = mot_de_passe;

  try {
    await apiFetch(url, { method, body: JSON.stringify(body) });
    modal.style.display = 'none';
    loadVendeurs();
  } catch (err) {
    document.getElementById('modal-error').textContent = err.message;
  }
}

async function deleteVendeur(id) {
  if (!confirm('Supprimer ce vendeur ?')) return;
  try {
    await apiFetch(`/vendeurs/${id}`, { method: 'DELETE' });
    loadVendeurs();
  } catch (err) {
    alert('Erreur suppression');
  }
}

async function toggleVendeur(id) {
  try {
    await apiFetch(`/vendeurs/${id}/toggle`, { method: 'PATCH' });
    loadVendeurs();
  } catch (err) {
    alert('Erreur');
  }
}

window.init_vendeurs = init_vendeurs;
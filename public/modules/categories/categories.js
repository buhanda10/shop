function init_categories() {
  loadCategories();

  document.getElementById('btn-add-categorie').addEventListener('click', openAddModal);
  document.querySelector('#categorie-modal .close').addEventListener('click', () => {
    document.getElementById('categorie-modal').style.display = 'none';
  });
  document.getElementById('categorie-form').addEventListener('submit', handleSubmit);
}

async function loadCategories() {
  try {
    const categories = await apiFetch('/categories');
    const tbody = document.querySelector('#categories-table tbody');
    tbody.innerHTML = '';

    categories.forEach(cat => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${cat.id}</td>
        <td>${cat.nom}</td>
        <td>
          <button class="action-btn edit-btn" data-id="${cat.id}">Modifier</button>
          <button class="action-btn delete-btn" data-id="${cat.id}">Supprimer</button>
        </td>
      `;
      tbody.appendChild(row);
    });

    document.querySelectorAll('.edit-btn').forEach(btn => {
      btn.addEventListener('click', () => openEditModal(btn.dataset.id));
    });
    document.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', () => deleteCategorie(btn.dataset.id));
    });
  } catch (err) {
    alert('Erreur chargement des catégories');
  }
}

function openAddModal() {
  document.getElementById('categorie-modal-title').textContent = 'Ajouter une catégorie';
  document.getElementById('categorie-id').value = '';
  document.getElementById('categorie-nom').value = '';
  document.getElementById('categorie-error').textContent = '';
  document.getElementById('categorie-modal').style.display = 'block';
}

async function openEditModal(id) {
  const categories = await apiFetch('/categories');
  const cat = categories.find(c => c.id == id);
  if (!cat) return;
  document.getElementById('categorie-modal-title').textContent = 'Modifier la catégorie';
  document.getElementById('categorie-id').value = cat.id;
  document.getElementById('categorie-nom').value = cat.nom;
  document.getElementById('categorie-error').textContent = '';
  document.getElementById('categorie-modal').style.display = 'block';
}

async function handleSubmit(e) {
  e.preventDefault();
  const id = document.getElementById('categorie-id').value;
  const nom = document.getElementById('categorie-nom').value.trim();
  if (!nom) return;

  const url = id ? `/categories/${id}` : '/categories';
  const method = id ? 'PUT' : 'POST';

  try {
    await apiFetch(url, { method, body: JSON.stringify({ nom }) });
    document.getElementById('categorie-modal').style.display = 'none';
    loadCategories();
  } catch (err) {
    document.getElementById('categorie-error').textContent = err.message;
  }
}

async function deleteCategorie(id) {
  if (!confirm('Supprimer cette catégorie ?')) return;
  try {
    await apiFetch(`/categories/${id}`, { method: 'DELETE' });
    loadCategories();
  } catch (err) {
    alert('Erreur suppression');
  }
}

window.init_categories = init_categories;
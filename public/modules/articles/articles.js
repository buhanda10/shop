async function init_articles() {
  loadArticles();

  document.getElementById('btn-add-article').addEventListener('click', () => {
    navigateTo('article-form');
  });
}

async function loadArticles() {
  try {
    const articles = await apiFetch('/articles');
    const tbody = document.querySelector('#articles-table tbody');
    tbody.innerHTML = '';

    articles.forEach(a => {
      const alerteClass = (a.quantite_stock <= a.seuil_alerte) ? 'style="color:red; font-weight:bold;"' : '';
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${a.id}</td>
        <td><img src="${a.image_url || ''}" alt="${a.nom}" style="width: 50px; height: 50px; object-fit: cover;"></td>
        <td>${a.categorie_nom || '-'}</td>
        <td>${a.prix_vente} FCFA</td>
        <td ${alerteClass}>${a.quantite_stock}</td>
        <td>${a.seuil_alerte}</td>
        <td>
          <button class="action-btn edit-btn" data-id="${a.id}">Modifier</button>
          <button class="action-btn stock-btn" data-id="${a.id}">Entrée stock</button>
          <button class="action-btn hist-btn" data-id="${a.id}">Historique</button>
          <button class="action-btn delete-btn" data-id="${a.id}">Supprimer</button>
        </td>
      `;
      tbody.appendChild(row);
    });

    // Bind events
    document.querySelectorAll('.edit-btn').forEach(btn => btn.addEventListener('click', () => navigateTo('article-form', { id: btn.dataset.id })));
    document.querySelectorAll('.stock-btn').forEach(btn => btn.addEventListener('click', () => navigateTo('entree-stock', { article_id: btn.dataset.id })));
    document.querySelectorAll('.hist-btn').forEach(btn => btn.addEventListener('click', () => navigateTo('mouvements', { article_id: btn.dataset.id })));
    document.querySelectorAll('.delete-btn').forEach(btn => btn.addEventListener('click', () => deleteArticle(btn.dataset.id)));
  } catch (err) {
    alert('Erreur chargement articles');
  }
}

async function deleteArticle(id) {
  if (!confirm('Supprimer cet article ?')) return;
  try {
    await apiFetch(`/articles/${id}`, { method: 'DELETE' });
    loadArticles();
  } catch (err) {
    alert('Erreur suppression');
  }
}

window.init_articles = init_articles;
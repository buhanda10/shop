async function init_article_form() {
  const params = getViewParams();
  const isEdit = params.id != null;
  const articleId = params.id;

  document.getElementById('form-title').textContent = isEdit ? 'Modifier l\'article' : 'Ajouter un article';

  // Charger les catégories
  try {
    const categories = await apiFetch('/categories');
    const select = document.getElementById('article-categorie');
    select.innerHTML = '<option value="">Aucune</option>';
    categories.forEach(cat => {
      select.innerHTML += `<option value="${cat.id}">${cat.nom}</option>`;
    });
  } catch(e) {}

  // Si édition, charger l'article existant
  if (isEdit) {
    try {
      const article = await apiFetch(`/articles/${articleId}`);
      document.getElementById('article-id').value = article.id;
      document.getElementById('article-nom').value = article.nom;
      document.getElementById('article-description').value = article.description || '';
      document.getElementById('article-categorie').value = article.categorie_id || '';
      document.getElementById('article-genre').value = article.genre || '';
      document.getElementById('article-taille').value = article.taille || '';
      document.getElementById('article-couleur').value = article.couleur || '';
      document.getElementById('article-prix-vente').value = article.prix_vente;
      document.getElementById('article-prix-achat').value = article.prix_achat || '';
      document.getElementById('article-code-barre').value = article.code_barre || '';
      document.getElementById('article-quantite').value = article.quantite_stock;
      document.getElementById('article-seuil').value = article.seuil_alerte;
      document.getElementById('article-actif').value = article.actif.toString();
    } catch (err) {
      alert('Erreur chargement article');
      navigateTo('articles');
    }
  }

  document.getElementById('article-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('article-id').value;
    const body = {
      nom: document.getElementById('article-nom').value,
      description: document.getElementById('article-description').value,
      categorie_id: document.getElementById('article-categorie').value || null,
      genre: document.getElementById('article-genre').value || null,
      taille: document.getElementById('article-taille').value || null,
      couleur: document.getElementById('article-couleur').value || null,
      prix_vente: parseFloat(document.getElementById('article-prix-vente').value),
      prix_achat: parseFloat(document.getElementById('article-prix-achat').value) || null,
      code_barre: document.getElementById('article-code-barre').value || null,
      quantite_stock: parseInt(document.getElementById('article-quantite').value) || 0,
      seuil_alerte: parseInt(document.getElementById('article-seuil').value) || 5,
      actif: document.getElementById('article-actif').value === 'true'
    };

    try {
      const url = id ? `/articles/${id}` : '/articles';
      const method = id ? 'PUT' : 'POST';
      await apiFetch(url, { method, body: JSON.stringify(body) });
      navigateTo('articles');
    } catch (err) {
      document.getElementById('form-error').textContent = err.message;
    }
  });
}

window.init_article_form = init_article_form;
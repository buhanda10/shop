async function init_entree_stock() {
  const params = getViewParams();
  const articleId = params.article_id;
  if (!articleId) { navigateTo('articles'); return; }

  // Charger les infos article
  let article;
  try {
    article = await apiFetch(`/articles/${articleId}`);
    document.getElementById('entree-article-nom').textContent = article.nom;
    document.getElementById('entree-stock-actuel').textContent = article.quantite_stock;
    document.getElementById('entree-article-id').value = article.id;
  } catch(e) {
    alert('Article introuvable');
    navigateTo('articles');
    return;
  }

  // Charger les fournisseurs
  try {
    const fournisseurs = await apiFetch('/fournisseurs');
    const select = document.getElementById('entree-fournisseur');
    fournisseurs.forEach(f => select.innerHTML += `<option value="${f.id}">${f.nom}</option>`);
  } catch(e) {}

  document.getElementById('entree-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const quantite = parseInt(document.getElementById('entree-quantite').value);
    if (quantite <= 0) return;

    const body = {
      quantite,
      prix_achat: parseFloat(document.getElementById('entree-prix-achat').value) || undefined,
      fournisseur_id: document.getElementById('entree-fournisseur').value || null,
      commentaire: document.getElementById('entree-commentaire').value
    };

    try {
      await apiFetch(`/articles/${articleId}/entree-stock`, { method: 'POST', body: JSON.stringify(body) });
      alert('Stock mis à jour');
      navigateTo('articles');
    } catch (err) {
      document.getElementById('entree-error').textContent = err.message;
    }
  });
}

window.init_entree_stock = init_entree_stock;
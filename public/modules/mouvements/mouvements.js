async function init_mouvements() {
  const params = getViewParams();
  const articleId = params.article_id;
  try {
    let url = '/mouvements';
    if (articleId) url += `?article_id=${articleId}`;
    const mouvements = await apiFetch(url);
    const tbody = document.querySelector('#mouvements-table tbody');
    tbody.innerHTML = '';

    mouvements.forEach(m => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${new Date(m.date_mouvement).toLocaleString()}</td>
        <td>${m.type_mouvement}</td>
        <td>${m.quantite}</td>
        <td>${m.stock_apres}</td>
        <td>${m.fournisseur_nom || '-'}</td>
        <td>${m.commentaire || ''}</td>
      `;
      tbody.appendChild(row);
    });
  } catch (err) {
    alert('Erreur chargement mouvements');
  }
}

window.init_mouvements = init_mouvements;
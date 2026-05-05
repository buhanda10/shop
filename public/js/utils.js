function formatDate(dateStr) {
    if (!dateStr) return 'Jamais';
    return new
Date(dateStr).toLocaleString();
}
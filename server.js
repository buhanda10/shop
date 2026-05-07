const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const vendeurRoutes = require('./routes/vendeur');
const globalRoutes = require('./routes/global');
const articlesRoutes = require('./routes/articles');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.static('public'));

// Middlewares globaux
app.use(cors());
app.use(express.json());

// Routes
app.use('/api', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/vendeur', vendeurRoutes);
app.use('/api/global', globalRoutes);
app.use('/api/admin', articlesRoutes);
// Route de test
app.get('/', (req, res) => {
  res.send('API Boutique Habillement chez le colonel');
});

app.listen(PORT, () => {
  console.log(`Serveur démarré sur le port localhost:${PORT}`);
});
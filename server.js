const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const globalRoutes = require('./routes/global');
app.use('/api', globalRoutes);


const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const vendeurRoutes = require('./routes/vendeur');

const articlesRoutes = require('./routes/articles');

const PORT = process.env.PORT || 3000;


// Routes
app.use('/api', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/vendeur', vendeurRoutes);
app.use('/api/admin', articlesRoutes);
// Route de test
app.get('/', (req, res) => {
  res.send('API Boutique Habillement chez le colonel');
});

app.listen(PORT, () => {
  console.log(`Serveur démarré sur le port localhost:${PORT}`);
});
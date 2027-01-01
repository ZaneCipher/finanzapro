const path = require('path');
const express = require('express');
const cors = require('cors');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();

// Detrás de un proxy, permite saber la IP real de cada visitante (ver TRUST_PROXY en .env.example)
app.set('trust proxy', parseInt(process.env.TRUST_PROXY, 10) || 0);

const origins = (process.env.CORS_ORIGIN || 'http://localhost:3000,http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(cors({ origin: origins, credentials: true }));
// Va antes del límite general de tamaño: las copias de seguridad tienen el suyo
app.use('/api/backup', require('./routes/backupRoutes'));
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok', app: 'finanzapro' }));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/transactions', require('./routes/transactionRoutes'));
app.use('/api/goals', require('./routes/goalRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/budgets', require('./routes/budgetRoutes'));
app.use('/api/recurring', require('./routes/recurringRoutes'));
app.use('/api/savings', require('./routes/savingRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.post('/api/undo/:id', require('./middleware/auth').protect, require('./controllers/backupController').undo);

// En el arranque local, la API también entrega la interfaz ya compilada
if (process.env.WEB_DIR) {
  app.use(express.static(process.env.WEB_DIR));
  app.get(/^\/(?!api(\/|$)|assets\/)/, (req, res) => res.sendFile(path.join(process.env.WEB_DIR, 'index.html')));
}

app.use(notFound);
app.use(errorHandler);

module.exports = app;

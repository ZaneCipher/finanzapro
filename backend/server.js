const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
require('dotenv').config();

const connectDB = require('./config/db');

const { JWT_SECRET } = process.env;
if (!JWT_SECRET || JWT_SECRET.startsWith('cambia_esto')) {
  console.error('Define JWT_SECRET con un valor propio, largo y aleatorio (ver .env.example)');
  process.exit(1);
}

const app = require('./app');
const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => app.listen(PORT, () => console.log(`API FinanzaPro escuchando en el puerto ${PORT}`)))
  .catch((err) => {
    console.error('No se pudo conectar a MongoDB:', err.message);
    process.exit(1);
  });

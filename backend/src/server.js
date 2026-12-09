import 'dotenv/config';
import app from './app.js';

const PORT = process.env.PORT || 5000;

app.listen(PORT, process.env.COREBYTE_BIND_HOST || undefined, () => {
  console.log(`API CoreByte escuchando en http://localhost:${PORT}`);
});

import 'dotenv/config';
import { closePool, getPool } from './db.js';

try {
  const [[row]] = await getPool().execute('SELECT DATABASE() AS name');
  console.log('Conexión MySQL verificada con la base ' + row.name + '.');
} catch (error) {
  console.error('Error al conectar con la base de CoreByte: ' + error.message);
  process.exitCode = 1;
} finally {
  await closePool();
}

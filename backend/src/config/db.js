import { readFileSync } from 'node:fs';
import mysql from 'mysql2/promise';

let pool;

export function getPool() {
  if (pool) return pool;

  const { DB_HOST, DB_PORT = '3306', DB_NAME, DB_USER, DB_PASSWORD } = process.env;
  const port = Number(DB_PORT);

  if (!DB_HOST || !DB_NAME || !DB_USER || !DB_PASSWORD) {
    throw new Error('Configura DB_HOST, DB_NAME, DB_USER y DB_PASSWORD en backend/.env.');
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('DB_PORT debe ser un número de puerto válido.');
  }

  const keyFile = process.env.DB_SERVER_PUBLIC_KEY_FILE;
  const serverPublicKey = keyFile ? readFileSync(keyFile, 'utf8') : undefined;

  pool = mysql.createPool({
    serverPublicKey,
    host: DB_HOST,
    port,
    database: DB_NAME,
    user: DB_USER,
    password: DB_PASSWORD,
    charset: 'utf8mb4',
    timezone: 'Z',
    connectTimeout: 5000,
    connectionLimit: 5,
    queueLimit: 20,
  });

  return pool;
}

export async function closePool() {
  if (!pool) return;

  await pool.end();
  pool = undefined;
}

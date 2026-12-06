import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { getPool } from '../config/db.js';

const deriveKey = promisify(scrypt);
const scryptOptions = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const tokenPattern = /^[a-f0-9]{64}$/;

export class AuthError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function tokenHash(token) {
  return createHash('sha256').update(token).digest();
}

function emailAddress(value) {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

function validPassword(password) {
  const length = [...password].length;
  return length >= 8 && length <= 64;
}

function credentials(body) {
  const email = emailAddress(body?.email);
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!email || !validPassword(password)) {
    throw new AuthError(400, 'Introduce un correo válido y una contraseña de entre 8 y 64 caracteres.');
  }
  return { email, password };
}

async function passwordHash(password) {
  const salt = randomBytes(16);
  const hash = await deriveKey(password, salt, 64, scryptOptions);
  return salt.toString('hex') + ':' + hash.toString('hex');
}

async function createSession(connection, user, remember, previousToken) {
  const token = randomBytes(32).toString('hex');
  const maxAge = (remember ? 30 * 24 : 12) * 60 * 60 * 1000;
  const expiresAt = new Date(Date.now() + maxAge);
  await connection.execute(
    'INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)',
    [tokenHash(token), user.id, expiresAt]
  );
  await removeSession(previousToken, connection);
  return { user, token, maxAge: remember ? maxAge : undefined };
}

async function withTransaction(operation) {
  const pool = getPool();
  await pool.execute('DELETE FROM sessions WHERE expires_at <= UTC_TIMESTAMP() ORDER BY expires_at LIMIT 100');
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await operation(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function register(body, previousToken) {
  const { email, password } = credentials(body);
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if ([...name].length < 2 || [...name].length > 120) {
    throw new AuthError(400, 'Introduce un nombre de entre 2 y 120 caracteres.');
  }

  const hash = await passwordHash(password);
  return withTransaction(async (connection) => {
    let result;
    try {
      [result] = await connection.execute(
        'INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)',
        [name, email, hash]
      );
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') {
        throw new AuthError(409, 'Ya existe una cuenta con ese correo.');
      }
      throw error;
    }
    return createSession(connection, { id: result.insertId, name, email }, false, previousToken);
  });
}

export async function login(body, previousToken) {
  const { email, password } = credentials(body);
  const [[account]] = await getPool().execute(
    'SELECT id, name, email, password_hash FROM users WHERE email = ?',
    [email]
  );
  const [salt, storedHash] = account?.password_hash.split(':') ??
    ['0'.repeat(32), '0'.repeat(128)];
  const actualHash = await deriveKey(password, Buffer.from(salt, 'hex'), 64, scryptOptions);
  if (!timingSafeEqual(actualHash, Buffer.from(storedHash, 'hex')) || !account) {
    throw new AuthError(401, 'El correo o la contraseña no son correctos.');
  }
  const { id, name, email: accountEmail } = account;
  return withTransaction(async (connection) => {
    const [[current]] = await connection.execute('SELECT password_hash FROM users WHERE id = ? FOR UPDATE', [id]);
    if (current?.password_hash !== account.password_hash) {
      throw new AuthError(401, 'El correo o la contraseña no son correctos.');
    }
    return createSession(connection, { id, name, email: accountEmail }, body.remember === true, previousToken);
  });
}

export async function getSessionUser(token) {
  if (!tokenPattern.test(token)) return null;
  const [[user]] = await getPool().execute(
    'SELECT u.id, u.name, u.email FROM sessions s JOIN users u ON u.id = s.user_id ' +
    'WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP()',
    [tokenHash(token)]
  );
  return user ?? null;
}

export async function removeSession(token, connection) {
  if (!tokenPattern.test(token)) return;
  await (connection ?? getPool()).execute('DELETE FROM sessions WHERE token_hash = ?', [tokenHash(token)]);
}

export async function issuePasswordReset(body) {
  const email = emailAddress(body?.email);
  if (!email) return null;

  return withTransaction(async (connection) => {
    const [[user]] = await connection.execute('SELECT id FROM users WHERE email = ? FOR UPDATE', [email]);
    if (!user) return null;

    const [[recent]] = await connection.execute(
      'SELECT user_id FROM password_resets WHERE user_id = ? AND requested_at > UTC_TIMESTAMP() - INTERVAL 1 MINUTE',
      [user.id]
    );
    if (recent) return null;

    const token = randomBytes(32).toString('hex');
    await connection.execute('DELETE FROM password_resets WHERE user_id = ?', [user.id]);
    await connection.execute(
      'INSERT INTO password_resets (user_id, token_hash, requested_at, expires_at) ' +
      'VALUES (?, ?, UTC_TIMESTAMP(), UTC_TIMESTAMP() + INTERVAL 30 MINUTE)',
      [user.id, tokenHash(token)]
    );
    return { userId: user.id, email, token };
  });
}

export async function discardPasswordReset(userId, token) {
  await getPool().execute('DELETE FROM password_resets WHERE user_id = ? AND token_hash = ?', [userId, tokenHash(token)]);
}

export async function resetPassword(body) {
  const token = typeof body?.token === 'string' ? body.token : '';
  const invalidLink = () => new AuthError(400, 'El enlace ha caducado, ya se usó o no es válido. Solicita uno nuevo.');
  if (!tokenPattern.test(token)) throw invalidLink();
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!validPassword(password)) {
    throw new AuthError(400, 'Introduce una contraseña de entre 8 y 64 caracteres.');
  }

  const digest = tokenHash(token);
  const [[request]] = await getPool().execute(
    'SELECT user_id FROM password_resets WHERE token_hash = ? AND expires_at > UTC_TIMESTAMP()', [digest]
  );
  if (!request) throw invalidLink();

  const hash = await passwordHash(password);
  await withTransaction(async (connection) => {
    const [[user]] = await connection.execute('SELECT id FROM users WHERE id = ? FOR UPDATE', [request.user_id]);
    if (!user) throw invalidLink();

    const [consumed] = await connection.execute(
      'DELETE FROM password_resets WHERE user_id = ? AND token_hash = ? AND expires_at > UTC_TIMESTAMP()',
      [user.id, digest]
    );
    if (consumed.affectedRows !== 1) throw invalidLink();

    await connection.execute('UPDATE users SET password_hash = ? WHERE id = ?', [hash, user.id]);
    await connection.execute('DELETE FROM sessions WHERE user_id = ?', [user.id]);
  });
}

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

async function verificarContrasena(contrasena, hash) {
  const [sal, hashGuardado] = hash?.split(':') ?? ['0'.repeat(32), '0'.repeat(128)];
  const hashCalculado = await deriveKey(contrasena, Buffer.from(sal, 'hex'), 64, scryptOptions);
  return timingSafeEqual(hashCalculado, Buffer.from(hashGuardado, 'hex'));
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
    'SELECT id, password_hash FROM users WHERE email = ? AND is_active = TRUE',
    [email]
  );
  if (!await verificarContrasena(password, account?.password_hash) || !account) {
    throw new AuthError(401, 'El correo o la contraseña no son correctos.');
  }
  const { id } = account;
  return withTransaction(async (connection) => {
    const [[actual]] = await connection.execute(
      'SELECT id, name, email, nick, CAST(fecha_nacimiento AS CHAR) AS fechaNacimiento, password_hash ' +
      'FROM users WHERE id = ? AND is_active = TRUE FOR UPDATE', [id]
    );
    if (actual?.password_hash !== account.password_hash) {
      throw new AuthError(401, 'El correo o la contraseña no son correctos.');
    }
    const { password_hash, ...usuario } = actual;
    return createSession(connection, usuario, body.remember === true, previousToken);
  });
}

export async function getSessionUser(token) {
  if (!tokenPattern.test(token)) return null;
  const [[user]] = await getPool().execute(
    'SELECT u.id, u.name, u.email, u.nick, CAST(u.fecha_nacimiento AS CHAR) AS fechaNacimiento ' +
    'FROM sessions s JOIN users u ON u.id = s.user_id ' +
    'WHERE s.token_hash = ? AND s.expires_at > UTC_TIMESTAMP() AND u.is_active = TRUE',
    [tokenHash(token)]
  );
  return user ?? null;
}

function validarFechaNacimiento(fecha) {
  if (fecha === '') return null;
  if (typeof fecha === 'string' && /^[1-9]\d{3}-\d{2}-\d{2}$/.test(fecha)) {
    const dia = new Date(fecha + 'T00:00:00Z');
    if (!Number.isNaN(dia.getTime()) && dia.toISOString().slice(0, 10) === fecha && dia <= new Date()) {
      return fecha;
    }
  }
  throw new AuthError(400, 'Ingresa una fecha de nacimiento válida que no sea futura.');
}

export async function actualizarCuenta(usuario, datos, token) {
  const nombre = typeof datos?.name === 'string' ? datos.name.trim() : '';
  if ([...nombre].length < 2 || [...nombre].length > 120) {
    throw new AuthError(400, 'Ingresa un nombre de entre 2 y 120 caracteres.');
  }

  const entradaNick = datos.nick ?? '';
  if (typeof entradaNick !== 'string' || [...entradaNick.trim()].length > 40) {
    throw new AuthError(400, 'El nick admite un máximo de 40 caracteres.');
  }
  const nickIngresado = entradaNick.trim() || null;
  const fechaIngresada = validarFechaNacimiento(datos.fechaNacimiento ?? '');
  const { contrasenaActual = '', contrasenaNueva = '', confirmarContrasena = '' } = datos;
  const cambiarContrasena = [contrasenaActual, contrasenaNueva, confirmarContrasena].some(valor => valor !== '');
  if (cambiarContrasena) {
    if (typeof contrasenaActual !== 'string' || !validPassword(contrasenaActual)) {
      throw new AuthError(400, 'Ingresa tu contraseña actual.');
    }
    if (typeof contrasenaNueva !== 'string' || !validPassword(contrasenaNueva)) {
      throw new AuthError(400, 'Ingresa una contraseña nueva de entre 8 y 64 caracteres.');
    }
    if (contrasenaNueva !== confirmarContrasena) {
      throw new AuthError(400, 'Las contraseñas nuevas no coinciden.');
    }
  }

  return withTransaction(async conexion => {
    const [[cuenta]] = await conexion.execute(
      'SELECT email, nick, CAST(fecha_nacimiento AS CHAR) AS fechaNacimiento, password_hash ' +
      'FROM users WHERE id = ? AND is_active = TRUE FOR UPDATE', [usuario.id]
    );
    const huellaSesion = tokenHash(token);
    const [[sesion]] = await conexion.execute(
      'SELECT user_id FROM sessions WHERE token_hash = ? AND user_id = ? AND expires_at > UTC_TIMESTAMP() FOR UPDATE',
      [huellaSesion, usuario.id]
    );
    if (!cuenta || !sesion) throw new AuthError(401, 'Inicia sesión para acceder a tu perfil.');

    const nick = datos.nick === undefined ? cuenta.nick : nickIngresado;
    const fechaNacimiento = datos.fechaNacimiento === undefined ? cuenta.fechaNacimiento : fechaIngresada;
    let hash = cuenta.password_hash;
    if (cambiarContrasena) {
      if (!await verificarContrasena(contrasenaActual, hash)) {
        throw new AuthError(400, 'La contraseña actual no es correcta.');
      }
      hash = await passwordHash(contrasenaNueva);
      await conexion.execute('DELETE FROM password_resets WHERE user_id = ?', [usuario.id]);
      await conexion.execute('DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?', [usuario.id, huellaSesion]);
    }
    await conexion.execute(
      'UPDATE users SET name = ?, nick = ?, fecha_nacimiento = ?, password_hash = ? WHERE id = ?',
      [nombre, nick, fechaNacimiento, hash, usuario.id]
    );
    return { id: usuario.id, name: nombre, email: cuenta.email, nick, fechaNacimiento };
  });
}

export async function removeSession(token, connection) {
  if (!tokenPattern.test(token)) return;
  await (connection ?? getPool()).execute('DELETE FROM sessions WHERE token_hash = ?', [tokenHash(token)]);
}

export async function eliminarCuenta(usuarioId, datos, token) {
  const clave = typeof datos?.contrasenaActual === 'string' ? datos.contrasenaActual : '';
  if (!validPassword(clave)) throw new AuthError(400, 'Ingresa tu contraseña actual.');
  if (!tokenPattern.test(token)) throw new AuthError(401, 'Inicia sesión para acceder a tu perfil.');

  await withTransaction(async conexion => {
    const [[cuenta]] = await conexion.execute(
      'SELECT password_hash FROM users WHERE id = ? AND is_active = TRUE FOR UPDATE', [usuarioId],
    );
    const [[sesion]] = await conexion.execute(
      'SELECT user_id FROM sessions WHERE token_hash = ? AND user_id = ? AND expires_at > UTC_TIMESTAMP() FOR UPDATE',
      [tokenHash(token), usuarioId],
    );
    if (!cuenta || !sesion) throw new AuthError(401, 'Inicia sesión para acceder a tu perfil.');
    if (!await verificarContrasena(clave, cuenta.password_hash)) {
      throw new AuthError(400, 'La contraseña actual no es correcta.');
    }

    await conexion.execute('UPDATE corebyte_pedidos SET usuario_id = NULL WHERE usuario_id = ?', [usuarioId]);
    await conexion.execute('DELETE FROM users WHERE id = ?', [usuarioId]);
  });
}

export async function issuePasswordReset(body) {
  const email = emailAddress(body?.email);
  if (!email) return null;

  return withTransaction(async (connection) => {
    const [[user]] = await connection.execute('SELECT id FROM users WHERE email = ? AND is_active = TRUE FOR UPDATE', [email]);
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
    const [[user]] = await connection.execute('SELECT id FROM users WHERE id = ? AND is_active = TRUE FOR UPDATE', [request.user_id]);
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

import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import {
  AuthError,
  actualizarCuenta,
  eliminarCuenta,
  discardPasswordReset,
  getSessionUser,
  issuePasswordReset,
  login,
  register,
  removeSession,
  resetPassword,
} from '../services/authService.js';
import { passwordResetLink, sendPasswordReset, sendWelcome } from '../services/accountMailService.js';
import { DolibarrError, getProduct, isProductId } from '../services/dolibarrService.js';
import { getOwnReview, saveReview } from '../services/reviewService.js';
import { eliminarDireccion, guardarDireccion, listarDirecciones } from '../services/direccionesService.js';
import { confirmarPedido, consultarPedido, listarPedidos, solicitarDevolucion } from '../services/pedidosService.js';

async function profileUser(req) {
  const user = await getSessionUser(readToken(req));
  if (!user) throw new AuthError(401, 'Inicia sesión para acceder a tu perfil.');
  return user;
}

async function reviewAuthor(req) {
  if (!isProductId(req.params.id)) throw new AuthError(400, 'Producto inválido.');
  const user = await getSessionUser(readToken(req));
  if (!user) throw new AuthError(401, 'Inicia sesión para valorar el producto.');
  return user;
}

async function emailPasswordReset(body) {
  const request = await issuePasswordReset(body);
  if (!request) return;
  try {
    await sendPasswordReset(request.email, passwordResetLink(request.token));
  } catch (error) {
    await discardPasswordReset(request.userId, request.token);
    throw error;
  }
}

function reportMailError(error) {
  console.error('CoreByte: no se pudo enviar un correo de cuenta.', error.message);
}

const cookieName = 'corebyte_session';

function readToken(req) {
  return req.headers.cookie?.match(/(?:^|;\s*)corebyte_session=([a-f0-9]{64})(?:;|$)/)?.[1] ?? '';
}

function cookieOptions(req) {
  return { httpOnly: true, sameSite: 'lax', secure: req.secure || process.env.NODE_ENV === 'production', path: '/api/auth' };
}

function handle(handler) {
  return async (req, res, next) => {
    try {
      await handler(req, res);
    } catch (error) {
      if (error instanceof AuthError || error instanceof DolibarrError) {
        return res.status(error.status).json({ message: error.message });
      }
      return next(error);
    }
  };
}

export default function createAuthRoutes(allowedOrigins) {
  const router = Router();
  const limitAttempts = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message: 'Demasiados intentos. Inténtalo de nuevo en unos minutos.' },
  });

  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (req.method !== 'POST') return next();
    const origin = req.get('Origin');
    if ((origin && origin !== req.protocol + '://' + req.get('host') && !allowedOrigins.includes(origin)) ||
        req.get('Sec-Fetch-Site') === 'cross-site') {
      return res.status(403).json({ message: 'Origen de la solicitud no permitido.' });
    }
    if (!req.is('application/json')) {
      return res.status(415).json({ message: 'La solicitud debe enviar JSON.' });
    }
    return next();
  });

  function startSession(operation, status) {
    return handle(async (req, res) => {
      const { token, maxAge, user } = await operation(req.body, readToken(req));
      res.cookie(cookieName, token, { ...cookieOptions(req), maxAge });
      res.status(status).json({ user });
    if (status === 201) void sendWelcome(user).catch(reportMailError);
    });
  }

  router.post('/register', limitAttempts, startSession(register, 201));
  router.post('/login', limitAttempts, startSession(login, 200));
  router.post('/forgot-password', limitAttempts, (req, res) => {
    res.status(202).json({ message: 'Si existe una cuenta con ese correo, te enviaremos un enlace para cambiar la contraseña.' });
    void emailPasswordReset(req.body).catch(reportMailError);
  });
  router.post('/reset-password', limitAttempts, handle(async (req, res) => {
    await resetPassword(req.body);
    res.clearCookie(cookieName, cookieOptions(req)).status(204).end();
  }));
  router.get('/me', handle(async (req, res) => {
    res.json({ user: await getSessionUser(readToken(req)) });
  }));
  router.get('/profile', handle(async (req, res) => {
    const user = await profileUser(req);
    const [envio, facturacion] = await Promise.all([
      listarDirecciones(user.id, 'envio'), listarDirecciones(user.id, 'facturacion'),
    ]);
    res.json({ user, direcciones: { envio, facturacion } });
  }));
  router.post('/profile/account', limitAttempts, handle(async (req, res) => {
    res.json({ user: await actualizarCuenta(await profileUser(req), req.body, readToken(req)) });
  }));
  router.post('/profile/account/eliminar', limitAttempts, handle(async (req, res) => {
    const { id } = await profileUser(req);
    await eliminarCuenta(id, req.body, readToken(req));
    res.clearCookie(cookieName, cookieOptions(req)).status(204).end();
  }));
  for (const tipo of ['envio', 'facturacion']) {
    const ruta = `/profile/direcciones/${tipo}`;
    router.post([ruta, `${ruta}/:direccionId`], handle(async (req, res) => {
      const { id } = await profileUser(req);
      res.json({ direcciones: await guardarDireccion(id, tipo, req.body, req.params.direccionId) });
    }));
    router.post(`${ruta}/:direccionId/quitar`, handle(async (req, res) => {
      const { id } = await profileUser(req);
      res.json({ direcciones: await eliminarDireccion(id, tipo, req.params.direccionId) });
    }));
  }
  router.get('/pedidos', handle(async (req, res) => {
    const { id } = await profileUser(req);
    res.json({ pedidos: await listarPedidos(id) });
  }));
  router.get('/pedidos/:id', handle(async (req, res) => {
    const { id } = await profileUser(req);
    res.json({ pedido: await consultarPedido(id, req.params.id) });
  }));
  router.post('/pedidos', handle(async (req, res) => {
    const { id } = await profileUser(req);
    res.json({ pedido: await confirmarPedido(id, req.body) });
  }));
  router.post('/pedidos/:id/devolucion', handle(async (req, res) => {
    const { id } = await profileUser(req);
    res.json({ pedido: await solicitarDevolucion(id, req.params.id) });
  }));
  router.get('/reviews/:id', handle(async (req, res) => {
    const user = await reviewAuthor(req);
    res.json({ review: await getOwnReview(req.params.id, user.id) });
  }));
  router.post('/reviews/:id', handle(async (req, res) => {
    const user = await reviewAuthor(req);
    const { rating, title, comment = '' } = req.body ?? {};
    if (title !== undefined && (typeof title !== 'string' || title.trim().length > 120)) {
      throw new AuthError(400, 'El título de la reseña admite un máximo de 120 caracteres.');
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 ||
        typeof comment !== 'string' || comment.trim().length > 1000) {
      throw new AuthError(400, 'Selecciona de 1 a 5 estrellas y escribe como máximo 1000 caracteres.');
    }
    if (!await getProduct(req.params.id)) throw new AuthError(404, 'Producto no encontrado.');
    await saveReview(req.params.id, user.id, rating, title?.trim() ?? null, comment.trim());
    res.status(204).end();
  }));
  router.post('/logout', handle(async (req, res) => {
    await removeSession(readToken(req));
    res.clearCookie(cookieName, cookieOptions(req)).status(204).end();
  }));
  return router;
}

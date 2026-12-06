import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const bridgePath = fileURLToPath(new URL('../../scripts/send-account-mail.php', import.meta.url));

function escapeHtml(value) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function getPublicUrl() {
  const site = new URL(process.env.COREBYTE_PUBLIC_URL || 'http://localhost:5173');
  return site.href.replace(/\/+$/, '');
}

function renderEmailTemplate({ title, preheader, content }) {
  const publicUrl = getPublicUrl();
  const currentYear = new Date().getFullYear();

  return `<!DOCTYPE html>
<html lang="es" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>${escapeHtml(title)}</title>
  <style type="text/css">
    body, table, td, a { -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }
    table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
    img { -ms-interpolation-mode: bicubic; border: 0; outline: none; text-decoration: none; }
    body { margin: 0 !important; padding: 0 !important; width: 100% !important; min-width: 100%; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
    .btn-primary:hover { background-color: #004675 !important; }
    @media only screen and (max-width: 620px) {
      .email-card { width: 100% !important; border-radius: 0 !important; }
      .email-content { padding: 24px 20px !important; }
      .email-header { padding: 24px 20px !important; }
      .email-footer { padding: 20px 20px !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; -webkit-font-smoothing: antialiased;">
  <!-- Preheader invisible para clientes de correo -->
  <div style="display: none; font-size: 1px; color: #f1f5f9; line-height: 1px; max-height: 0px; max-width: 0px; opacity: 0; overflow: hidden;">
    ${escapeHtml(preheader)}
  </div>

  <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f1f5f9; padding: 36px 12px;">
    <tr>
      <td align="center">
        <!-- Tarjeta principal centrada con ancho máximo 600px -->
        <table role="presentation" class="email-card" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 600px; background-color: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 6px -1px rgba(0, 32, 74, 0.06), 0 2px 4px -2px rgba(0, 32, 74, 0.04);">
          
          <!-- Cabecera institucional CoreByte -->
          <tr>
            <td class="email-header" style="background-color: #00204a; padding: 30px 36px; text-align: center; border-bottom: 3px solid #005792;">
              <table role="presentation" border="0" cellpadding="0" cellspacing="0" style="margin: 0 auto;">
                <tr>
                  <td style="vertical-align: middle; padding-right: 14px;">
                    <!-- Icono CPU representativo de CoreByte -->
                    <div style="background-color: #005792; width: 44px; height: 44px; border-radius: 8px; text-align: center; line-height: 44px; border: 1px solid #0077b6;">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#00bbf0" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: middle; display: inline-block;">
                        <rect x="4" y="4" width="16" height="16" rx="2"></rect>
                        <rect x="9" y="9" width="6" height="6"></rect>
                        <line x1="9" y1="1" x2="9" y2="4"></line>
                        <line x1="15" y1="1" x2="15" y2="4"></line>
                        <line x1="9" y1="20" x2="9" y2="23"></line>
                        <line x1="15" y1="20" x2="15" y2="23"></line>
                        <line x1="20" y1="9" x2="23" y2="9"></line>
                        <line x1="20" y1="14" x2="23" y2="14"></line>
                        <line x1="1" y1="9" x2="4" y2="9"></line>
                        <line x1="1" y1="14" x2="4" y2="14"></line>
                      </svg>
                    </div>
                  </td>
                  <td style="vertical-align: middle; text-align: left;">
                    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 26px; font-weight: 800; color: #ffffff; letter-spacing: -0.5px; line-height: 1.1;">
                      Core<span style="color: #00bbf0;">Byte</span>
                    </div>
                    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 11px; font-weight: 600; color: #94a3b8; text-transform: uppercase; letter-spacing: 1.5px; margin-top: 3px;">
                      Informática y componentes
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Cuerpo del mensaje -->
          <tr>
            <td class="email-content" style="padding: 38px 36px 32px; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; font-size: 15px; line-height: 1.65; color: #334155;">
              ${content}
            </td>
          </tr>

          <!-- Pie de página -->
          <tr>
            <td class="email-footer" style="background-color: #f8fafc; padding: 26px 36px; border-top: 1px solid #e2e8f0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; text-align: center;">
              <p style="margin: 0 0 10px; font-size: 13px; font-weight: 600; color: #00204a;">
                CoreByte • Tu tienda de informática y hardware de confianza
              </p>
              <p style="margin: 0 0 14px; font-size: 12px; color: #64748b;">
                <a href="${publicUrl}/catalogo" style="color: #005792; text-decoration: underline; margin: 0 8px;">Catálogo</a> •
                <a href="${publicUrl}/acceso" style="color: #005792; text-decoration: underline; margin: 0 8px;">Área de Clientes</a> •
                <a href="${publicUrl}" style="color: #005792; text-decoration: underline; margin: 0 8px;">Visitar la tienda</a>
              </p>
              <p style="margin: 0; font-size: 11px; color: #94a3b8; line-height: 1.5;">
                Este es un correo generado automáticamente. Por favor, no respondas directamente a esta dirección.<br>
                © ${currentYear} CoreByte. Todos los derechos reservados.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function sendAccountMail(to, subject, body, isHtml = true) {
  if (!process.env.DOLIBARR_ROOT) {
    return Promise.reject(new Error('DOLIBARR_ROOT is not configured'));
  }
  return new Promise((resolve, reject) => {
    const child = spawn(process.env.PHP_EXECUTABLE || 'php', [bridgePath], {
      stdio: ['pipe', 'ignore', 'pipe'],
      windowsHide: true,
      timeout: 20000,
    });
    let stderr = '';
    child.stderr?.on('data', (chunk) => {
      stderr += chunk;
    });
    child.once('error', (err) => reject(new Error('Could not start the mail transport: ' + err.message)));
    child.once('close', (code) => {
      if (code === 0) resolve();
      else {
        const detail = stderr ? ': ' + stderr.trim() : '';
        reject(new Error('Dolibarr mail transport failed (' + code + ')' + detail));
      }
    });
    child.stdin.once('error', () => reject(new Error('Could not pass the message to the mail transport')));
    child.stdin.end(JSON.stringify({ to, subject, body, isHtml }));
  });
}

export function sendWelcome(user) {
  const publicUrl = getPublicUrl();
  const subject = '¡Te damos la bienvenida a CoreByte!';
  const preheader = `Hola ${user.name}, tu cuenta en CoreByte ya está lista. Descubre nuestro catálogo con stock en tiempo real.`;

  const content = `
    <h1 style="color: #00204a; font-size: 23px; font-weight: 700; margin: 0 0 16px; line-height: 1.3;">
      ¡Hola, ${escapeHtml(user.name)}!
    </h1>
    <p style="margin: 0 0 16px; font-size: 15px; color: #334155; line-height: 1.65;">
      Te damos una cálida bienvenida a <strong>CoreByte</strong>. Tu cuenta ha sido creada correctamente y ya puedes acceder a todas las funcionalidades de nuestra tienda online.
    </p>

    <!-- Caja con datos de la cuenta -->
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; margin: 24px 0;">
      <tr>
        <td style="padding: 18px 22px;">
          <div style="font-size: 12px; font-weight: 700; color: #005792; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 8px;">
            Datos de tu cuenta
          </div>
          <div style="font-size: 14px; color: #1e293b; margin-bottom: 4px;">
            <strong>Nombre:</strong> ${escapeHtml(user.name)}
          </div>
          <div style="font-size: 14px; color: #1e293b;">
            <strong>Correo electrónico:</strong> ${escapeHtml(user.email)}
          </div>
        </td>
      </tr>
    </table>

    <!-- Botón de llamada a la acción -->
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 32px 0 24px;">
      <tr>
        <td align="center">
          <a href="${publicUrl}/catalogo" class="btn-primary" style="background-color: #005792; color: #ffffff; padding: 14px 34px; font-size: 15px; font-weight: 600; text-decoration: none; border-radius: 6px; display: inline-block; box-shadow: 0 3px 6px rgba(0, 87, 146, 0.25); letter-spacing: 0.2px;">
            Explorar catálogo de productos
          </a>
        </td>
      </tr>
      <tr>
        <td align="center" style="padding-top: 12px;">
          <a href="${publicUrl}/acceso" style="font-size: 13px; color: #005792; text-decoration: underline;">
            O entra directamente a tu panel de cliente
          </a>
        </td>
      </tr>
    </table>

    <!-- Ventajas destacadas -->
    <div style="margin-top: 32px; padding-top: 24px; border-top: 1px solid #e2e8f0;">
      <div style="font-size: 13px; font-weight: 700; color: #00204a; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 14px;">
        ¿Qué puedes hacer en CoreByte?
      </div>
      <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%">
        <tr>
          <td style="padding: 6px 0; font-size: 14px; color: #475569;">
            <span style="color: #00bbf0; font-weight: bold; margin-right: 6px;">✔</span>
            <strong>Catálogo con stock real:</strong> Consulta componentes, ordenadores y periféricos actualizados al instante.
          </td>
        </tr>
        <tr>
          <td style="padding: 6px 0; font-size: 14px; color: #475569;">
            <span style="color: #00bbf0; font-weight: bold; margin-right: 6px;">✔</span>
            <strong>Gestión rápida:</strong> Guarda tus artículos favoritos y realiza compras con máxima comodidad.
          </td>
        </tr>
        <tr>
          <td style="padding: 6px 0; font-size: 14px; color: #475569;">
            <span style="color: #00bbf0; font-weight: bold; margin-right: 6px;">✔</span>
            <strong>Seguridad en tu cuenta:</strong> Control de sesiones y acceso cifrado en todo momento.
          </td>
        </tr>
      </table>
    </div>

    <p style="margin: 28px 0 0; font-size: 14px; color: #64748b;">
      Si tienes alguna duda o necesitas asistencia con tu compra, nuestro equipo está a tu disposición.<br>
      ¡Gracias por confiar en nosotros!
    </p>
  `;

  const html = renderEmailTemplate({ title: subject, preheader, content });
  return sendAccountMail(user.email, subject, html, true);
}

export function passwordResetLink(token) {
  const site = new URL(process.env.COREBYTE_PUBLIC_URL || 'http://localhost:5173');
  if (!['http:', 'https:'].includes(site.protocol)) {
    throw new Error('COREBYTE_PUBLIC_URL must use HTTP or HTTPS');
  }
  const link = new URL('acceso', site.href.replace(/\/?$/, '/'));
  link.hash = new URLSearchParams({ token }).toString();
  return link.href;
}

export function sendPasswordReset(email, link) {
  const subject = 'Restablece tu contraseña de CoreByte';
  const preheader = 'Hemos recibido una solicitud para cambiar tu contraseña en CoreByte. Enlace válido durante 30 minutos.';

  const content = `
    <h1 style="color: #00204a; font-size: 23px; font-weight: 700; margin: 0 0 16px; line-height: 1.3;">
      Restablecer contraseña
    </h1>
    <p style="margin: 0 0 16px; font-size: 15px; color: #334155; line-height: 1.65;">
      Hemos recibido una solicitud para restablecer la contraseña asociada a tu cuenta de <strong>CoreByte</strong>.
    </p>
    <p style="margin: 0 0 20px; font-size: 15px; color: #334155; line-height: 1.65;">
      Haz clic en el siguiente botón para elegir una nueva contraseña segura:
    </p>

    <!-- Botón de acción principal -->
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 28px 0;">
      <tr>
        <td align="center">
          <a href="${link}" class="btn-primary" style="background-color: #005792; color: #ffffff; padding: 14px 34px; font-size: 15px; font-weight: 600; text-decoration: none; border-radius: 6px; display: inline-block; box-shadow: 0 3px 6px rgba(0, 87, 146, 0.25); letter-spacing: 0.2px;">
            Restablecer mi contraseña
          </a>
        </td>
      </tr>
    </table>

    <!-- Aviso de seguridad y expiración -->
    <table role="presentation" border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #eff6ff; border-left: 4px solid #005792; border-radius: 0 8px 8px 0; margin: 24px 0;">
      <tr>
        <td style="padding: 16px 20px; font-size: 14px; color: #1e40af; line-height: 1.55;">
          <strong>⏱ Validez:</strong> Este enlace caduca en <strong>30 minutos</strong> y funciona <strong>una sola vez</strong>.<br>
          <strong>🔒 Seguridad:</strong> Al cambiar la contraseña, cerraremos automáticamente cualquier sesión abierta anterior por precaución.
        </td>
      </tr>
    </table>

    <!-- Enlace directo alternativo -->
    <div style="margin-top: 26px; padding-top: 20px; border-top: 1px solid #e2e8f0; font-size: 13px; color: #64748b; line-height: 1.5;">
      <p style="margin: 0 0 6px;">Si el botón no funciona, copia y pega el siguiente enlace directo en tu navegador:</p>
      <p style="margin: 0; word-break: break-all;">
        <a href="${link}" style="color: #005792; text-decoration: underline;">${link}</a>
      </p>
    </div>

    <!-- Nota de seguridad si no fue solicitado -->
    <p style="margin: 26px 0 0; font-size: 13px; color: #94a3b8; line-height: 1.5;">
      Si tú no solicitaste este cambio, puedes ignorar este correo tranquilamente. Tu contraseña actual permanecerá intacta y tu cuenta está segura.
    </p>
  `;

  const html = renderEmailTemplate({ title: subject, preheader, content });
  return sendAccountMail(email, subject, html, true);
}

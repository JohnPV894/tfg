import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ArrowUpRight, ChevronRight, FileText, ShieldCheck } from 'lucide-react';
import { obtenerDatosLegales } from '../services/productService';
import './LegalPage.css';

const registro = import.meta.env.VITE_LEGAL_REGISTRATION?.trim();
const datosDeEjemplo = {
  titular: 'CoreByte Vigo, S.L. · denominación ficticia',
  domicilio: 'Rúa de Exemplo, 12 · dirección ficticia · 36201 Vigo, Pontevedra, España',
  nif: 'B-00000000 · identificador ficticio',
  correo: 'privacidad@corebyte.example',
};

export const legalTitles = {
  'aviso-legal': 'Aviso legal',
  'politica-de-privacidad': 'Política de privacidad',
  'politica-de-cookies': 'Política de cookies',
};

function ContactEmail({ correo }) {
  return correo ? <a href={'mailto:' + correo}>{correo}</a> : 'Pendiente de configurar';
}

function LegalNotice({ datos, esDatoDeEjemplo }) {
  return (
    <>
      {esDatoDeEjemplo && <div className="legal-demo-alert" role="note"><strong>Datos ficticios de demostración.</strong> Esta identidad se ha creado para la maqueta y debe sustituirse antes de publicar la web.</div>}
      <p>Este sitio presenta una tienda académica de informática y componentes conectada a Dolibarr. Los productos, precios, carrito, cuenta y pedidos se muestran con fines de demostración. No se tramitan ventas, pagos, envíos ni devoluciones reales.</p>
      <h2>1. Titular del sitio</h2>
      <dl className="legal-facts">
        <dt>Titular</dt><dd>{datos.titular}</dd>
        <dt>Domicilio</dt><dd>{datos.domicilio}</dd>
        <dt>NIF</dt><dd>{datos.nif}</dd>
        <dt>Contacto</dt><dd><ContactEmail correo={datos.correo} /></dd>
        <dt>Registro mercantil</dt><dd>{registro || 'Pendiente de confirmación · dato ficticio'}</dd>
        <dt>Ubicación</dt><dd>Vigo, Pontevedra, Galicia, España</dd>
      </dl>
      <h2>2. Condiciones de uso</h2>
      <p>El acceso al sitio es gratuito y está destinado a probar sus funciones. La persona usuaria se compromete a utilizarlo de forma lícita, no alterar su funcionamiento y respetar los derechos de terceros.</p>
      <p>La información de catálogo procede de la instalación de Dolibarr enlazada. Puede estar incompleta, cambiar o no estar disponible. Ningún precio o disponibilidad de esta demo debe entenderse como una oferta contractual.</p>
      <h2>3. Cuentas, reseñas y contenidos</h2>
      <p>Las cuentas, direcciones, reseñas y pedidos que se generan en esta versión son elementos de prueba. Las reseñas de ejemplo pueden aparecer públicamente en el catálogo, junto con el apodo o nombre mostrado por la cuenta.</p>
      <h2>4. Propiedad intelectual</h2>
      <p>Los textos, diseño y código propio pertenecen a sus titulares. Las marcas, nombres de productos y recursos de terceros conservan los derechos de sus respectivos propietarios. Dolibarr es software libre distribuido bajo su propia licencia.</p>
      <h2>5. Responsabilidad y disponibilidad</h2>
      <p>El servicio se ofrece como una demostración académica, sin garantía de disponibilidad continua ni de exactitud comercial. La persona usuaria debe evitar introducir información sensible o utilizar los datos de ejemplo para realizar operaciones reales.</p>
      <h2>6. Legislación aplicable</h2>
      <p>Este aviso se ha redactado como borrador para una demo situada en Vigo. Antes de usarlo con una actividad comercial, deben confirmarse la identidad del titular, los datos registrales y las condiciones aplicables.</p>
      <p className="legal-source">Referencia: <a href="https://www.boe.es/buscar/act.php?id=BOE-A-2002-13758" target="_blank" rel="noreferrer">artículo 10 de la Ley 34/2002 (LSSI)</a>.</p>
    </>
  );
}

function PrivacyPolicy({ datos, esDatoDeEjemplo }) {
  return (
    <>
      {esDatoDeEjemplo && <div className="legal-demo-alert" role="note"><strong>Responsable ficticio para la demo.</strong> Confirma la identidad, el correo de privacidad, los proveedores y los plazos antes de publicar.</div>}
      <h2>1. Responsable</h2>
      <p><strong>{datos.titular}</strong>, con domicilio de ejemplo en {datos.domicilio}. Contacto de privacidad: <ContactEmail correo={datos.correo} />.</p>
      <h2>2. Qué datos se tratan y para qué</h2>
      <ul>
        <li><strong>Cuenta y acceso:</strong> nombre, correo electrónico, contraseña protegida mediante un hash, nick opcional, fecha de nacimiento opcional y datos técnicos de sesión. Se utilizan para crear y mantener la cuenta, gestionar el acceso y atender la recuperación de contraseña.</li>
        <li><strong>Direcciones de envío y facturación:</strong> los datos que la persona usuaria añade al perfil o a un pedido de prueba, incluidos nombre, domicilio y, cuando se introduzca, teléfono o identificación fiscal. Se usan para las pantallas de compra simulada y el perfil.</li>
        <li><strong>Carrito y pedidos de demostración:</strong> productos, unidades, precios mostrados, correo y direcciones elegidas. Sirven para representar el flujo de compra local; no generan un cobro ni una entrega real.</li>
        <li><strong>Reseñas:</strong> puntuación, comentario, fecha y nombre visible que se muestran en la ficha del producto. Evita incluir en el comentario datos propios o de terceras personas.</li>
        <li><strong>Tarjeta de prueba:</strong> si se elige una tarjeta ficticia, la preferencia se guarda en el almacenamiento local del navegador vinculada al usuario. No se recopilan números de tarjeta ni datos bancarios.</li>
      </ul>
      <h2>3. Base jurídica</h2>
      <p>En la demo, el tratamiento necesario para crear una cuenta y mostrar sus funciones se basa en la ejecución de la solicitud de la persona usuaria (art. 6.1.b del RGPD). Los datos exigidos por ley se tratarían por obligación legal cuando exista una operación real. La publicación de reseñas y el uso de funciones opcionales deben revisarse y configurarse para la actividad definitiva.</p>
      <h2>4. Qué datos son necesarios</h2>
      <p>Para el alta se requieren nombre, correo y contraseña. El apodo, fecha de nacimiento, direcciones y reseñas son opcionales; sin una dirección no puede completarse la pantalla de pedido simulada. No introduzcas datos bancarios, información de salud ni otra información sensible.</p>
      <h2>5. Destinatarios y proveedores</h2>
      <p>La aplicación consulta el catálogo y el stock de la instalación de Dolibarr configurada. Los datos de cuenta y pedido se guardan en la base de datos local o remota que haya definido la instalación. El envío de correos de bienvenida o recuperación depende del transporte SMTP configurado en Dolibarr.</p>
      <p>Los proveedores concretos de alojamiento, correo, copias de seguridad y soporte deben identificarse antes de publicar. No se ha configurado analítica ni publicidad en esta versión. No se prevén transferencias internacionales por diseño; debe comprobarse la ubicación real de los proveedores contratados.</p>
      <h2>6. Plazos de conservación</h2>
      <p>La sesión normal vence a las 12 horas; la opción de recordarla puede mantenerla hasta 30 días. Los enlaces de recuperación vencen a los 30 minutos. Las direcciones pueden eliminarse desde el perfil. Los datos de cuenta, reseñas y pedidos de prueba se conservan mientras exista la cuenta o hasta que se eliminen conforme al procedimiento que habilite el responsable. Los plazos de borrado, copias de seguridad y bloqueo legal quedan pendientes de confirmar para una operación real.</p>
      <h2>7. Derechos</h2>
      <p>Puedes solicitar acceso, rectificación, supresión, limitación del tratamiento, oposición y portabilidad cuando procedan. Para ejercerlos, escribe a <ContactEmail correo={datos.correo} /> e indica el derecho que deseas ejercer. También puedes presentar una reclamación ante la <a href="https://www.aepd.es/" target="_blank" rel="noreferrer">Agencia Española de Protección de Datos</a>.</p>
      <h2>8. Seguridad y cambios</h2>
      <p>Las contraseñas no se almacenan en texto plano y la cookie de sesión se configura como HttpOnly y SameSite=Lax. La seguridad y los plazos de conservación de una instalación pública dependen de su configuración, sus operadores y sus procedimientos de respaldo.</p>
      <p>Esta política debe revisarse cuando cambien las funciones, las finalidades o los proveedores. Consulta también el <Link to="/politica-de-cookies">uso de cookies y almacenamiento local</Link>.</p>
      <p className="legal-source">Referencias: <a href="https://eur-lex.europa.eu/eli/reg/2016/679/oj" target="_blank" rel="noreferrer">Reglamento (UE) 2016/679</a> y <a href="https://www.boe.es/buscar/act.php?id=BOE-A-2018-16673" target="_blank" rel="noreferrer">Ley Orgánica 3/2018</a>.</p>
    </>
  );
}

function CookiePolicy({ datos }) {
  return (
    <>
      <div className="legal-demo-alert" role="note"><strong>Configuración descrita para esta demo.</strong> Revisa el sitio publicado y sus servicios externos antes de confirmar este inventario.</div>
      <h2>1. Qué utiliza esta web</h2>
      <p>CoreByte usa una cookie técnica para mantener la sesión de la cuenta y almacenamiento local para conservar las preferencias de productos y la tarjeta de prueba. En esta versión no se cargan cookies de analítica ni de publicidad.</p>
      <div className="legal-table-wrap"><table className="legal-cookie-table">
        <thead><tr><th>Elemento</th><th>Tipo</th><th>Finalidad</th><th>Duración</th></tr></thead>
        <tbody>
          <tr><td><code>corebyte_session</code></td><td>Cookie propia, técnica</td><td>Autenticar la cuenta y mantener la sesión. Configurada como HttpOnly, SameSite=Lax y Secure en producción.</td><td>12 horas o hasta 30 días si se selecciona «Recordar sesión»</td></tr>
          <tr><td><code>corebyte:saved-products</code></td><td>Almacenamiento local</td><td>Guardar favoritos y cantidades del carrito en este navegador.</td><td>Hasta que se borren los datos del sitio o se eliminen los productos</td></tr>
          <tr><td><code>corebyte:tarjeta-de-prueba:&lt;id&gt;</code></td><td>Almacenamiento local</td><td>Recordar la opción de tarjeta ficticia seleccionada para la simulación.</td><td>Hasta que se cambie la opción o se borren los datos del sitio</td></tr>
        </tbody>
      </table></div>
      <h2>2. Cookies no necesarias</h2>
      <p>La demo no instala cookies analíticas, publicitarias ni de personalización. Si se incorporan herramientas de terceros, el titular tendrá que actualizar esta política y bloquear las tecnologías que requieran consentimiento hasta que la persona usuaria lo otorgue. Aceptar y rechazar deberán ofrecerse con la misma visibilidad y en la misma capa.</p>
      <h2>3. Cómo gestionar el almacenamiento</h2>
      <p>Puedes cerrar sesión para borrar la cookie de acceso, quitar los productos guardados desde la web o eliminar los datos del sitio desde los ajustes del navegador. Si bloqueas la cookie de sesión, no podrás utilizar el perfil. El navegador puede permitir borrar o bloquear el almacenamiento local.</p>
      <h2>4. Responsable y contacto</h2>
      <p>Responsable indicado para esta versión de ejemplo: {datos.titular}, Vigo, Pontevedra. Contacto: <ContactEmail correo={datos.correo} />. Consulta la <Link to="/politica-de-privacidad">política de privacidad</Link> para más información.</p>
      <p className="legal-source">Referencia: <a href="https://www.aepd.es/guias/guia-cookies.pdf" target="_blank" rel="noreferrer">Guía sobre el uso de las cookies de la AEPD</a>.</p>
    </>
  );
}

const contenido = {
  'aviso-legal': LegalNotice,
  'politica-de-privacidad': PrivacyPolicy,
  'politica-de-cookies': CookiePolicy,
};

export default function LegalPage({ page }) {
  const [datos, guardarDatos] = useState(datosDeEjemplo);
  const [esDatoDeEjemplo, setEsDatoDeEjemplo] = useState(true);
  const [error, guardarError] = useState(false);

  useEffect(() => {
    const solicitud = new AbortController();
    obtenerDatosLegales(solicitud.signal)
      .then((resultado) => {
        if (solicitud.signal.aborted) return;
        const normalizados = Object.fromEntries(Object.entries(datosDeEjemplo).map(([campo, ejemplo]) => [
          campo, typeof resultado?.[campo] === 'string' && resultado[campo].trim() ? resultado[campo].trim() : ejemplo,
        ]));
        guardarDatos(normalizados);
        setEsDatoDeEjemplo(Object.keys(datosDeEjemplo).some((campo) => !resultado?.[campo]?.trim()));
      })
      .catch(() => { if (!solicitud.signal.aborted) guardarError(true); });
    return () => solicitud.abort();
  }, []);

  const Content = contenido[page];
  const title = legalTitles[page];
  return (
    <div className="legal-page">
      <header className="legal-page__header">
        <div className="container">
          <nav className="legal-page__breadcrumbs" aria-label="Ruta de navegación">
            <Link to="/">Inicio</Link><ChevronRight size={14} aria-hidden="true" />
            <span aria-current="page">{title}</span>
          </nav>
          <div className="legal-page__hero">
            <span className="legal-page__icon"><FileText size={22} aria-hidden="true" /></span>
            <span className="eyebrow">CoreByte / Información</span>
            <h1>{title}</h1>
            <p>Información transparente sobre esta tienda de demostración y sus datos.</p>
            <span className="legal-page__updated">Actualizado: 11 de diciembre de 2026</span>
          </div>
        </div>
      </header>
      <div className="container legal-page__layout">
        <nav className="legal-page__navigation" aria-labelledby="legal-navigation-title">
          <h2 id="legal-navigation-title"><ShieldCheck size={17} /> Marco legal</h2>
          <ul>{Object.entries(legalTitles).map(([slug, label]) => (
            <li key={slug}><NavLink to={'/' + slug}>{label}<ChevronRight size={16} aria-hidden="true" /></NavLink></li>
          ))}</ul>
          <div className="legal-page__nav-note"><span>¿Tienes una consulta?</span><Link to="/contacto">Habla con CoreByte <ArrowUpRight size={14} /></Link></div>
        </nav>
        <article className="legal-page__document" aria-label={title}>
          {error && <p className="legal-load-note" role="status">No se pudo consultar la configuración legal de Dolibarr. Se muestran los datos ficticios de esta demo.</p>}
          <Content datos={datos} esDatoDeEjemplo={esDatoDeEjemplo || error} />
        </article>
      </div>
    </div>
  );
}

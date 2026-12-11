import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CircleHelp, Search, ShieldCheck, ShoppingBag, UserRound } from 'lucide-react';
import './HelpPage.css';

const temas = [
  {
    icono: ShoppingBag,
    titulo: 'Catálogo y productos',
    preguntas: [
      ['¿De dónde viene la información del catálogo?', 'El catálogo se consulta en Dolibarr. La disponibilidad de cada ficha depende de que el servicio local esté conectado.'],
      ['¿Cómo busco un componente?', 'Usa el buscador de la parte superior para consultar por nombre, marca o referencia. También puedes explorar por categoría desde el catálogo.'],
      ['¿Los precios y existencias son definitivos?', 'No. Esta instalación es una demostración académica. Los precios y las existencias se muestran con fines de prueba y no constituyen una oferta de venta.'],
    ],
  },
  {
    icono: UserRound,
    titulo: 'Cuenta y pedidos',
    preguntas: [
      ['¿Puedo crear una cuenta?', 'Sí. La vista de acceso permite recorrer el flujo de registro y perfil de esta demo. Usa datos de prueba; no introduzcas información sensible.'],
      ['¿Se procesan compras o pagos?', 'No. El pago es una simulación: no se solicitan datos bancarios, no se cobra y no se prepara ningún envío.'],
      ['¿Cómo recupero mi contraseña?', 'En la pantalla de acceso puedes solicitar el flujo de recuperación. El correo solo se envía si el servicio de correo de prueba está configurado.'],
    ],
  },
  {
    icono: ShieldCheck,
    titulo: 'Privacidad y seguridad',
    preguntas: [
      ['¿Qué datos guarda la demo?', 'La cuenta, las sesiones y las funciones de prueba pueden guardar datos en la base de datos configurada. La política de privacidad explica las categorías previstas.'],
      ['¿Dónde consulto las cookies?', 'Consulta la política de cookies para ver la cookie de sesión y el almacenamiento local usado por favoritos, carrito y tarjeta de prueba.'],
      ['¿Cómo solicito acceso o eliminación de mis datos?', 'Usa la vista de contacto y señala que tu consulta es sobre privacidad. En una instalación publicada deben configurarse los datos reales del responsable.'],
    ],
  },
];

export default function HelpPage() {
  const [busqueda, setBusqueda] = useState('');
  const resultados = useMemo(() => {
    const texto = busqueda.trim().toLocaleLowerCase('es');
    return temas.map((tema) => ({
      ...tema,
      preguntas: tema.preguntas.filter(([pregunta, respuesta]) =>
        !texto || (tema.titulo + ' ' + pregunta + ' ' + respuesta).toLocaleLowerCase('es').includes(texto)),
    })).filter((tema) => tema.preguntas.length > 0);
  }, [busqueda]);

  return (
    <div className="help-page">
      <section className="help-hero">
        <div className="container help-hero__inner">
          <div className="help-hero__copy">
            <span className="eyebrow"><CircleHelp size={15} /> Centro de ayuda</span>
            <h1>¿En qué podemos ayudarte?</h1>
            <p>Encuentra respuestas sobre el catálogo, tu cuenta y las funciones de demostración de CoreByte.</p>
            <label className="help-search">
              <Search size={19} aria-hidden="true" />
              <span className="sr-only">Buscar en ayuda</span>
              <input
                type="search"
                value={busqueda}
                onChange={(evento) => setBusqueda(evento.target.value)}
                placeholder="Busca por ejemplo: pedido, cuenta o privacidad"
              />
              <kbd>↵</kbd>
            </label>
            <p className="help-hero__note">CoreByte es una tienda de demostración local. No se realizan ventas ni envíos reales.</p>
          </div>
          <div className="help-hero__art" aria-hidden="true">
            <div className="help-orbit help-orbit--one" />
            <div className="help-orbit help-orbit--two" />
            <div className="help-art-card">
              <span className="help-art-card__label">COREBYTE / SOPORTE</span>
              <div className="help-art-card__symbol"><BookOpen size={34} strokeWidth={1.6} /></div>
              <strong>Respuestas claras.<br />Tecnología sin vueltas.</strong>
              <span className="help-art-card__footer"><i /> Vigo · Galicia · España</span>
            </div>
          </div>
        </div>
      </section>

      <section className="container help-content" aria-live="polite">
        <div className="help-section-heading">
          <div><span className="eyebrow">Respuestas rápidas</span><h2>Explora por tema</h2></div>
          <span className="help-result-count">{resultados.reduce((total, tema) => total + tema.preguntas.length, 0)} respuestas</span>
        </div>
        {resultados.length ? resultados.map((tema, indice) => {
          const Icono = tema.icono;
          return (
            <section className="help-topic" key={tema.titulo}>
              <div className="help-topic__title">
                <span className="help-topic__icon"><Icono size={19} aria-hidden="true" /></span>
                <div><span className="help-topic__index">0{indice + 1} / AYUDA</span><h3>{tema.titulo}</h3></div>
              </div>
              <div className="help-faq-list">
                {tema.preguntas.map(([pregunta, respuesta]) => (
                  <details className="help-faq" key={pregunta}>
                    <summary>{pregunta}<span aria-hidden="true">+</span></summary>
                    <p>{respuesta}</p>
                  </details>
                ))}
              </div>
            </section>
          );
        }) : <p className="help-empty">No encontramos coincidencias. Prueba con otro término o <Link to="/contacto">contáctanos</Link>.</p>}
      </section>

      <section className="container help-contact-cta">
        <div><span className="eyebrow">¿No encuentras lo que buscas?</span><h2>Cuéntanos qué necesitas.</h2><p>La vista de contacto incluye los canales de ejemplo de esta instalación.</p></div>
        <Link to="/contacto" className="btn btn-primary">Ir a contacto <ArrowRight size={17} /></Link>
      </section>
    </div>
  );
}

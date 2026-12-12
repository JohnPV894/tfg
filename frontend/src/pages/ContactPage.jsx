import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Clock3, Mail, MapPin, MessageSquareText, Phone, Send } from 'lucide-react';
import './ContactPage.css';

const canales = [
  { icono: Mail, titulo: 'Correo', valor: 'hola@corebyte.example', href: 'mailto:hola@corebyte.example', detalle: 'Canal de ejemplo, no operativo' },
  { icono: Phone, titulo: 'Teléfono', valor: '+34 986 00 00 00', href: 'tel:+34986000000', detalle: 'Número ficticio para la demo' },
  { icono: MapPin, titulo: 'Ubicación', valor: 'Vigo, Pontevedra', href: 'https://maps.google.com/?q=Vigo+Pontevedra', detalle: 'Galicia · España' },
];

export default function ContactPage() {
  const [enviado, setEnviado] = useState(false);

  function enviarFormulario(evento) {
    evento.preventDefault();
    setEnviado(true);
  }

  return (
    <div className="contact-page">
      <section className="contact-hero">
        <div className="container contact-hero__inner">
          <div>
            <span className="eyebrow"><MessageSquareText size={15} /> Hablemos</span>
            <h1>Estamos para ayudarte a elegir mejor.</h1>
            <p>Una duda de compatibilidad, una consulta sobre la demo o una idea para tu próximo equipo: cuéntanos.</p>
          </div>
          <div className="contact-hero__aside">
            <span className="contact-hero__aside-number">01<span>/03</span></span>
            <p>Atención de ejemplo desde<br /><strong>Vigo, Galicia</strong></p>
            <span className="contact-hero__aside-line" />
            <small>Los datos de contacto son ficticios en esta versión académica.</small>
          </div>
        </div>
      </section>

      <section className="container contact-content">
        <div className="contact-channels">
          <span className="eyebrow">Canales de contacto</span>
          <h2>Elige cómo<br />quieres hablar.</h2>
          <div className="contact-channel-list">
            {canales.map(({ icono: Icono, titulo, valor, href, detalle }) => (
              <a className="contact-channel" href={href} key={titulo} target={titulo === 'Ubicación' ? '_blank' : undefined} rel={titulo === 'Ubicación' ? 'noreferrer' : undefined}>
                <span className="contact-channel__icon"><Icono size={19} aria-hidden="true" /></span>
                <span className="contact-channel__copy"><small>{titulo}</small><strong>{valor}</strong><em>{detalle}</em></span>
                <ArrowUpRight size={17} aria-hidden="true" />
              </a>
            ))}
          </div>
          <div className="contact-hours"><Clock3 size={18} /><span><strong>Horario de atención de muestra</strong><br />Lunes a viernes · 09:00–18:00</span></div>
        </div>

        <div className="contact-form-card">
          <div className="contact-form-card__heading">
            <span className="contact-form-card__index">FORMULARIO / 01</span>
            <h2>Envíanos un mensaje.</h2>
            <p>Cuéntanos lo necesario y te orientaremos.</p>
          </div>
          <form onSubmit={enviarFormulario}>
            <div className="contact-form__row">
              <label>Nombre<input name="nombre" type="text" autoComplete="name" placeholder="Tu nombre" required /></label>
              <label>Correo electrónico<input name="correo" type="email" autoComplete="email" placeholder="nombre@correo.com" required /></label>
            </div>
            <label>Motivo
              <select name="motivo" defaultValue="compatibilidad">
                <option value="compatibilidad">Compatibilidad de componentes</option>
                <option value="catalogo">Consulta sobre el catálogo</option>
                <option value="cuenta">Cuenta o acceso</option>
                <option value="privacidad">Privacidad y datos personales</option>
                <option value="otro">Otro tema</option>
              </select>
            </label>
            <label>Mensaje<textarea name="mensaje" rows="5" placeholder="¿En qué podemos ayudarte?" required /></label>
            <label className="contact-form__consent"><input type="checkbox" required /><span>He leído la <Link to="/politica-de-privacidad">política de privacidad</Link>. Este formulario es solo una vista de ejemplo; no envía ni guarda el mensaje.</span></label>
            <button type="submit" className="btn btn-primary"><Send size={16} /> Enviar consulta</button>
            <p className="contact-form__demo">Formulario de demostración: no transmite ni almacena el mensaje.</p>
            {enviado && <p className="contact-form__success" role="status">Gracias. La interacción se ha completado en la demo; no se ha enviado ningún dato.</p>}
          </form>
        </div>
      </section>

      <section className="container contact-help">
        <div><span className="eyebrow">También puedes consultar</span><h2>¿Buscas una respuesta rápida?</h2></div>
        <Link to="/ayuda" className="btn btn-outline">Visitar el centro de ayuda <ArrowUpRight size={17} /></Link>
      </section>
    </div>
  );
}

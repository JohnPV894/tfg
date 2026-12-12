import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { normalize } from '../../utils/catalog';
import './PreguntasFrecuentes.css';

const grupos = [
  {
    id: 'preguntas-pedidos', titulo: 'Pedidos y envíos',
    preguntas: [
      ['¿Dónde puedo ver mi pedido?', <>En <Link to="/perfil/pedidos">Mis pedidos</Link> encontrarás la referencia, los productos y el importe. Abre «Ver detalle» para consultar toda la información.</>],
      ['¿Cómo solicito una devolución?', <>Abre el pedido desde <Link to="/perfil/pedidos">Mis pedidos</Link> y selecciona «Solicitar devolución». Ahí podrás ver cuándo se registró la solicitud.</>],
      ['¿Puedo guardar una dirección para la próxima vez?', <>Sí. En <Link to="/perfil/envio">Envío</Link> puedes agregar varias direcciones y marcar la que usas con más frecuencia.</>],
    ],
  },
  {
    id: 'preguntas-pago', titulo: 'Métodos de pago',
    preguntas: [
      ['¿Qué métodos de pago hay?', <>Al completar un pedido puedes seleccionar Visa, Mastercard o transferencia bancaria. Desde <Link to="/perfil/pago">Métodos de pago</Link> puedes guardar una preferencia de tarjeta. Esta tienda no realiza cargos ni solicita datos bancarios.</>],
    ],
  },
  {
    id: 'preguntas-cuenta', titulo: 'Mi cuenta',
    preguntas: [
      ['¿Y si olvidé mi contraseña?', <>Puedes <Link to="/acceso#recuperar">pedir un enlace de recuperación</Link> con el correo que usas para entrar. Si ya iniciaste sesión, también puedes cambiarla desde <Link to="/perfil/mi-cuenta">Mi cuenta</Link>.</>],
      ['¿Dónde están mi carrito y mis favoritos?', <>Se guardan en el navegador que estás usando. Puedes volver a ellos desde <Link to="/carrito">Mi carrito</Link> o <Link to="/favoritos">Favoritos</Link>.</>],
      ['¿Cómo elimino mi cuenta?', <>Entra en <Link to="/perfil/mi-cuenta">Mi cuenta</Link>, baja hasta «Eliminar cuenta» y confirma con tu contraseña actual.</>],
    ],
  },
  {
    id: 'preguntas-catalogo', titulo: 'Catálogo y privacidad',
    preguntas: [
      ['¿Cómo encuentro un componente?', <>Busca por nombre, marca o referencia desde la cabecera. También puedes usar los filtros del <Link to="/catalogo">catálogo</Link> para acotar los resultados.</>],
      ['¿Dónde consulto qué datos se guardan?', <>En la <Link to="/politica-de-privacidad">política de privacidad</Link> explicamos los datos de la cuenta y los pedidos. La <Link to="/politica-de-cookies">política de cookies</Link> describe lo que se guarda en el navegador.</>],
    ],
  },
];

function textoRespuesta(contenido) {
  if (typeof contenido === 'string') return contenido;
  if (Array.isArray(contenido)) return contenido.map(textoRespuesta).join(' ');
  return contenido?.props ? textoRespuesta(contenido.props.children) : '';
}

export default function PreguntasFrecuentes({ subsecciones = false, consulta = '' }) {
  const Titulo = subsecciones ? 'h3' : 'h2';
  const palabras = normalize(consulta).split(' ').filter(Boolean);
  const secciones = grupos.map(grupo => ({
    ...grupo,
    preguntas: grupo.preguntas.filter(([pregunta, respuesta]) => {
      const texto = normalize([grupo.titulo, pregunta, textoRespuesta(respuesta)].join(' '));
      return palabras.every(palabra => texto.includes(palabra));
    }),
  })).filter(grupo => grupo.preguntas.length > 0);

  return <div className="preguntas-frecuentes">
    {secciones.length === 0 && <p role="status">No encontramos coincidencias. Prueba con otra palabra.</p>}
    {secciones.map(({ id, titulo, preguntas }) => <section key={id} id={id} aria-labelledby={id + '-titulo'}>
      <Titulo id={id + '-titulo'}>{titulo}</Titulo>
      {preguntas.map(([pregunta, respuesta]) => <details key={pregunta}>
        <summary>{pregunta} <ChevronDown size={18} aria-hidden="true" /></summary>
        <p>{respuesta}</p>
      </details>)}
    </section>)}
  </div>;
}

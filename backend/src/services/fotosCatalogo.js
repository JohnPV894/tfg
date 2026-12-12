import { existsSync, readFileSync } from 'node:fs';

const archivo = new URL('../data/fotos-catalogo-prueba.json', import.meta.url);
const fotos = process.env.COREBYTE_FOTOS_LOCALES === '1' && existsSync(archivo)
  ? new Map(Object.entries(JSON.parse(readFileSync(archivo, 'utf8'))))
  : new Map();

export function fotoLocalProducto(ref, nombre) {
  const foto = fotos.get(ref);
  if (!foto || foto.modelo !== nombre) return null;
  return {
    ruta: '/images/fotos-catalogo-prueba/' + foto.archivo,
    orientativa: foto.orientativa,
  };
}

export const piezasPC = [
  { clave: 'procesador', nombre: 'Procesador', categoria: /^Procesadores/i, propia: true },
  { clave: 'placa', nombre: 'Placa base', categoria: /^Placas Base/i, propia: true },
  { clave: 'memoria', nombre: 'Memoria RAM', categoria: /^Memorias RAM/i, propia: true },
  { clave: 'grafica', nombre: 'Tarjeta gráfica', categoria: /^Tarjetas Gr[áa]ficas/i },
  { clave: 'disco', nombre: 'Almacenamiento', categoria: /^(SSD M\.2|SSD SATA|Discos Duros NAS)/i },
  { clave: 'fuente', nombre: 'Fuente de alimentación', categoria: /^Fuentes de Alimentaci[óo]n/i },
  { clave: 'caja', nombre: 'Caja', categoria: /^Cajas/i },
];

export const piezasPropias = {
  procesador: [
    { nombre: 'Procesador AM4', datos: { socket: 'AM4', memoria: 'DDR4' } },
    { nombre: 'Procesador AM5', datos: { socket: 'AM5', memoria: 'DDR5' } },
  ],
  placa: ['AM4', 'AM5'].flatMap(socket => ['ATX', 'microATX', 'Mini-ITX'].map(formato => {
    const memoria = socket === 'AM4' ? 'DDR4' : 'DDR5';
    return { nombre: `${socket} · ${memoria} · ${formato}`, datos: { socket, memoria, formato } };
  })),
  memoria: ['DDR4', 'DDR5'].map(memoria => ({ nombre: `Memoria ${memoria}`, datos: { memoria } })),
};

function datosComponente(producto, clave) {
  const nombre = producto.name;
  if (clave === 'procesador' && /^AMD Ryzen (5 5600|7 5700X|9 5900X)$/i.test(nombre)) {
    return { socket: 'AM4', memoria: 'DDR4' };
  }

  if (clave === 'placa' && /^MSI (PRO B650-P WIFI|MAG B650M MORTAR WIFI|MAG B650 TOMAHAWK WIFI)$/i.test(nombre)) {
    return { socket: 'AM5', memoria: 'DDR5', formato: nombre.includes('B650M') ? 'microATX' : 'ATX' };
  }

  if (clave === 'memoria') return { memoria: nombre.match(/\bDDR[345]\b/i)?.[0].toUpperCase() };

  if (clave === 'grafica') {
    const consumo = { '4060': 550, '4070 SUPER': 650, '4080 SUPER': 750 };
    const modelo = nombre.match(/^NVIDIA GeForce RTX (4060|4070 SUPER|4080 SUPER) \d+ GB$/i)?.[1];
    return { potenciaRecomendada: consumo[modelo?.toUpperCase()] };
  }

  if (clave === 'fuente') {
    const modelo = nombre.match(/^Corsair RM(650|750|850)e$/i)?.[1];
    return modelo ? { potencia: Number(modelo) } : {};
  }

  if (clave === 'caja' && /^Corsair (4000D|5000D|7000D) AIRFLOW$/i.test(nombre)) {
    return { formatos: ['ATX', 'microATX', 'Mini-ITX'] };
  }

  return {};
}

export function agruparPiezas(productos) {
  const grupos = Object.fromEntries(piezasPC.map(({ clave }) => [clave, []]));
  for (const producto of productos) {
    const pieza = piezasPC.find(({ categoria }) => categoria.test(producto.subcategory));
    if (pieza) {
      grupos[pieza.clave].push({
        nombre: producto.name,
        producto,
        datos: datosComponente(producto, pieza.clave),
      });
    }
  }
  for (const opciones of Object.values(grupos)) {
    opciones.sort((a, b) => a.producto.price - b.producto.price);
  }
  return grupos;
}

export function conflictoPC(seleccion) {
  const { procesador, placa, memoria, grafica, fuente, caja } = seleccion;
  const socketCPU = procesador?.datos.socket;
  const socketPlaca = placa?.datos.socket;
  const tipoRAM = memoria?.datos.memoria;
  const potencia = fuente?.datos.potencia;
  const recomendada = grafica?.datos.potenciaRecomendada;
  const formato = placa?.datos.formato;
  const formatos = caja?.datos.formatos;

  if (socketCPU && socketPlaca && socketCPU !== socketPlaca) {
    return `El procesador usa ${socketCPU} y la placa base usa ${socketPlaca}.`;
  }
  const tipoEsperado = placa?.datos.memoria ?? procesador?.datos.memoria;
  if (tipoRAM && tipoEsperado && tipoRAM !== tipoEsperado) {
    return `La plataforma necesita ${tipoEsperado} y esta memoria es ${tipoRAM}.`;
  }
  if (potencia && recomendada && potencia < recomendada) {
    return `La gráfica recomienda ${recomendada} W y la fuente ofrece ${potencia} W.`;
  }
  if (formato && formatos && !formatos.includes(formato)) {
    return `La caja no admite placas de formato ${formato}.`;
  }
  return '';
}

export function detalleComponente({ datos }) {
  return [
    datos.socket,
    datos.memoria,
    datos.formato,
    datos.potencia && `${datos.potencia} W`,
    datos.potenciaRecomendada && `Fuente recomendada de ${datos.potenciaRecomendada} W`,
    datos.formatos?.join(' / '),
  ].filter(Boolean).join(' · ');
}

/** Metadatos de cada regla editable: arma los formularios de Reglas base y Variantes. */
export type TipoCampo = 'numero' | 'bool' | 'conquista' | 'porJugadores' | 'numeroOPorJugadores' | 'opciones';

export interface Campo {
  ruta: string;
  etiqueta: string;
  ayuda: string;
  tipo: TipoCampo;
  min?: number;
  max?: number;
  paso?: number;
  /** Solo para tipo 'opciones'. */
  opciones?: { valor: string; texto: string }[];
}

export interface GrupoCampos {
  titulo: string;
  icono: string;
  descripcion: string;
  campos: Campo[];
}

export const GRUPOS: GrupoCampos[] = [
  {
    titulo: 'Versión del reglamento',
    icono: '📘',
    descripcion: 'Qué textos y efectos de cartas usa el motor. v1.2 = Migajeros_GDD_v1-2.md.',
    campos: [
      { ruta: 'version_cartas', etiqueta: 'Cartas y efectos', ayuda: 'v1.1: GDD original. v1.2: economía coherente y 4 Darse Cuenta. v1.3: efectos en datos, negación boca abajo.', tipo: 'opciones',
        opciones: [{ valor: 'v1_1', texto: 'v1.1 (GDD original)' }, { valor: 'v1_2', texto: 'v1.2' }, { valor: 'v1_3', texto: 'v1.3 (efectos declarativos, oficial)' }] },
      { ruta: 'banco_sin_fondos', etiqueta: 'Si el Banco no alcanza', ayuda: 'v1.3: el faltante lo paga quien tenga más Migajas (la partida solo termina por Rey o Darse Cuenta).', tipo: 'opciones',
        opciones: [{ valor: 'nada', texto: 'No se cobra' }, { valor: 'lider_paga', texto: 'Paga el líder (v1.3)' }] },
      { ruta: 'impuesto_lider', etiqueta: 'Corte al líder', ayuda: 'Al empezar su turno, el líder único devuelve esta cantidad al Banco (variante v1_3_corte_lider).', tipo: 'numeroOPorJugadores', min: 0, max: 3 },
      { ruta: 'recaida_descuento', etiqueta: 'Recaída: descuento', ayuda: 'El Ex que Vuelve: un Capricho pagado con una carta de tu Inversión paga esto menos (v1.3: 2).', tipo: 'numero', min: 0, max: 4 },
      { ruta: 'banco_vacio_corona', etiqueta: 'Banco vacío corona al líder', ayuda: 'v1.2: si el Banco se queda sin Migajas, gana quien tenga más (empate: el que juega más tarde).', tipo: 'bool' },
    ],
  },
  {
    titulo: 'Condiciones de victoria',
    icono: '👑',
    descripcion: 'Las dos rutas para ganar: coronarse Rey de los Migajeros o irse con Darse Cuenta.',
    campos: [
      { ruta: 'meta_migajas', etiqueta: 'Meta del Rey (Migajas)', ayuda: 'Quien llega a esta cantidad gana al instante. Puede variar por cantidad de jugadores.', tipo: 'numeroOPorJugadores', min: 10, max: 60 },
      { ruta: 'darse_cuenta.red_flags_necesarias', etiqueta: 'Red Flags para Darse Cuenta', ayuda: 'Cuántas Red Flags hay que tener (mano + Borrador). Puede variar por cantidad de jugadores.', tipo: 'numeroOPorJugadores', min: 1, max: 6 },
      { ruta: 'darse_cuenta.migajas_max', etiqueta: 'Migajas máximas para salir', ayuda: 'Hay que tener esta cantidad o menos para ganar con Darse Cuenta (99 = sin tope).', tipo: 'numeroOPorJugadores', min: 0, max: 99 },
      { ruta: 'darse_cuenta.inversion_max', etiqueta: 'Inversión máxima para salir', ayuda: 'Cartas permitidas en tu Inversión Emocional al salir (GDD: 0).', tipo: 'numeroOPorJugadores', min: 0, max: 6 },
      { ruta: 'darse_cuenta.prohibido_lider', etiqueta: 'El líder no puede salir', ayuda: 'Si está activo, quien lidera (o empata la punta) en Migajas no puede ganar con Darse Cuenta.', tipo: 'bool' },
    ],
  },
  {
    titulo: 'Economía de Migajas',
    icono: '🍞',
    descripcion: 'Cuánto cuesta y cuánto entra en la mesa.',
    campos: [
      { ruta: 'banco_total', etiqueta: 'Migajas en el Banco', ayuda: 'Total de fichas en la caja (GDD: 60×1 + 12×5 = 120).', tipo: 'numero', min: 60, max: 300, paso: 5 },
      { ruta: 'costo_mercado', etiqueta: 'Costo de comprar al Mercado', ayuda: 'Migajas por carta del Mercado.', tipo: 'numeroOPorJugadores', min: 0, max: 6 },
      { ruta: 'costo_releer_chat', etiqueta: 'Costo de Releer el Chat', ayuda: 'Migajas para elegir 1 carta del Archivo.', tipo: 'numero', min: 0, max: 6 },
      { ruta: 'mercado_cartas', etiqueta: 'Cartas en el Mercado', ayuda: 'Cartas boca arriba disponibles para comprar.', tipo: 'numero', min: 0, max: 6 },
    ],
  },
  {
    titulo: 'Negociación',
    icono: '🤝',
    descripcion: 'Incentivos para cerrar el trato del turno (solo con el jugador activo, sin triangular).',
    campos: [
      { ruta: 'bono_trato_socio', etiqueta: 'Bono de Trato para el socio', ayuda: 'Migajas del Banco que cobra quien acepta el trato del jugador activo (v1.2: 1).', tipo: 'numeroOPorJugadores', min: 0, max: 3 },
      { ruta: 'bono_trato_activo', etiqueta: 'Bono de Trato para el activo', ayuda: 'Migajas del Banco que cobra el jugador del turno al cerrar un trato.', tipo: 'numeroOPorJugadores', min: 0, max: 3 },
      { ruta: 'bono_trato_cartas_socio', etiqueta: 'Bono de Trato en cartas', ayuda: 'Cartas que roba el socio al cerrar un trato (alternativa probada y descartada en v1.2).', tipo: 'numero', min: 0, max: 2 },
    ],
  },
  {
    titulo: 'Turno y mano',
    icono: '🃏',
    descripcion: 'Qué puede hacer cada jugador en su turno.',
    campos: [
      { ruta: 'acciones_por_turno', etiqueta: 'Acciones por turno', ayuda: 'Acciones del Paso 3.', tipo: 'numero', min: 1, max: 4 },
      { ruta: 'capricho_max_por_turno', etiqueta: 'Caprichos por turno', ayuda: 'Máximo de Caprichos cumplidos por turno.', tipo: 'numero', min: 1, max: 3 },
      { ruta: 'capricho_gasta_accion', etiqueta: 'Cumplir Capricho gasta acción', ayuda: 'Si se desactiva, el Capricho es gratis (sigue limitado por "Caprichos por turno").', tipo: 'bool' },
      { ruta: 'mano_max', etiqueta: 'Límite de mano', ayuda: 'Cartas en mano al cerrar el turno.', tipo: 'numero', min: 3, max: 8 },
      { ruta: 'borrador_max', etiqueta: 'Cartas en el Borrador', ayuda: 'Carta oculta protegida de robos (0 = sin Borrador).', tipo: 'numero', min: 0, max: 2 },
    ],
  },
  {
    titulo: 'Inversión Emocional y Crisis',
    icono: '💔',
    descripcion: 'Renta pasiva por montones y el castigo por invertir de más.',
    campos: [
      { ruta: 'inversion_limite', etiqueta: 'Límite de Inversión', ayuda: 'Pasarse de este número dispara la Crisis de Papelón.', tipo: 'numero', min: 2, max: 10 },
      { ruta: 'renta_umbral', etiqueta: 'Cartas iguales para renta', ayuda: 'Cartas en un mismo montón para cobrar la Migaja por Insistidor.', tipo: 'numero', min: 1, max: 5 },
      { ruta: 'renta_por_monton', etiqueta: 'Renta por cada montón', ayuda: 'Activo: +1 por cada montón lleno. Inactivo: +1 en total.', tipo: 'bool' },
      { ruta: 'crisis_conserva', etiqueta: 'Cartas que se conservan en Crisis', ayuda: 'El resto vuelve al mazo.', tipo: 'numero', min: 0, max: 4 },
      { ruta: 'crisis_multa', etiqueta: 'Multa de Crisis', ayuda: 'Migajas para el jugador de tu derecha.', tipo: 'numero', min: 0, max: 5 },
      { ruta: 'crisis_solo_por_capricho', etiqueta: 'Crisis solo al pagar Caprichos', ayuda: 'Inactivo: también la disparan los efectos que te meten cartas.', tipo: 'bool' },
      { ruta: 'te_hace_caso_cartas', etiqueta: '"Te hace caso": cartas a barajar', ayuda: 'Cartas de la Inversión que se barajan al elegir esa reacción.', tipo: 'numero', min: 0, max: 5 },
    ],
  },
  {
    titulo: 'Escalado del mazo',
    icono: '📦',
    descripcion: 'Copias de las cartas escalables según la cantidad de jugadores (máximo en caja: 9 Red Flags y 4 Darse Cuenta).',
    campos: [
      { ruta: 'escalado.red_flags', etiqueta: 'Red Flags en el mazo', ayuda: 'Se toman primero las copias 3+, luego 4+, 5+ y 6.', tipo: 'porJugadores', min: 0, max: 9 },
      { ruta: 'escalado.darse_cuenta', etiqueta: 'Darse Cuenta en el mazo', ayuda: 'Copias de la carta de salida.', tipo: 'porJugadores', min: 0, max: 4 },
    ],
  },
  {
    titulo: 'Partida',
    icono: '🎲',
    descripcion: 'Conquista en juego y límite de duración.',
    campos: [
      { ruta: 'conquista', etiqueta: 'Conquista', ayuda: 'Aleatoria o fija para todas las partidas.', tipo: 'conquista' },
      { ruta: 'max_rondas', etiqueta: 'Límite de rondas', ayuda: 'Si nadie gana antes, la partida cuenta como trabada.', tipo: 'numero', min: 10, max: 150, paso: 5 },
    ],
  },
];

/** Se editan con la tabla de Migajas iniciales por asiento (shared/tabla-asientos.ts), no con un campo suelto. */
export const CAMPOS_ASIENTOS: Campo[] = [
  { ruta: 'migajas_iniciales', etiqueta: 'Migajas iniciales', ayuda: '', tipo: 'numeroOPorJugadores' },
  { ruta: 'migajas_por_asiento', etiqueta: 'Migajas extra por asiento', ayuda: '', tipo: 'numeroOPorJugadores' },
];

export const TODOS_LOS_CAMPOS: Campo[] = [...CAMPOS_ASIENTOS, ...GRUPOS.flatMap((g) => g.campos)];

export const NOMBRES_CONQUISTA: Record<string, string> = {
  reina_visto: 'La Reina del Visto',
  love_bomber: 'El Love Bomber',
  casi_algo: 'El Casi Algo',
  adicto_likes: 'El/La Adicto/a a los Likes',
  ex_vuelve: 'El Ex que Vuelve',
  vueltero: 'El/La Vueltero/a',
  inalcanzable: 'El/La Inalcanzable',
  nada_serio: 'No Busco Nada Serio',
};

export const DESCRIPCION_PERFIL: Record<string, string> = {
  codicioso: 'Va por las 30 Migajas: prioriza Caprichos y compra lo que le falta.',
  salidor: 'Junta Red Flags, mantiene la Inversión vacía y busca Darse Cuenta.',
  agresivo: 'Ataca seguido al que va ganando.',
  adaptativo: 'Arranca por Migajas y cambia a salida si le tocan Red Flags.',
  azar: 'Hace cualquier jugada legal. Sirve como línea base.',
};

export const MODOS_BOT = [
  { valor: 'rey', texto: 'Rey (Migajas)' },
  { valor: 'salida', texto: 'Salida (Darse Cuenta)' },
  { valor: 'adaptativo', texto: 'Adaptativo' },
  { valor: 'azar', texto: 'Al azar' },
];

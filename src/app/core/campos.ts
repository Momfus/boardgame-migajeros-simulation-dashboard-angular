/** Metadatos de cada regla editable: arma los formularios de Reglas base y Variantes. */
export type TipoCampo = 'numero' | 'bool' | 'boolOPorJugadores' | 'conquista' | 'porJugadores' | 'numeroOPorJugadores' | 'opciones';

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

/**
 * Solo parámetros del reglamento vigente (v1.7, reglas/Migajeros_GDD.md revisión 1.7). El mazo es fijo (72 + 8 Conquistas):
 * no hay controles de copias por escala. El balance entre 3 y 6 jugadores se ajusta con estos números.
 */
export const GRUPOS: GrupoCampos[] = [
  {
    titulo: 'Condiciones de victoria',
    icono: '👑',
    descripcion: 'Las dos rutas para ganar: coronarse Rey de los Migajeros o irse con Darse Cuenta. Siempre hay que no ser líder y tener la Inversión vacía para salir.',
    campos: [
      { ruta: 'meta_migajas', etiqueta: 'Meta del Rey (Migajas)', ayuda: 'Quien llega a esta cantidad gana al instante. v1.7: la meta viene impresa en cada Conquista, un número por escala (ver Cartas); este valor solo se usa si apagás «Meta impresa en la Conquista». «Amor Fugaz»: 22 en todas las escalas.', tipo: 'numeroOPorJugadores', min: 10, max: 60 },
      { ruta: 'meta_en_conquista', etiqueta: 'Meta impresa en la Conquista', ayuda: 'v1.7: sí. Cada Conquista trae su meta para 3 · 4 · 5 · 6 jugadores (reemplaza a la tabla de metas + modificador de la v1.6). «Amor Fugaz»: no, meta fija 22.', tipo: 'bool' },
      { ruta: 'modificador_meta_conquista', etiqueta: 'Sumar el modificador de meta (v1.6)', ayuda: 'Regla de la v1.6: la Conquista sumaba un número (de −5 a +4) a la meta general. Solo se usa si la meta impresa está apagada. v1.7: no.', tipo: 'bool' },
      { ruta: 'darse_cuenta.red_flags_necesarias', etiqueta: 'Red Flags para Darse Cuenta', ayuda: 'Cuántas Red Flags hay que tener en la mano (v1.7: 3 en todas las escalas; «Amor Fugaz»: 2).', tipo: 'numeroOPorJugadores', min: 1, max: 6 },
      { ruta: 'darse_cuenta.migajas_max', etiqueta: 'Tope de Migajas para salir', ayuda: 'Hay que tener esta cantidad o menos para ganar con Darse Cuenta (99 = sin tope; v1.7: 8 · 10 · 8 · 8; «Amor Fugaz»: sin tope).', tipo: 'numeroOPorJugadores', min: 0, max: 99 },
      { ruta: 'darse_cuenta.inversion_max', etiqueta: 'Inversión máxima para salir', ayuda: 'Cartas permitidas en tu Inversión Emocional al salir (v1.7: 0, ni boca arriba ni boca abajo).', tipo: 'numeroOPorJugadores', min: 0, max: 6 },
    ],
  },
  {
    titulo: 'Economía de Migajas',
    icono: '🍞',
    descripcion: 'Cuánto cuesta y cuánto entra en la mesa. Si el Banco no alcanza para un pago, el faltante lo paga el líder.',
    campos: [
      { ruta: 'banco_total', etiqueta: 'Migajas en el Banco', ayuda: 'Total de fichas en la caja (v1.7: 60×1 + 12×5 = 120).', tipo: 'numero', min: 60, max: 300, paso: 5 },
      { ruta: 'costo_mercado', etiqueta: 'Costo de comprar al Mercado', ayuda: 'Migajas por carta del Mercado (v1.7: 2; Cotización Alta: 3).', tipo: 'numeroOPorJugadores', min: 0, max: 6 },
      { ruta: 'costo_releer_chat', etiqueta: 'Costo de Releer el Chat', ayuda: 'Migajas para tomar cualquier carta del Archivo (v1.7: 3; no se usa en «Amor Fugaz»).', tipo: 'numero', min: 0, max: 6 },
      { ruta: 'mercado_cartas', etiqueta: 'Cartas en el Mercado', ayuda: 'Cartas boca arriba disponibles para comprar (v1.7: 3).', tipo: 'numero', min: 0, max: 6 },
    ],
  },
  {
    titulo: 'Negociación',
    icono: '🤝',
    descripcion: 'Un trato por turno, solo con el jugador activo y sin triangular.',
    campos: [
      { ruta: 'bono_trato_socio', etiqueta: 'Bono de Trato para el socio', ayuda: 'Migajas del Banco que cobra quien acepta el trato del jugador activo (v1.7: +1; si el Banco está vacío, no hay Bono).', tipo: 'numeroOPorJugadores', min: 0, max: 3 },
      { ruta: 'promesas', etiqueta: 'Promesas en los tratos', ayuda: 'v1.7: sí. Además de cartas y Migajas, podés prometer Migajas para después («te doy 2 en mi próximo turno», hasta 5). Cumplir es opcional (como en la vida real): al empezar tu próximo turno decidís si pagás. También en «Amor Fugaz». Si lo apagás, como en v1.4 (promesas prohibidas).', tipo: 'bool' },
      { ruta: 'bono_trato_sin_lider', etiqueta: 'El líder no cobra el Bono (para probar en mesa)', ayuda: 'Si el socio es el líder o empata la punta, no cobra el Bono. Frena alianzas con el que va ganando; sube la Darse Cuenta en 3J.', tipo: 'bool' },
      { ruta: 'negociacion_quien_me_da_bola', etiqueta: '«¿Quién me da bola?»', ayuda: 'v1.7: oficial con 5 y 6 jugadores (en 3 y 4, opcional). El activo pide una familia en voz alta, cada uno hace UNA oferta y el activo elige. En el simulador es una aproximación: los bots no negocian como personas.', tipo: 'boolOPorJugadores' },
    ],
  },
  {
    titulo: 'Turno y mano',
    icono: '🃏',
    descripcion: 'Qué puede hacer cada jugador en su turno. Cumplir un Capricho gasta una acción.',
    campos: [
      { ruta: 'acciones_por_turno', etiqueta: 'Acciones por turno', ayuda: 'Acciones del Paso 3 (v1.7: 2).', tipo: 'numero', min: 1, max: 4 },
      { ruta: 'capricho_max_por_turno', etiqueta: 'Caprichos por turno', ayuda: 'Máximo de Caprichos cumplidos por turno (v1.7: 1).', tipo: 'numero', min: 1, max: 3 },
      { ruta: 'mano_max', etiqueta: 'Límite de mano', ayuda: 'Cartas en mano al cerrar el turno (v1.7: 5).', tipo: 'numero', min: 3, max: 8 },
      { ruta: 'amigo_sin_accion', etiqueta: '«¡Amigo, date cuenta!» no gasta acción', ayuda: 'v1.7: sí. Una vez por turno podés jugar una carta de «¡Amigo, date cuenta!» sin gastar una de tus 2 acciones. También en «Amor Fugaz».', tipo: 'bool' },
      { ruta: 'borrador_max', etiqueta: 'Cartas en el Borrador', ayuda: 'Carta oculta protegida de robos. v1.7: 0 (sale del juego base; queda como variante opcional «Chat privado» con 1).', tipo: 'numero', min: 0, max: 2 },
      { ruta: 'releer_chat', etiqueta: 'Se puede Releer el Chat', ayuda: 'Pagar para tomar cualquier carta del Archivo (v1.7: sí; «Amor Fugaz»: no se usa).', tipo: 'bool' },
      { ruta: 'trueque_descarte', etiqueta: 'Trueque de Descarte', ayuda: 'Descartar 2 cartas de la mano para tomar la de arriba del Archivo. v1.7: no (se sacó del juego; sirve para comparar con la v1.6).', tipo: 'bool' },
    ],
  },
  {
    titulo: 'Inversión Emocional y Crisis',
    icono: '💔',
    descripcion: 'Renta pasiva (+1 en total si algún montón llega al umbral) y el castigo por invertir de más. La Crisis la dispara cualquier causa.',
    campos: [
      { ruta: 'inversion_limite', etiqueta: 'Límite de Inversión', ayuda: 'Pasarse de este número dispara la Crisis de Papelón (v1.7: 5; Fobia al Compromiso: 3).', tipo: 'numero', min: 2, max: 10 },
      { ruta: 'renta_umbral', etiqueta: 'Cartas iguales para renta', ayuda: 'Cartas en un mismo montón boca arriba para cobrar +1 Migaja (v1.7: 3; Montaña Rusa: 2 en un mismo montón).', tipo: 'numero', min: 1, max: 5 },
      { ruta: 'crisis_conserva', etiqueta: 'Cartas que se conservan en Crisis', ayuda: 'El resto vuelve al mazo (v1.7: 1).', tipo: 'numero', min: 0, max: 4 },
      { ruta: 'crisis_multa', etiqueta: 'Multa de Crisis', ayuda: 'Migajas que pagás en la Crisis (v1.7: 1, al Banco).', tipo: 'numero', min: 0, max: 5 },
      { ruta: 'crisis_multa_al_banco', etiqueta: 'La multa de Crisis va al Banco', ayuda: 'v1.7: sí. Si lo apagás, la multa va al jugador de tu derecha (como en v1.3).', tipo: 'bool' },
    ],
  },
  {
    titulo: 'Partida',
    icono: '🎲',
    descripcion: 'Conquista en juego y límite de duración del simulador.',
    campos: [
      { ruta: 'conquista', etiqueta: 'Conquista', ayuda: 'Aleatoria o fija para todas las partidas.', tipo: 'conquista' },
      { ruta: 'manias', etiqueta: 'Se juega la Manía de la Conquista', ayuda: 'La regla especial impresa en cada Conquista (Cotización Alta, Montaña Rusa, Recaída…). v1.7: sí; «Amor Fugaz»: se ignora.', tipo: 'bool' },
      { ruta: 'recaida_descuento', etiqueta: 'Recaída: descuento', ayuda: 'El Ex que Vuelve: un Capricho pagado con una carta boca arriba de tu Inversión paga esto menos (v1.7: 2; las boca abajo no sirven).', tipo: 'numero', min: 0, max: 4 },
      { ruta: 'max_rondas', etiqueta: 'Límite de rondas', ayuda: 'Corte de seguridad del simulador: si nadie gana antes, la partida cuenta como trabada.', tipo: 'numero', min: 10, max: 150, paso: 5 },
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
  codicioso: 'Va por la meta del Rey: prioriza Caprichos y compra lo que le falta.',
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

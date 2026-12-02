/* eslint-disable @typescript-eslint/no-explicit-any */
export type Reglas = Record<string, any>;

export interface PerfilBot {
  modo: 'rey' | 'salida' | 'adaptativo' | 'azar' | string;
  peso_capricho?: number;
  peso_ataque?: number;
  prob_reaccion?: number;
  desconfianza?: number;
}

export interface Simulacion {
  partidas_por_escala: number;
  jugadores: number[];
  semilla: number;
  procesos: number;
  poblacion: Record<string, number>;
  perfiles: Record<string, PerfilBot>;
  [clave: string]: any;
}

export interface ConfigMigajeros {
  simulacion: Simulacion;
  base: Reglas;
  variantes: Record<string, Reglas>;
  [clave: string]: any;
}

export interface EstadoSimulacion {
  estado: 'libre' | 'corriendo' | 'terminado' | 'error';
  progreso: number;
  total: number;
  mensaje: string;
  inicio: number | null;
  fin: number | null;
  partidas: number;
}

export interface FilaEscala {
  variante: string;
  jugadores: number;
  partidas: number;
  rey: number;
  dc: number;
  trabada: number;
  rondas: number;
  turnos: number;
  caprichos: number;
  crisis: number;
  rf_accion: number;
  dc_intervencion: number;
  reacciones: number;
  tratos: number;
  bono_trato?: number;
  pago_lider?: number;
  dc_negarse?: number;
  dc_aceptar?: number;
  /** v1.5: promesas en los tratos (por partida). Las salidas viejas no las traen. */
  promesas?: number;
  promesas_cumplidas?: number;
  promesas_rotas?: number;
  /** v1.6: duración estimada en minutos (turnos × 38 s). Las salidas viejas no la traen. */
  minutos?: number;
  trueques_descarte?: number;
  /** v1.7: «¡Amigo, date cuenta!» jugadas sin gastar acción, compras al Mercado, Releer y Renovar (por partida). */
  amigo_libre?: number;
  compras_mercado?: number;
  releer?: number;
  renovar?: number;
  borrador_guardadas?: number;
}

export interface Resumen {
  fecha: string;
  parametros: { jugadores: number[]; partidas: number; semilla: unknown };
  total_partidas: number;
  variantes: Record<string, string>;
  escalas: FilaEscala[];
  perfiles: { variante: string; jugadores: number; perfil: string; asientos: number; victorias: number; pct: number }[];
  conquistas: { variante: string; jugadores: number; conquista: string; partidas: number; dc: number; rey: number; rondas: number }[];
  asientos: { variante: string; jugadores: number; asiento: number; pct: number }[];
}

export interface Carta {
  id: string;
  nombre: string;
  familia: 'ATENCION' | 'HISTERIQUEO' | 'EXCUSAS' | 'REALIDAD';
  etiquetas: string[];
  /** Copias en la caja. El mazo es fijo: todas entran en 3, 4, 5 y 6 jugadores. */
  copias: number;
  reaccion?: boolean;
  /** Variante de una carta con el mismo título (las 4 Darse Cuenta). */
  sub?: string;
  subtitulo?: string;
  /** Texto de regla y frase satírica impresos. */
  regla?: string;
  frase?: string;
  /** Ícono de la carta y efecto declarativo (lista de operaciones) o código en Python. */
  icono?: string;
  efecto?: unknown[];
  codigo?: string;
}

/** Las 72 cartas del reglamento vigente (v1.7) y las 8 Conquistas. */
export interface DatosGdd {
  cartas: Carta[];
  conquistas: Conquista[];
}

export interface Capricho {
  pide: Record<string, number>;
  paga: number;
  distintas?: boolean;
  distintas_en?: string;
  incluye_etiqueta?: string[];
}

export interface Conquista {
  id: string;
  nombre: string;
  dificultad: number;
  mania: string;
  caprichos: Capricho[];
  /** v1.3: dificultad 1-5 medida con simulación y métricas de la medición. */
  dificultad_medida?: number;
  /** v1.4+: se suma a la meta del Rey (por cantidad de jugadores; en 6J va la mitad). */
  modificador_meta?: Record<string, number>;
  /** v1.7: meta del Rey impresa en la Conquista, por escala. */
  meta_por_escala?: Record<string, number>;
  medicion?: { migajas_capricho_por_turno: number; caprichos_por_turno: number; rondas: number; rey: number; dc: number };
}

export interface MesaNarrada {
  jugador: number; nombre: string; migajas: number; inversion: number; boca_abajo: number; mano: number; red_flags: number;
}

/** Un turno de la partida narrada: sus líneas y cómo quedó la mesa al terminarlo. */
export interface TurnoNarrado {
  ronda: number; jugador: number; nombre: string; lineas: string[]; mesa: MesaNarrada[]; banco: number; meta: number;
}

export interface Narracion {
  resultado: Record<string, any>;
  lineas: string[];
  turnos?: TurnoNarrado[];
  semilla: unknown;
}

export const JUGADORES = [3, 4, 5, 6] as const;

export const COLOR_J: Record<number, string> = { 3: '#E06A55', 4: '#E8A020', 5: '#7A1C24', 6: '#2E6F5E' };

export const COLOR_FAMILIA: Record<string, string> = {
  ATENCION: '#E06A55',
  HISTERIQUEO: '#F4C430',
  EXCUSAS: '#6C4AB6',
  REALIDAD: '#2E6F5E',
};

/** Segundos por turno con los que el simulador estima la duración en mesa (v1.6). */
export const SEGUNDOS_POR_TURNO = 38;

/**
 * Duración estimada en minutos de una escala: usa `minutos` si el resumen lo trae (v1.6);
 * si es una corrida vieja, lo estima con turnos × 38 s. Devuelve null si no hay con qué.
 */
export function minutosEstimados(f: FilaEscala | undefined): number | null {
  if (!f) return null;
  if (typeof f.minutos === 'number' && isFinite(f.minutos)) return f.minutos;
  if (typeof f.turnos === 'number' && isFinite(f.turnos) && f.turnos > 0) return (f.turnos * SEGUNDOS_POR_TURNO) / 60;
  return null;
}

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
  rey_banco_vacio?: number;
  pago_lider?: number;
  dc_negarse?: number;
  dc_aceptar?: number;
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
  escala: number[];
  reaccion?: boolean;
  /** v1.2: variante de una carta con el mismo título (las 4 Darse Cuenta). */
  sub?: string;
  subtitulo?: string;
  /** v1.2: texto de regla y frase satírica impresos. */
  regla?: string;
  frase?: string;
  /** v1.3: ícono de la carta y efecto declarativo (lista de operaciones) o código en Python. */
  icono?: string;
  efecto?: unknown[];
  codigo?: string;
}

export interface DatosGdd {
  cartas: Carta[];
  cartas_v1_2?: Carta[];
  cartas_v1_3?: Carta[];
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
  medicion?: { migajas_capricho_por_turno: number; caprichos_por_turno: number; rondas: number; rey: number; dc: number };
}

export interface Narracion {
  resultado: Record<string, any>;
  lineas: string[];
  semilla: unknown;
}

export const JUGADORES = [3, 4, 5, 6] as const;

export const COLOR_J: Record<number, string> = { 3: '#E06A55', 4: '#E8A020', 5: '#7A1C24', 6: '#2E6F5E' };

export const COLOR_FAMILIA: Record<string, string> = {
  ATENCION: '#E06A55',
  HISTERIQUEO: '#F4C430',
  EXCUSAS: '#E88D2A',
  REALIDAD: '#2E6F5E',
};

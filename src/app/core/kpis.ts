import { Injectable, effect, signal } from '@angular/core';
import { FilaEscala } from './tipos';

export interface ObjetivosKpi {
  dcObjetivo: number;
  dcTolerancia: number;
  rondasMin: number;
  rondasMax: number;
  trabadasMax: number;
  crisisMax: number;
}

export interface Chequeo { nombre: string; ok: boolean; detalle: string }

const POR_DEFECTO: ObjetivosKpi = { dcObjetivo: 30, dcTolerancia: 7, rondasMin: 8, rondasMax: 16, trabadasMax: 5, crisisMax: 2 };

/** Objetivos de diseño editables (se guardan en el navegador). */
@Injectable({ providedIn: 'root' })
export class KpiStore {
  readonly objetivos = signal<ObjetivosKpi>(this.leer());

  constructor() {
    effect(() => localStorage.setItem('migajeros.kpis', JSON.stringify(this.objetivos())));
  }

  private leer(): ObjetivosKpi {
    try {
      return { ...POR_DEFECTO, ...JSON.parse(localStorage.getItem('migajeros.kpis') ?? '{}') };
    } catch {
      return { ...POR_DEFECTO };
    }
  }

  cambiar(clave: keyof ObjetivosKpi, valor: number): void {
    this.objetivos.update((o) => ({ ...o, [clave]: Number(valor) }));
  }

  restaurar(): void {
    this.objetivos.set({ ...POR_DEFECTO });
  }

  evaluar(f: FilaEscala): Chequeo[] {
    const o = this.objetivos();
    return [
      { nombre: '% Darse Cuenta', ok: Math.abs(f.dc - o.dcObjetivo) <= o.dcTolerancia, detalle: `${f.dc.toFixed(0)}% (objetivo ${o.dcObjetivo}±${o.dcTolerancia})` },
      { nombre: 'Duración', ok: f.rondas >= o.rondasMin && f.rondas <= o.rondasMax, detalle: `${f.rondas.toFixed(1)} rondas (${o.rondasMin}–${o.rondasMax})` },
      { nombre: 'Trabadas', ok: f.trabada <= o.trabadasMax, detalle: `${f.trabada.toFixed(1)}% (máx ${o.trabadasMax}%)` },
      { nombre: 'Crisis', ok: f.crisis <= o.crisisMax, detalle: `${f.crisis.toFixed(2)} por partida (máx ${o.crisisMax})` },
    ];
  }

  /** 0 = cumple todo, 1 = falla uno, 2+ = falla varios. */
  fallas(f: FilaEscala): number {
    return this.evaluar(f).filter((c) => !c.ok).length;
  }
}

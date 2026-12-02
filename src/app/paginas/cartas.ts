/* eslint-disable @typescript-eslint/no-explicit-any */
import { UpperCasePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ConfigStore } from '../core/config-store';
import { COLOR_FAMILIA, Capricho, Carta } from '../core/tipos';

const NOMBRE_FAMILIA: Record<string, string> = { ATENCION: 'Atención', HISTERIQUEO: 'Histeriqueo', EXCUSAS: 'Excusas', REALIDAD: 'Realidad' };
const NOMBRE_MANIA: Record<string, string> = {
  desinteres_selectivo: 'Desinterés Selectivo', montana_rusa: 'Montaña Rusa', idas_y_vueltas: 'Idas y Vueltas',
  peaje_validacion: 'Peaje de Validación', recaida: 'Recaída', premio_consuelo: 'Premio Consuelo',
  cotizacion_alta: 'Cotización Alta', fobia_compromiso: 'Fobia al Compromiso',
};

import { Ayuda } from '../shared/ayuda';
@Component({
  selector: 'app-cartas',
  template: `
    <h1 class="titulo-pagina">Cartas del GDD</h1>
    <p class="subtitulo">Las cartas que usa el simulador (simulador-python/data/cartas_v1_3.json), según el reglamento vigente:
      reglas/Migajeros_GDD.md, revisión 1.7. Mazo fijo de 72 cartas comunes + 8 Conquistas: es el mismo en 3, 4, 5 y 6 jugadores.</p>

    <div class="mt-6 flex flex-wrap gap-2">
      @for (f of familias; track f) {
        <button class="chip border px-3 py-1 text-sm" [style.borderColor]="color[f]"
                [style.background]="filtro() === f ? color[f] : 'white'" [style.color]="filtro() === f ? 'white' : '#232323'"
                (click)="filtro.set(filtro() === f ? null : f)">{{ nombreFamilia[f] }} · {{ contar(f) }}</button>
      }
      <button class="chip border border-stone-300 bg-white px-3 py-1 text-sm" [class.font-bold]="!filtro()" (click)="filtro.set(null)">Todas · {{ total() }}</button>
    </div>

    <div class="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      @for (c of visibles(); track c.id + (c.sub ?? '')) {
        <article class="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div class="flex items-center justify-between px-3 py-1.5 text-xs font-bold tracking-wide text-white"
               [style.background]="c.etiquetas.includes('SENAL') ? '#B82025' : color[c.familia]">
            <span>{{ nombreFamilia[c.familia] | uppercase }}</span><span>× {{ c.copias }}</span>
          </div>
          <div class="p-3">
            <h3 class="font-semibold leading-tight">@if (c.icono) {<span class="mr-1">{{ c.icono }}</span>}{{ c.nombre }}</h3>
            @if (c.subtitulo) { <div class="text-xs font-semibold text-turquesa">{{ c.subtitulo }}</div> }
            <div class="mt-2 flex flex-wrap gap-1">
              @for (e of c.etiquetas; track e) { <span class="chip bg-stone-100 text-stone-600">{{ e === 'SENAL' ? 'SEÑAL' : e }}</span> }
              @if (c.reaccion) { <span class="chip bg-mostaza/15 text-mostaza">⚡ Reacción</span> }
            </div>
            @if (c.regla) {
              <p class="mt-2 text-sm leading-snug text-stone-700">{{ c.regla }}</p>
            }
            @if (c.frase) {
              <p class="mt-2 text-xs italic text-stone-500">“{{ c.frase }}”</p>
            }
            @if (c.efecto) {
              <div class="mt-2 text-[11px] text-turquesa">Efecto declarado en datos: {{ ops(c.efecto) }}</div>
            }
          </div>
        </article>
      }
    </div>

    <h2 class="mt-10 text-xl font-bold text-bordo">Conquistas<app-ayuda texto="Las estrellas son la dificultad medida con simulación: cuántas Migajas de Caprichos se cobran por turno. ★ = la más fácil." /></h2>
    <div class="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      @for (q of store.datos()?.conquistas ?? []; track q.id) {
        <article class="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          <div class="flex items-start justify-between gap-2">
            <h3 class="font-semibold leading-tight">{{ q.nombre }}</h3>
            <span class="chip shrink-0 bg-alerta/25 text-carbon" title="Dificultad">{{ '★'.repeat(q.dificultad_medida ?? q.dificultad) }}</span>
            @if (q.meta_por_escala; as mt) {
              <span class="chip shrink-0 bg-bordo/10 text-bordo" title="Meta del Rey impresa en la Conquista (v1.7) para 3 · 4 · 5 · 6 jugadores. No se usa en «Amor Fugaz» (meta 22).">👑 {{ mt['3'] }} · {{ mt['4'] }} · {{ mt['5'] }} · {{ mt['6'] }}</span>
            } @else if (q.modificador_meta; as mm) {
              <span class="chip shrink-0 bg-bordo/10 text-bordo" title="Modificador de meta (v1.6): se suma a la meta del Rey. En 6J va el segundo número.">👑 {{ signo(mm['4']) }} · 6J {{ signo(mm['6']) }}</span>
            }
          </div>
          <ol class="mt-3 space-y-1.5 text-sm">
            @for (cap of q.caprichos; track $index) {
              <li class="flex justify-between gap-2"><span class="text-stone-600">{{ textoCapricho(cap) }}</span><b class="shrink-0 text-bordo">{{ cap.paga }} 🍞</b></li>
            }
          </ol>
          <div class="mt-3 rounded-lg bg-crema p-2 text-xs"><b>Manía:</b> {{ mania[q.mania] ?? q.mania }}</div>
          @if (q.medicion) {
            <p class="mt-2 text-xs text-stone-500">Dificultad medida {{ q.dificultad_medida }}/5 ·
              {{ q.medicion.migajas_capricho_por_turno }} Migajas de Caprichos por turno · {{ q.medicion.rondas }} rondas · DC {{ q.medicion.dc }}%</p>
          }
        </article>
      }
    </div>
  `,
  imports: [UpperCasePipe, Ayuda],
})
export class CartasPagina {
  protected readonly store = inject(ConfigStore);
  protected readonly color = COLOR_FAMILIA;
  protected readonly nombreFamilia = NOMBRE_FAMILIA;
  protected readonly mania = NOMBRE_MANIA;
  protected signo(n: number | undefined): string { return !n ? '±0' : n > 0 ? '+' + n : '−' + Math.abs(n); }
  protected readonly familias = Object.keys(NOMBRE_FAMILIA);
  protected readonly filtro = signal<string | null>(null);
  protected readonly cartas = computed<Carta[]>(() => this.store.datos()?.cartas ?? []);

  ops(efecto: unknown[]): string {
    const nombres = (lista: unknown[]): string[] => lista.flatMap((o: any) => [o.op, ...(o.efecto ? nombres(o.efecto) : [])]);
    return nombres(efecto).join(' · ');
  }
  protected readonly visibles = computed(() => this.cartas().filter((c) => !this.filtro() || c.familia === this.filtro()));
  protected readonly total = computed(() => this.cartas().reduce((a, c) => a + c.copias, 0));

  contar(f: string): number {
    return this.cartas().filter((c) => c.familia === f).reduce((a, c) => a + c.copias, 0);
  }

  textoCapricho(cap: Capricho): string {
    const nombres: Record<string, string> = { ATENCION: 'Atención', HISTERIQUEO: 'Histeriqueo', EXCUSAS: 'Excusa' };
    const partes = Object.entries(cap.pide).map(([req, n]) => `${n} ${req.split('|').map((r) => nombres[r] ?? r).join(' o ')}`);
    let t = partes.join(' + ');
    if (cap.distintas || cap.distintas_en) t += ' (distintas)';
    if (cap.incluye_etiqueta) t += ` (1 ${cap.incluye_etiqueta.join('/')})`;
    return t;
  }
}

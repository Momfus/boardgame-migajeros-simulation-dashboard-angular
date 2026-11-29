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

@Component({
  selector: 'app-cartas',
  template: `
    <h1 class="titulo-pagina">Cartas del GDD</h1>
    <p class="subtitulo">Referencia de las cartas que usa el simulador (simulador-python/data). v1.1: GDD original
      (Migajeros_Paquete_Prompts_Google_Flow.md, no se modifica). v1.2 y v1.3: Migajeros_GDD_v1-2.md (revisión 1.3), mazo fijo de 72 en toda escala.</p>

    <div class="mt-6 flex flex-wrap items-center gap-2">
      <span class="text-sm font-semibold text-stone-600">Reglamento:</span>
      @for (v of versiones; track v.id) {
        <button class="chip border px-3 py-1 text-sm" [class.font-bold]="version() === v.id"
                [class]="version() === v.id ? 'border-bordo bg-bordo text-white' : 'border-stone-300 bg-white'"
                [disabled]="!hayVersion(v.id)" (click)="version.set(v.id)">{{ v.texto }}</button>
      }
    </div>

    <div class="mt-3 flex flex-wrap gap-2">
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
            <span>{{ nombreFamilia[c.familia] | uppercase }}</span><span>× {{ c.escala.length }}</span>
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
            @if (versionEf() === 'v1_1') {
              <div class="mt-2 text-xs text-stone-500">Copias por icono: {{ iconos(c) }}</div>
            } @else {
              <div class="mt-2 text-xs text-stone-500">Entra en 3, 4, 5 y 6 jugadores</div>
            }
          </div>
        </article>
      }
    </div>

    <h2 class="mt-10 text-xl font-bold text-bordo">Conquistas</h2>
    <div class="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      @for (q of store.datos()?.conquistas ?? []; track q.id) {
        <article class="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm">
          <div class="flex items-start justify-between gap-2">
            <h3 class="font-semibold leading-tight">{{ q.nombre }}</h3>
            <span class="chip shrink-0 bg-alerta/25 text-carbon" title="Dificultad">{{ '★'.repeat(q.dificultad_medida ?? q.dificultad) }}</span>
          </div>
          <ol class="mt-3 space-y-1.5 text-sm">
            @for (cap of q.caprichos; track $index) {
              <li class="flex justify-between gap-2"><span class="text-stone-600">{{ textoCapricho(cap) }}</span><b class="shrink-0 text-bordo">{{ cap.paga }} 🍞</b></li>
            }
          </ol>
          <div class="mt-3 rounded-lg bg-crema p-2 text-xs"><b>Manía:</b> {{ mania[q.mania] ?? q.mania }}</div>
          @if (q.medicion) {
            <p class="mt-2 text-xs text-stone-500">Dificultad medida {{ q.dificultad_medida }}/5 (v1.1 impresa: {{ q.dificultad }}/5) ·
              {{ q.medicion.migajas_capricho_por_turno }} Migajas de Caprichos por turno · {{ q.medicion.rondas }} rondas · DC {{ q.medicion.dc }}%</p>
          }
        </article>
      }
    </div>
  `,
  imports: [UpperCasePipe],
})
export class CartasPagina {
  protected readonly store = inject(ConfigStore);
  protected readonly color = COLOR_FAMILIA;
  protected readonly nombreFamilia = NOMBRE_FAMILIA;
  protected readonly mania = NOMBRE_MANIA;
  protected readonly familias = Object.keys(NOMBRE_FAMILIA);
  protected readonly filtro = signal<string | null>(null);
  protected readonly versiones = [{ id: 'v1_3', texto: 'v1.3 (oficial)' }, { id: 'v1_2', texto: 'v1.2' }, { id: 'v1_1', texto: 'v1.1' }];
  protected readonly version = signal<string>('v1_3');
  protected readonly versionEf = computed(() => (this.hayVersion(this.version()) ? this.version() : 'v1_1'));
  protected readonly cartas = computed(() => this.listaDe(this.versionEf()));

  private listaDe(v: string): Carta[] {
    const d = this.store.datos();
    if (v === 'v1_3') return d?.cartas_v1_3 ?? [];
    if (v === 'v1_2') return d?.cartas_v1_2 ?? [];
    return d?.cartas ?? [];
  }

  hayVersion(v: string): boolean {
    return v === 'v1_1' || this.listaDe(v).length > 0;
  }

  ops(efecto: unknown[]): string {
    const nombres = (lista: unknown[]): string[] => lista.flatMap((o: any) => [o.op, ...(o.efecto ? nombres(o.efecto) : [])]);
    return nombres(efecto).join(' · ');
  }
  protected readonly visibles = computed(() => this.cartas().filter((c) => !this.filtro() || c.familia === this.filtro()));
  protected readonly total = computed(() => this.cartas().reduce((a, c) => a + c.escala.length, 0));

  contar(f: string): number {
    return this.cartas().filter((c) => c.familia === f).reduce((a, c) => a + c.escala.length, 0);
  }

  iconos(c: Carta): string {
    const cuenta: Record<number, number> = {};
    c.escala.forEach((n) => (cuenta[n] = (cuenta[n] ?? 0) + 1));
    return Object.entries(cuenta).map(([n, k]) => `${k}× ${n === '6' ? '6' : n + '+'}`).join(', ');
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

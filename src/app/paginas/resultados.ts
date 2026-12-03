/* eslint-disable @typescript-eslint/no-explicit-any */
import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ChartConfiguration } from 'chart.js';
import { NOMBRES_CONQUISTA } from '../core/campos';
import { KpiStore, ObjetivosKpi } from '../core/kpis';
import { ResultadosStore } from '../core/resultados-store';
import { COLOR_J, FilaEscala, SEGUNDOS_POR_TURNO, minutosEstimados } from '../core/tipos';
import { Grafico } from '../shared/grafico';

type Metrica = keyof Pick<FilaEscala, 'dc' | 'rey' | 'trabada' | 'rondas' | 'crisis' | 'caprichos' | 'rf_accion' | 'dc_intervencion' | 'reacciones' | 'tratos'
  | 'promesas' | 'promesas_cumplidas' | 'promesas_rotas' | 'amigo_libre' | 'compras_mercado' | 'releer'>;

/** v1.5: métricas que las corridas viejas no traen. Solo se muestran si alguna fila del resumen las tiene. */
const METRICAS_OPCIONALES: { clave: Metrica; texto: string; pct: boolean; corto: string }[] = [
  { clave: 'promesas', texto: '🤞 Promesas por partida', pct: false, corto: '🤞 Promesas' },
  { clave: 'promesas_cumplidas', texto: '💌 Promesas cumplidas por partida', pct: false, corto: '💌 Cumplidas' },
  { clave: 'promesas_rotas', texto: '💔 Promesas rotas por partida', pct: false, corto: '💔 Rotas' },
  { clave: 'amigo_libre', texto: '🫂 «¡Date Cuenta!» sin gastar acción por partida (v1.7)', pct: false, corto: '🫂 Amigo libre' },
  { clave: 'compras_mercado', texto: '🛒 Compras al Mercado por partida', pct: false, corto: '🛒 Mercado' },
  { clave: 'releer', texto: '📜 Releer el Chat por partida', pct: false, corto: '📜 Releer' },
];

const METRICAS: { clave: Metrica; texto: string; pct: boolean }[] = [
  { clave: 'dc', texto: '% victorias por Darse Cuenta', pct: true },
  { clave: 'rey', texto: '% victorias por Rey (Migajas)', pct: true },
  { clave: 'trabada', texto: '% partidas trabadas', pct: true },
  { clave: 'rondas', texto: 'Rondas promedio', pct: false },
  { clave: 'crisis', texto: 'Crisis por partida', pct: false },
  { clave: 'caprichos', texto: 'Caprichos por partida', pct: false },
  { clave: 'rf_accion', texto: 'Red Flags jugadas como acción', pct: false },
  { clave: 'dc_intervencion', texto: '«¡Date Cuenta!» por partida', pct: false },
  { clave: 'reacciones', texto: 'Reacciones con Excusas', pct: false },
  { clave: 'tratos', texto: 'Tratos por partida', pct: false },
];

import { Ayuda, PalomaGuia } from '../shared/ayuda';
@Component({
  selector: 'app-resultados',
  imports: [Grafico, FormsModule, DecimalPipe, RouterLink, Ayuda, PalomaGuia],
  template: `
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="titulo-pagina">Resultados y KPIs</h1>
        @if (r.resumen(); as res) {
          <p class="subtitulo">Última corrida: {{ fecha(res.fecha) }} · {{ res.total_partidas.toLocaleString('es-AR') }} partidas ·
            {{ res.parametros.partidas }} por escala · semilla {{ res.parametros.semilla }}</p>
        }
      </div>
      <div class="flex gap-2">
        <a class="btn-secundario" href="/reporte" target="_blank">Reporte HTML</a>
        <button class="btn-secundario" (click)="r.cargar()">↻ Actualizar</button>
      </div>
    </div>

    @if (r.error() && !r.resumen()) {
      <div class="tarjeta mt-6 text-stone-600">{{ r.error() }} <a routerLink="/ejecutar" class="font-semibold text-bordo underline">Ir a Ejecutar</a></div>
    }

    <app-paloma-guia [compacta]="true" avatar="lectora" titulo="La Paloma de Terapia dice:"
      [consejos]="['Mirá primero el semáforo: verde es una mesa sana para esa cantidad de jugadores.', 'Si un color no te convence, pasá el mouse por la casilla: te dice qué KPI falla.', 'Los bots son una aproximación: comparan variantes, no predicen una mesa real.']" />

    @if (r.resumen(); as res) {
      <!-- Objetivos -->
      <section class="tarjeta mt-6">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-lg font-semibold">🎯 Objetivos de diseño (KPIs)<app-ayuda texto="Qué es una partida sana para vos. Por defecto: ~30% de victorias por Darse Cuenta (±tolerancia), duración entre las rondas mínima y máxima, casi sin trabadas y pocas Crisis." /></h2>
          <button class="text-xs text-stone-500 hover:underline" (click)="kpi.restaurar()">Restaurar valores</button>
        </div>
        <p class="text-sm text-stone-500">Definí qué es una partida "sana". El semáforo de abajo se recalcula al instante.</p>
        <div class="mt-4 grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
          @for (o of camposObjetivo; track o.clave) {
            <label class="rounded-xl border border-stone-200 p-3">
              <span class="block text-xs text-stone-500">{{ o.texto }}</span>
              <input type="number" class="entrada mt-1 text-right font-semibold" [step]="o.paso"
                     [ngModel]="kpi.objetivos()[o.clave]" (ngModelChange)="kpi.cambiar(o.clave, $event)">
            </label>
          }
        </div>
      </section>

      <!-- Semáforo -->
      <section class="tarjeta mt-6 overflow-x-auto">
        <h2 class="text-lg font-semibold">🚦 Semáforo por variante y escala<app-ayuda texto="Cada casilla es una variante en una cantidad de jugadores. Verde: cumple todos los KPIs. Amarillo: falla uno. Rojo: falla dos o más." /></h2>
        <p class="text-sm text-stone-500">Verde: cumple todos los KPIs · Amarillo: falla uno · Rojo: falla dos o más. Pasá el mouse para ver el detalle.</p>
        <table class="mt-4 w-full min-w-[520px] text-sm">
          <thead><tr class="text-left text-xs text-stone-500">
            <th class="py-2 font-medium">Variante</th>
            @for (n of r.jugadores(); track n) { <th class="py-2 text-center font-medium">{{ n }} jugadores</th> }
            <th class="py-2 text-center font-medium">Puntaje</th>
          </tr></thead>
          <tbody>
            @for (fila of ranking(); track fila.variante) {
              <tr class="border-t border-stone-100">
                <td class="py-2 pr-3">
                  <div class="font-semibold">{{ fila.variante }}</div>
                  <div class="text-xs text-stone-500">{{ res.variantes[fila.variante] }}</div>
                </td>
                @for (c of fila.celdas; track c.n) {
                  <td class="py-2 text-center">
                    @if (c.fila; as f) {
                      <span class="inline-flex min-w-16 flex-col items-center rounded-lg px-2 py-1 text-xs font-semibold" [class]="claseSemaforo(c.fallas)"
                            [title]="detalle(f)">
                        {{ f.dc | number: '1.0-0' }}% DC
                        <span class="font-normal opacity-80">{{ f.rondas | number: '1.0-1' }} rondas</span>
                      </span>
                    } @else { <span class="text-stone-300">—</span> }
                  </td>
                }
                <td class="py-2 text-center font-bold tabular-nums">{{ fila.puntaje }}/{{ fila.celdas.length }}</td>
              </tr>
            }
          </tbody>
        </table>
      </section>

      <!-- Comparación de variantes -->
      <section class="tarjeta mt-6">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <h2 class="text-lg font-semibold">📊 Comparar variantes<app-ayuda texto="Elegí una métrica y mirala lado a lado para todas las variantes y escalas." /></h2>
          <select class="entrada w-auto" [ngModel]="metrica()" (ngModelChange)="metrica.set($event)">
            @for (m of metricasDisponibles(); track m.clave) { <option [value]="m.clave">{{ m.texto }}</option> }
          </select>
        </div>
        <div class="mt-4"><app-grafico [config]="grafComparar()" [alto]="340" /></div>
      </section>

      <!-- Ritmo: duración estimada -->
      <section class="tarjeta mt-6">
        <h2 class="text-lg font-semibold">⏱ Ritmo: duración estimada (min)<app-ayuda texto="Minutos estimados por partida según la cantidad de turnos (38 segundos por turno). La línea marca los 30 minutos: el techo para un party game de negociación. La preparación y la explicación no cuentan." /></h2>
        <p class="text-sm text-stone-500">Por variante y cantidad de jugadores. La línea punteada marca el techo de 30 minutos.
          @if (!traeMinutos()) { <span class="text-amber-700">Corrida vieja: sin el campo «minutos», se estima con turnos × {{ segundosTurno }} s.</span> }</p>
        <div class="mt-4"><app-grafico [config]="grafRitmo()" [alto]="300" /></div>
      </section>

      <!-- Detalle de una variante -->
      <div class="mt-8 flex flex-wrap items-center gap-3">
        <h2 class="text-lg font-semibold">🔎 Detalle de</h2>
        <select class="entrada w-auto font-semibold" [ngModel]="varianteDetalle()" (ngModelChange)="detalleSel.set($event)">
          @for (v of r.variantes(); track v) { <option [value]="v">{{ v }}</option> }
        </select>
      </div>
      <div class="mt-4 grid gap-6 lg:grid-cols-2">
        <section class="tarjeta"><h3 class="font-semibold">Cómo se gana según los jugadores</h3>
          <app-grafico [config]="grafTipos()" [alto]="280" /></section>
        <section class="tarjeta"><h3 class="font-semibold">% de victorias por perfil de bot<app-ayuda texto="Qué estilo de juego gana más. Si un perfil arrasa, hay una estrategia dominante." /></h3>
          <p class="text-xs text-stone-500">La línea marca lo esperable para un jugador promedio en 4J (25%).</p>
          <app-grafico [config]="grafPerfiles()" [alto]="262" /></section>
        <section class="tarjeta"><h3 class="font-semibold">Según la Conquista<app-ayuda texto="Cada Conquista tiene su carácter: algunas favorecen al Rey y otras a Darse Cuenta. El 30/70 se busca en promedio." /></h3>
          <app-grafico [config]="grafConquistas()" [alto]="300" /></section>
        <section class="tarjeta"><h3 class="font-semibold">Ventaja por asiento (orden de turno)<app-ayuda texto="% de victorias según el orden de turno. Lo justo es 1 / cantidad de jugadores (25% en 4J). Si J1 gana mucho más, las Migajas por asiento no compensan." /></h3>
          <app-grafico [config]="grafAsientos()" [alto]="300" /></section>
      </div>

      <!-- Tabla completa -->
      <section class="tarjeta mt-6 overflow-x-auto">
        <h2 class="text-lg font-semibold">Tabla completa<app-ayuda texto="Promedios por partida de cada variante y escala. Trabada = nadie ganó antes del límite de rondas del simulador." lado="arriba" /></h2>
        <table class="mt-3 w-full min-w-[900px] text-sm tabular-nums">
          <thead><tr class="border-b border-stone-200 text-xs text-stone-500">
            <th class="py-2 text-left">Variante</th><th>J</th><th>% Rey</th><th>% DC</th><th>% Trabada</th><th>Rondas</th>
            <th>Caprichos</th><th>Crisis</th><th>RF acción</th><th>¡Date Cuenta!</th><th>Reacciones</th><th>Tratos</th>
            @for (o of opcionales(); track o.clave) { <th>{{ o.corto }}</th> }
          </tr></thead>
          <tbody>
            @for (f of res.escalas; track f.variante + f.jugadores) {
              <tr class="border-b border-stone-100 text-center hover:bg-stone-50">
                <td class="py-1.5 text-left font-medium">{{ f.variante }}</td><td>{{ f.jugadores }}</td>
                <td>{{ f.rey | number: '1.1-1' }}</td>
                <td class="font-semibold" [class.text-rojo]="!kpiDc(f)" [class.text-turquesa]="kpiDc(f)">{{ f.dc | number: '1.1-1' }}</td>
                <td>{{ f.trabada | number: '1.1-1' }}</td><td>{{ f.rondas | number: '1.1-1' }}</td>
                <td>{{ f.caprichos | number: '1.1-1' }}</td><td>{{ f.crisis | number: '1.2-2' }}</td>
                <td>{{ f.rf_accion | number: '1.1-1' }}</td><td>{{ f.dc_intervencion | number: '1.1-1' }}</td>
                <td>{{ f.reacciones | number: '1.1-1' }}</td><td>{{ f.tratos | number: '1.1-1' }}</td>
                @for (o of opcionales(); track o.clave) {
                  <td [class.text-turquesa]="o.clave === 'promesas_cumplidas'" [class.text-rojo]="o.clave === 'promesas_rotas'">
                    @if (f[o.clave] != null) { {{ f[o.clave] | number: '1.2-2' }} } @else { <span class="text-stone-300">—</span> }</td>
                }
              </tr>
            }
          </tbody>
        </table>
      </section>
    }
  `,
})
export class ResultadosPagina {
  protected readonly r = inject(ResultadosStore);
  protected readonly kpi = inject(KpiStore);
  /** Columnas v1.5 (promesas) presentes en el resumen; vacío si la corrida es vieja. */
  protected readonly opcionales = computed(() => {
    const escalas = this.r.resumen()?.escalas ?? [];
    return METRICAS_OPCIONALES.filter((m) => escalas.some((e) => typeof e[m.clave] === 'number'));
  });
  protected readonly metricasDisponibles = computed(() => [...METRICAS, ...this.opcionales()]);
  protected readonly metrica = signal<Metrica>('dc');
  protected readonly detalleSel = signal<string | null>(null);

  protected readonly camposObjetivo: { clave: keyof ObjetivosKpi; texto: string; paso: number }[] = [
    { clave: 'dcObjetivo', texto: '% Darse Cuenta objetivo', paso: 1 },
    { clave: 'dcTolerancia', texto: 'Tolerancia ± puntos', paso: 1 },
    { clave: 'rondasMin', texto: 'Rondas mínimas', paso: 1 },
    { clave: 'rondasMax', texto: 'Rondas máximas', paso: 1 },
    { clave: 'trabadasMax', texto: '% trabadas máximo', paso: 0.5 },
    { clave: 'crisisMax', texto: 'Crisis máximas', paso: 0.1 },
  ];

  constructor() {
    if (!this.r.resumen()) void this.r.cargar();
  }

  protected readonly varianteDetalle = computed(() => {
    const vs = this.r.variantes();
    const s = this.detalleSel();
    return s && vs.includes(s) ? s : (vs[0] ?? '');
  });

  private fila(v: string, n: number): FilaEscala | undefined {
    return this.r.resumen()?.escalas.find((e) => e.variante === v && e.jugadores === n);
  }

  protected readonly ranking = computed(() => {
    this.kpi.objetivos();
    return this.r.variantes()
      .map((variante) => {
        const celdas = this.r.jugadores().map((n) => {
          const f = this.fila(variante, n);
          return { n, fila: f, fallas: f ? this.kpi.fallas(f) : 9 };
        });
        return { variante, celdas, puntaje: celdas.filter((c) => c.fallas === 0).length, total: celdas.reduce((a, c) => a + c.fallas, 0) };
      })
      .sort((a, b) => b.puntaje - a.puntaje || a.total - b.total);
  });

  claseSemaforo(fallas: number): string {
    return fallas === 0 ? 'bg-green-100 text-green-800' : fallas === 1 ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800';
  }

  detalle(f: FilaEscala): string {
    return this.kpi.evaluar(f).map((c) => `${c.ok ? '✓' : '✗'} ${c.nombre}: ${c.detalle}`).join('\n');
  }

  kpiDc(f: FilaEscala): boolean {
    const o = this.kpi.objetivos();
    return Math.abs(f.dc - o.dcObjetivo) <= o.dcTolerancia;
  }

  fecha(iso: string): string {
    return new Date(iso).toLocaleString('es-AR', { dateStyle: 'medium', timeStyle: 'short' });
  }

  private ejeY(pct: boolean, max?: number): any {
    return { beginAtZero: true, max, grid: { color: '#f0ebe4' }, ticks: { callback: (v: any) => (pct ? `${v}%` : v) } };
  }

  protected readonly grafComparar = computed<ChartConfiguration>(() => {
    const m = this.metricasDisponibles().find((x) => x.clave === this.metrica()) ?? METRICAS[0];
    const vs = this.r.variantes();
    const o = this.kpi.objetivos();
    const objetivo = m.clave === 'dc' ? o.dcObjetivo : m.clave === 'rondas' ? o.rondasMax : m.clave === 'trabada' ? o.trabadasMax : m.clave === 'crisis' ? o.crisisMax : null;
    return {
      type: 'bar',
      data: {
        labels: vs,
        datasets: this.r.jugadores().map((n) => ({
          label: `${n} jugadores`,
          data: vs.map((v) => this.fila(v, n)?.[m.clave] ?? 0),
          backgroundColor: COLOR_J[n],
          borderRadius: 4,
        })),
      },
      options: {
        scales: { y: this.ejeY(m.pct, m.pct ? 100 : undefined), x: { grid: { display: false } } },
        plugins: {
          lineaObjetivo: objetivo == null ? {} : { valor: objetivo, texto: m.clave === 'dc' ? `objetivo ${objetivo}%` : `máximo ${objetivo}` },
          tooltip: { callbacks: { label: (c: any) => `${c.dataset.label}: ${c.parsed.y.toFixed(1)}${m.pct ? '%' : ''}` } },
        },
      } as any,
    };
  });

  protected readonly segundosTurno = SEGUNDOS_POR_TURNO;
  /** true si alguna fila del resumen trae `minutos` (corridas v1.6). */
  protected readonly traeMinutos = computed(() => (this.r.resumen()?.escalas ?? []).some((e) => typeof e.minutos === 'number'));

  protected readonly grafRitmo = computed<ChartConfiguration>(() => {
    const vs = this.r.variantes();
    return {
      type: 'bar',
      data: {
        labels: vs,
        datasets: this.r.jugadores().map((n) => ({
          label: `${n} jugadores`,
          data: vs.map((v) => minutosEstimados(this.fila(v, n))) as any,
          backgroundColor: COLOR_J[n],
          borderRadius: 4,
        })),
      },
      options: {
        scales: { y: { ...this.ejeY(false), suggestedMax: 35, title: { display: true, text: 'minutos' } }, x: { grid: { display: false } } },
        plugins: {
          lineaObjetivo: { valor: 30, texto: 'techo 30 min' },
          tooltip: { callbacks: { label: (c: any) => (c.parsed.y == null ? `${c.dataset.label}: sin dato` : `${c.dataset.label}: ~${c.parsed.y.toFixed(0)} min`) } },
        },
      } as any,
    };
  });

  protected readonly grafTipos = computed<ChartConfiguration>(() => {
    const v = this.varianteDetalle();
    const js = this.r.jugadores();
    const serie = (clave: 'rey' | 'dc' | 'trabada', label: string, color: string) => ({
      label, backgroundColor: color, data: js.map((n) => this.fila(v, n)?.[clave] ?? 0), borderRadius: 3,
    });
    return {
      type: 'bar',
      data: { labels: js.map((n) => `${n}J`), datasets: [serie('rey', 'Rey (meta de Migajas)', '#F4C430'), serie('dc', 'Darse Cuenta', '#2E6F5E'), serie('trabada', 'Trabada', '#a8a29e')] },
      options: {
        scales: { x: { stacked: true, grid: { display: false } }, y: { ...this.ejeY(true, 100), stacked: true } },
        plugins: { lineaObjetivo: { valor: this.kpi.objetivos().dcObjetivo, texto: 'objetivo DC' } },
      } as any,
    };
  });

  protected readonly grafPerfiles = computed<ChartConfiguration>(() => {
    const v = this.varianteDetalle();
    const datos = this.r.resumen()?.perfiles.filter((p) => p.variante === v) ?? [];
    const perfiles = [...new Set(datos.map((p) => p.perfil))].sort();
    return {
      type: 'bar',
      data: {
        labels: perfiles,
        datasets: this.r.jugadores().map((n) => ({
          label: `${n}J`, backgroundColor: COLOR_J[n], borderRadius: 3,
          data: perfiles.map((p) => datos.find((d) => d.perfil === p && d.jugadores === n)?.pct ?? 0),
        })),
      },
      options: { scales: { y: this.ejeY(true), x: { grid: { display: false } } }, plugins: { lineaObjetivo: { valor: 25, texto: 'promedio 4J' } } } as any,
    };
  });

  protected readonly grafConquistas = computed<ChartConfiguration>(() => {
    const v = this.varianteDetalle();
    const datos = this.r.resumen()?.conquistas.filter((c) => c.variante === v) ?? [];
    const ids = [...new Set(datos.map((c) => c.conquista))];
    const agg = ids.map((id) => {
      const fs = datos.filter((d) => d.conquista === id);
      const tot = fs.reduce((a, f) => a + f.partidas, 0) || 1;
      return { id, dc: fs.reduce((a, f) => a + f.dc * f.partidas, 0) / tot, rondas: fs.reduce((a, f) => a + f.rondas * f.partidas, 0) / tot };
    }).sort((a, b) => b.dc - a.dc);
    return {
      type: 'bar',
      data: {
        labels: agg.map((a) => NOMBRES_CONQUISTA[a.id] ?? a.id),
        datasets: [
          { label: '% Darse Cuenta', data: agg.map((a) => a.dc), backgroundColor: '#2E6F5E', borderRadius: 3, xAxisID: 'x' },
          { label: 'Rondas', data: agg.map((a) => a.rondas), backgroundColor: '#E06A55', borderRadius: 3, xAxisID: 'x2' },
        ],
      },
      options: {
        indexAxis: 'y',
        scales: {
          x: { position: 'bottom', beginAtZero: true, ticks: { callback: (x: any) => `${x}%` } },
          x2: { position: 'top', beginAtZero: true, grid: { display: false } },
          y: { grid: { display: false } },
        },
      } as any,
    };
  });

  protected readonly grafAsientos = computed<ChartConfiguration>(() => {
    const v = this.varianteDetalle();
    const datos = this.r.resumen()?.asientos.filter((a) => a.variante === v) ?? [];
    const max = Math.max(0, ...datos.map((d) => d.asiento));
    const asientos = Array.from({ length: max }, (_, i) => i + 1);
    return {
      type: 'bar',
      data: {
        labels: asientos.map((a) => `J${a}`),
        datasets: this.r.jugadores().map((n) => ({
          label: `${n}J`, backgroundColor: COLOR_J[n], borderRadius: 3,
          data: asientos.map((a) => datos.find((d) => d.asiento === a && d.jugadores === n)?.pct ?? 0),
        })),
      },
      options: { scales: { y: this.ejeY(true), x: { grid: { display: false } } } } as any,
    };
  });
}

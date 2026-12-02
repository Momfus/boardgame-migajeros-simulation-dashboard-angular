import { DecimalPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ConfigStore } from '../core/config-store';
import { KpiStore } from '../core/kpis';
import { ResultadosStore } from '../core/resultados-store';
import { minutosEstimados } from '../core/tipos';

import { Ayuda, PalomaGuia } from '../shared/ayuda';
import { Paloma } from '../shared/paloma';
@Component({
  selector: 'app-inicio',
  imports: [RouterLink, DecimalPipe, Paloma, PalomaGuia, Ayuda],
  template: `
    <section class="relative overflow-hidden rounded-3xl bg-bordo p-8 text-crema shadow-lg xl:pr-60">
      <div class="pointer-events-none absolute right-2 -bottom-4 hidden xl:block"><app-paloma avatar="reina" [tam]="200" [animado]="true" /></div>
      <div class="text-sm font-semibold tracking-widest text-alerta uppercase">Una paloma. Una corona. Migajas para todos.</div>
      <h1 class="mt-2 text-3xl font-extrabold md:text-4xl">Laboratorio de reglas de Migajeros</h1>
      <p class="relative mt-3 max-w-2xl text-crema/80">Probá variantes de reglas con miles de partidas simuladas antes de imprimir el prototipo.
        Python juega las partidas; este tablero te deja cambiar reglas y ver qué pasa en mesas de 3 a 6 jugadores.</p>
      <div class="relative mt-6 flex flex-wrap gap-3">
        <a routerLink="/ejecutar" class="btn bg-alerta text-carbon hover:bg-alerta/90">▶ Correr simulación</a>
        <a routerLink="/variantes" class="btn border border-crema/40 text-crema hover:bg-crema/10">🧪 Crear variante</a>
        <a routerLink="/tutorial" class="btn border border-crema/40 text-crema hover:bg-crema/10">🧭 ¿Primera vez? Tutorial</a>
      </div>
    </section>

    <app-paloma-guia [consejos]="consejos" />

    @if (ultima(); as u) {
      <h2 class="mt-8 text-lg font-semibold">Última corrida · {{ u.variante }}</h2>
      <div class="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div class="tarjeta"><div class="text-sm text-stone-500">Partidas simuladas<app-ayuda texto="Total de partidas que jugaron los bots en la última corrida (todas las escalas)." /></div>
          <div class="text-3xl font-bold tabular-nums">{{ u.total.toLocaleString('es-AR') }}</div></div>
        <div class="tarjeta"><div class="text-sm text-stone-500">Ganan por Darse Cuenta<app-ayuda texto="De cada 100 partidas, cuántas terminaron con alguien saliendo por Darse Cuenta. El objetivo de diseño es ~30%; el resto lo gana el Rey." /></div>
          <div class="text-3xl font-bold tabular-nums" [class.text-turquesa]="u.dcOk" [class.text-rojo]="!u.dcOk">{{ u.dc | number: '1.0-0' }}%</div>
          <div class="text-xs text-stone-400">objetivo {{ kpi.objetivos().dcObjetivo }}%</div></div>
        <div class="tarjeta"><div class="text-sm text-stone-500">Rondas promedio<app-ayuda texto="Vueltas completas a la mesa hasta que alguien gana. Sirve para estimar la duración en mesa." /></div>
          <div class="text-3xl font-bold tabular-nums">{{ u.rondas | number: '1.1-1' }}</div></div>
        <div class="tarjeta"><div class="text-sm text-stone-500">Escalas que cumplen KPIs<app-ayuda texto="Cuántas de las mesas de 3, 4, 5 y 6 jugadores cumplen todos los objetivos definidos en Resultados (verde en el semáforo)." /></div>
          <div class="text-3xl font-bold tabular-nums">{{ u.verdes }}/{{ u.escalas }}</div></div>
        <div class="tarjeta"><div class="text-sm text-stone-500">Duración estimada<app-ayuda texto="Minutos por partida estimados por el simulador (turnos × 38 s), de la mesa más corta a la más larga entre 3 y 6 jugadores. El techo de diseño es 30 minutos; la preparación no cuenta." /></div>
          @if (u.minutos; as m) {
            <div class="text-3xl font-bold tabular-nums" [class.text-rojo]="m.max > 30">{{ m.min | number: '1.0-0' }}–{{ m.max | number: '1.0-0' }} <span class="text-base font-semibold">min</span></div>
            <div class="text-xs text-stone-400">de {{ m.jMin }} a {{ m.jMax }}J · techo 30 min</div>
          } @else { <div class="text-3xl font-bold text-stone-300">—</div> }</div>
      </div>
      <div class="mt-3 grid gap-3 sm:grid-cols-4">
        @for (f of u.filas; track f.jugadores) {
          <div class="rounded-xl border border-stone-200 bg-white p-3 text-sm">
            <div class="font-semibold">{{ f.jugadores }} jugadores</div>
            <div class="mt-1 flex h-2.5 overflow-hidden rounded-full">
              <div class="bg-alerta" [style.width.%]="f.rey"></div><div class="bg-turquesa" [style.width.%]="f.dc"></div><div class="bg-stone-300" [style.width.%]="f.trabada"></div>
            </div>
            <div class="mt-1 text-xs text-stone-500">Rey {{ f.rey | number: '1.0-0' }}% · DC {{ f.dc | number: '1.0-0' }}% · {{ f.rondas | number: '1.0-1' }} rondas</div>
          </div>
        }
      </div>
    }

    <h2 class="mt-10 text-lg font-semibold">Cómo se usa</h2>
    <div class="mt-3 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      @for (p of pasos; track p.titulo; let i = $index) {
        <a [routerLink]="p.ruta" class="tarjeta block transition hover:-translate-y-0.5 hover:shadow-md">
          <div class="flex size-8 items-center justify-center rounded-full bg-bordo text-sm font-bold text-crema">{{ i + 1 }}</div>
          <h3 class="mt-3 font-semibold">{{ p.titulo }}</h3>
          <p class="mt-1 text-sm text-stone-500">{{ p.texto }}</p>
        </a>
      }
    </div>

    <section class="tarjeta mt-8 text-sm">
      <h2 class="font-semibold">Estado</h2>
      <ul class="mt-2 space-y-1 text-stone-600">
        <li>Motor de Python: <b [class.text-turquesa]="store.online()" [class.text-rojo]="store.online() === false">{{ store.online() ? 'conectado' : store.online() === false ? 'desconectado' : 'buscando…' }}</b></li>
        <li>Variantes configuradas: <b>{{ store.nombresVariantes().length }}</b></li>
        <li>Reglas: reglamento v1.7 (v1_7_oficial, reglas/Migajeros_GDD.md revisión 1.7; modo introductorio v1_7_amor_fugaz; v1_6_anterior para comparar), mazo fijo de 72 cartas + 8 Conquistas; dudas y defaults en simulador-python/revisiones-migajeros.md</li>
      </ul>
    </section>
  `,
})
export class Inicio {
  protected readonly consejos = [
    '¡Hola! Soy el Rey de las Migajas. Si es tu primera vez, pasá por el Tutorial: en 2 minutos entendés todo el tablero.',
    'El mazo es siempre de 72 cartas. Para balancear 3 a 6 jugadores se tocan números: meta, Red Flags para salir y Migajas iniciales.',
    'Pasá el mouse por los signos ? para ver qué significa cada cosa.',
    'Querés jugar en vez de simular: andá a Jugar, elegí tu paloma y armá la mesa con personas o IA.',
  ];
  protected readonly store = inject(ConfigStore);
  protected readonly kpi = inject(KpiStore);
  private readonly r = inject(ResultadosStore);
  protected readonly pasos = [
    { titulo: 'Ajustá las reglas base', texto: 'Sliders para Migajas, Inversión, Crisis y Darse Cuenta por cantidad de jugadores.', ruta: '/reglas' },
    { titulo: 'Armá variantes', texto: 'Cambiá solo lo que querés probar y compará contra la base.', ruta: '/variantes' },
    { titulo: 'Corré la simulación', texto: 'Elegí variantes, jugadores y cantidad de partidas.', ruta: '/ejecutar' },
    { titulo: 'Mirá KPIs y gráficas', texto: 'Semáforo por escala, comparación y detalle por variante.', ruta: '/resultados' },
  ];

  constructor() {
    if (!this.r.resumen()) void this.r.cargar();
  }

  protected readonly ultima = computed(() => {
    const res = this.r.resumen();
    if (!res || !res.escalas.length) return null;
    const variante = ['v1_7_oficial', 'v1_6_oficial'].find((v) => res.variantes[v] !== undefined) ?? res.escalas[0].variante;
    const filas = res.escalas.filter((e) => e.variante === variante);
    const tot = filas.reduce((a, f) => a + f.partidas, 0) || 1;
    const dc = filas.reduce((a, f) => a + f.dc * f.partidas, 0) / tot;
    const o = this.kpi.objetivos();
    return {
      variante, filas, total: res.total_partidas, dc,
      dcOk: Math.abs(dc - o.dcObjetivo) <= o.dcTolerancia,
      rondas: filas.reduce((a, f) => a + f.rondas * f.partidas, 0) / tot,
      verdes: filas.filter((f) => this.kpi.fallas(f) === 0).length,
      escalas: filas.length,
      minutos: this.rangoMinutos(filas),
    };
  });

  /** Rango de minutos estimados entre las escalas (de 3 a 6J); null si la corrida no trae con qué estimarlo. */
  private rangoMinutos(filas: Parameters<typeof minutosEstimados>[0][]) {
    const ms = filas.map((f) => minutosEstimados(f)).filter((m): m is number => m != null);
    if (!ms.length) return null;
    const js = filas.map((f) => f!.jugadores);
    return { min: Math.min(...ms), max: Math.max(...ms), jMin: Math.min(...js), jMax: Math.max(...js) };
  }
}

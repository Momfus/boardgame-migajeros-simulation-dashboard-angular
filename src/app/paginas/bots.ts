import { Component, computed, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DESCRIPCION_PERFIL, MODOS_BOT } from '../core/campos';
import { ConfigStore } from '../core/config-store';
import { PerfilBot } from '../core/tipos';

interface Deslizador { clave: keyof PerfilBot; texto: string; ayuda: string; max: number; paso: number }

import { Ayuda } from '../shared/ayuda';
@Component({
  selector: 'app-bots',
  imports: [FormsModule, Ayuda],
  template: `
    <h1 class="titulo-pagina">Bots</h1>
    <p class="subtitulo">Los bots reemplazan a las personas en la simulación. Ajustá qué tipo de jugadores se sientan a la mesa y cómo juega cada uno.</p>

    @if (store.config(); as cfg) {
      <section class="tarjeta mt-6">
        <h2 class="text-lg font-semibold">Mezcla de la mesa<app-ayuda texto="Para cada asiento se sortea un perfil según estos pesos. Con 2 adaptativos y 1 de cada otro, el adaptativo sale 2 de cada 5 veces." /></h2>
        <p class="text-sm text-stone-500">Peso con el que se sortea el perfil de cada asiento. 0 = no participa.</p>
        <div class="mt-4 flex h-4 overflow-hidden rounded-full bg-stone-100">
          @for (p of reparto(); track p.nombre) {
            <div [style.width.%]="p.pct" [style.background]="p.color" [title]="p.nombre + ' ' + p.pct.toFixed(0) + '%'"></div>
          }
        </div>
        <div class="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          @for (p of reparto(); track p.nombre) {
            <div class="rounded-xl border border-stone-200 p-3">
              <div class="flex items-center justify-between">
                <span class="flex items-center gap-2 font-semibold capitalize"><span class="size-3 rounded-full" [style.background]="p.color"></span>{{ p.nombre }}</span>
                <span class="text-sm font-semibold tabular-nums text-stone-600">{{ p.pct.toFixed(0) }}%</span>
              </div>
              <p class="mt-1 text-xs text-stone-500">{{ descripcion[p.nombre] }}</p>
              <div class="mt-2 flex items-center gap-3">
                <input type="range" min="0" max="5" step="0.5" class="w-full" [ngModel]="p.peso" (ngModelChange)="peso(p.nombre, +$event)">
                <span class="w-8 text-right text-sm tabular-nums">{{ p.peso }}</span>
              </div>
            </div>
          }
        </div>
      </section>

      <section class="mt-6 grid gap-4 lg:grid-cols-2">
        @for (nombre of perfiles(); track nombre) {
          <div class="tarjeta">
            <div class="flex items-center justify-between gap-3">
              <h3 class="font-semibold capitalize">{{ nombre }}</h3>
              <select class="entrada w-auto" [ngModel]="cfg.simulacion.perfiles[nombre].modo" (ngModelChange)="param(nombre, 'modo', $event)">
                @for (m of modos; track m.valor) { <option [value]="m.valor">{{ m.texto }}</option> }
              </select>
            </div>
            <div class="mt-3 space-y-3">
              @for (d of deslizadores; track d.clave) {
                <label class="block">
                  <div class="flex justify-between text-sm"><span>{{ d.texto }}</span>
                    <span class="tabular-nums font-semibold">{{ cfg.simulacion.perfiles[nombre][d.clave] ?? '—' }}</span></div>
                  <input type="range" class="w-full" min="0" [max]="d.max" [step]="d.paso"
                         [ngModel]="cfg.simulacion.perfiles[nombre][d.clave] ?? 0" (ngModelChange)="param(nombre, d.clave, +$event)">
                  <span class="text-xs text-stone-500">{{ d.ayuda }}</span>
                </label>
              }
            </div>
          </div>
        }
      </section>
    }
  `,
})
export class BotsPagina {
  protected readonly store = inject(ConfigStore);
  protected readonly descripcion = DESCRIPCION_PERFIL;
  protected readonly modos = MODOS_BOT;
  private readonly colores: Record<string, string> = { codicioso: '#F4C430', salidor: '#2E6F5E', agresivo: '#B82025', adaptativo: '#E06A55', azar: '#a8a29e' };
  protected readonly deslizadores: Deslizador[] = [
    { clave: 'peso_capricho', texto: 'Interés en Caprichos', ayuda: 'Cuánto valora cobrar Migajas de la Conquista.', max: 2, paso: 0.1 },
    { clave: 'peso_ataque', texto: 'Agresividad', ayuda: 'Cuánto le gusta jugar cartas contra otros.', max: 2, paso: 0.1 },
    { clave: 'prob_reaccion', texto: 'Uso de Excusas', ayuda: 'Probabilidad de responder un ataque fuerte con una Excusa.', max: 1, paso: 0.05 },
    { clave: 'desconfianza', texto: 'Desconfianza', ayuda: 'Probabilidad de no pasarle Red Flags a quien parece estar por irse.', max: 1, paso: 0.05 },
  ];

  protected readonly perfiles = computed(() => Object.keys(this.store.config()?.simulacion.perfiles ?? {}));
  protected readonly reparto = computed(() => {
    const pob = this.store.config()?.simulacion.poblacion ?? {};
    const total = Object.values(pob).reduce((a, b) => a + b, 0) || 1;
    return this.perfiles().map((nombre) => ({ nombre, peso: pob[nombre] ?? 0, pct: (100 * (pob[nombre] ?? 0)) / total, color: this.colores[nombre] ?? '#78716c' }));
  });

  peso(nombre: string, v: number): void {
    this.store.mutar((c) => (c.simulacion.poblacion[nombre] = v));
  }

  param(nombre: string, clave: keyof PerfilBot, v: number | string): void {
    this.store.mutar((c) => ((c.simulacion.perfiles[nombre] as unknown as Record<string, unknown>)[clave] = v));
  }
}

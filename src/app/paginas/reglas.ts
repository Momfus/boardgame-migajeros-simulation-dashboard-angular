/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, inject } from '@angular/core';
import { GRUPOS } from '../core/campos';
import { ConfigStore } from '../core/config-store';
import { asignar, obtener } from '../core/rutas';
import { CampoRegla } from '../shared/campo-regla';
import { TablaAsientos } from '../shared/tabla-asientos';

@Component({
  selector: 'app-reglas',
  imports: [CampoRegla, TablaAsientos],
  template: `
    <h1 class="titulo-pagina">Reglas base</h1>
    <p class="subtitulo">Son las reglas del GDD v1.1 (v1_3_oficial, la oficial, cambia la versión de cartas y los parámetros por escala). Todas las variantes heredan de acá y solo pisan lo que cambian.
      Los cambios se guardan en <code>simulador-python/config/variantes.json</code> al tocar "Guardar cambios".</p>

    @if (store.config(); as cfg) {
      <div class="mt-6 space-y-6">
        <section class="tarjeta">
          <h2 class="flex items-center gap-2 text-lg font-semibold"><span>🪑</span>Migajas iniciales por asiento</h2>
          <p class="text-sm text-stone-500">Equidad por orden de turno: cuántas Migajas recibe cada jugador al empezar, según la cantidad de jugadores.</p>
          <div class="mt-4"><app-tabla-asientos [reglas]="cfg.base" (cambio)="cambiarAsientos($event)" /></div>
        </section>
        @for (g of grupos; track g.titulo) {
          <section class="tarjeta">
            <h2 class="flex items-center gap-2 text-lg font-semibold"><span>{{ g.icono }}</span>{{ g.titulo }}</h2>
            <p class="text-sm text-stone-500">{{ g.descripcion }}</p>
            <div class="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              @for (c of g.campos; track c.ruta) {
                <app-campo-regla [campo]="c" [valor]="valor(cfg.base, c.ruta)" (cambio)="cambiar(c.ruta, $event)" />
              }
            </div>
          </section>
        }
      </div>
    } @else {
      <div class="tarjeta mt-6 text-stone-500">Cargando configuración…</div>
    }
  `,
})
export class ReglasPagina {
  protected readonly store = inject(ConfigStore);
  protected readonly grupos = GRUPOS;
  protected valor = obtener;

  cambiarAsientos(tabla: Record<string, number[]>): void {
    this.store.mutar((c) => {
      c.base['migajas_iniciales'] = tabla;
      c.base['migajas_por_asiento'] = 0;
    });
  }

  cambiar(ruta: string, v: any): void {
    this.store.mutar((c) => asignar(c.base, ruta, v));
  }
}

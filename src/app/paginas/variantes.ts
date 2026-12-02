/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { GRUPOS } from '../core/campos';
import { ConfigStore } from '../core/config-store';
import { asignar, borrar, mezclar, obtener, tiene } from '../core/rutas';
import { CampoRegla } from '../shared/campo-regla';
import { TablaAsientos } from '../shared/tabla-asientos';

import { Ayuda } from '../shared/ayuda';
@Component({
  selector: 'app-variantes',
  imports: [FormsModule, CampoRegla, TablaAsientos, Ayuda],
  template: `
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="titulo-pagina">Variantes<app-ayuda texto="Una variante hereda todo de las Reglas base y solo cambia lo que marcás con Cambiar. Así comparás una idea contra la oficial." /></h1>
        <p class="subtitulo">Cada variante es una versión alternativa de las reglas. Activá "Cambiar" solo en lo que querés probar; el resto se hereda de la base.</p>
      </div>
      <button class="btn-primario" (click)="nueva()">＋ Nueva variante</button>
    </div>

    @if (store.config(); as cfg) {
      <div class="mt-6 grid gap-6 lg:grid-cols-[280px_1fr]">
        <!-- Lista -->
        <div class="space-y-2">
          @for (n of store.nombresVariantes(); track n) {
            <button (click)="seleccion.set(n)" class="w-full rounded-2xl border p-4 text-left transition"
                    [class]="n === actual() ? 'border-bordo bg-white shadow-md ring-2 ring-bordo/15' : 'border-stone-200 bg-white/70 hover:bg-white'">
              <div class="flex items-center justify-between gap-2">
                <span class="font-semibold">{{ n }}</span>
                <span class="chip bg-stone-100 text-stone-600">{{ store.diferencias(n).length }} cambios</span>
              </div>
              <p class="mt-1 line-clamp-2 text-xs text-stone-500">{{ cfg.variantes[n]['_descripcion'] || 'Sin descripción' }}</p>
            </button>
          }
        </div>

        <!-- Editor -->
        @if (actual(); as nombre) {
          <div class="space-y-5">
            <section class="tarjeta">
              <div class="grid gap-4 md:grid-cols-[1fr_auto]">
                <label class="block">
                  <span class="etiqueta">Nombre</span>
                  <input class="entrada mt-1 font-mono" [ngModel]="nombre" (change)="renombrar(nombre, $any($event.target).value)">
                </label>
                <div class="flex items-end gap-2">
                  <button class="btn-secundario" (click)="duplicar(nombre)">Duplicar</button>
                  <button class="btn-peligro" (click)="eliminar(nombre)">Borrar</button>
                </div>
              </div>
              <label class="mt-3 block">
                <span class="etiqueta">Descripción</span>
                <textarea class="entrada mt-1" rows="2" [ngModel]="cfg.variantes[nombre]['_descripcion'] ?? ''"
                          (ngModelChange)="describir(nombre, $event)"></textarea>
              </label>
              @if (store.diferencias(nombre).length) {
                <div class="mt-4 flex flex-wrap gap-2">
                  @for (d of store.diferencias(nombre); track d.etiqueta) {
                    <span class="chip bg-bordo/10 text-bordo">{{ d.etiqueta }}: {{ fmt(d.antes) }} → <b class="ml-1">{{ fmt(d.despues) }}</b></span>
                  }
                </div>
              } @else {
                <p class="mt-3 text-sm text-stone-500">Esta variante es idéntica a la base.</p>
              }
            </section>

            <section class="tarjeta" [class.ring-2]="asientosPropios()" [class.ring-bordo/20]="asientosPropios()">
              <div class="flex items-start justify-between gap-3">
                <div>
                  <h2 class="flex items-center gap-2 font-semibold"><span>🪑</span>Migajas iniciales por asiento</h2>
                  <p class="text-xs text-stone-500">Con cuántas Migajas arranca cada asiento (J1 = quien empieza).</p>
                </div>
                <label class="flex shrink-0 cursor-pointer items-center gap-1.5 text-xs font-medium text-stone-600">
                  <input type="checkbox" class="size-4 accent-bordo" [checked]="asientosPropios()" (change)="alternarAsientos(nombre, $any($event.target).checked)">
                  Cambiar
                </label>
              </div>
              <div class="mt-3"><app-tabla-asientos [reglas]="efectivas()" [bloqueado]="!asientosPropios()" (cambio)="cambiarAsientos(nombre, $event)" /></div>
            </section>

            @for (g of grupos; track g.titulo) {
              <section class="tarjeta">
                <h2 class="flex items-center gap-2 font-semibold"><span>{{ g.icono }}</span>{{ g.titulo }}<app-ayuda [texto]="g.descripcion" /></h2>
                <div class="mt-3 grid gap-3 xl:grid-cols-2">
                  @for (c of g.campos; track c.ruta) {
                    <app-campo-regla [campo]="c" [enVariante]="true"
                                     [sobrescrito]="tiene(cfg.variantes[nombre], c.ruta)"
                                     [base]="obtener(cfg.base, c.ruta)"
                                     [valor]="obtener(efectivas(), c.ruta)"
                                     (alternar)="alternar(nombre, c.ruta, $event)"
                                     (cambio)="cambiar(nombre, c.ruta, $event)" />
                  }
                </div>
              </section>
            }
          </div>
        } @else {
          <div class="tarjeta text-stone-500">No hay variantes. Creá una con "Nueva variante".</div>
        }
      </div>
    }
  `,
})
export class VariantesPagina {
  protected readonly store = inject(ConfigStore);
  protected readonly grupos = GRUPOS;
  protected readonly obtener = obtener;
  protected readonly tiene = tiene;
  protected readonly seleccion = signal<string | null>(null);

  protected readonly actual = computed(() => {
    const nombres = this.store.nombresVariantes();
    const s = this.seleccion();
    return s && nombres.includes(s) ? s : (nombres[0] ?? null);
  });
  protected readonly efectivas = computed(() => {
    const c = this.store.config();
    const n = this.actual();
    return c && n ? mezclar(c.base, c.variantes[n]) : {};
  });

  fmt(v: any): string {
    if (typeof v === 'boolean') return v ? 'sí' : 'no';
    if (v && typeof v === 'object') return Object.entries(v).map(([k, x]) => `${k}J ${x}`).join('/');
    return String(v);
  }

  private nombreLibre(base: string): string {
    const usados = new Set(this.store.nombresVariantes());
    let n = base;
    let i = 2;
    while (usados.has(n)) n = `${base}_${i++}`;
    return n;
  }

  nueva(): void {
    const n = this.nombreLibre('nueva_variante');
    this.store.mutar((c) => (c.variantes[n] = { _descripcion: '' }));
    this.seleccion.set(n);
  }

  duplicar(nombre: string): void {
    const n = this.nombreLibre(`${nombre}_copia`);
    this.store.mutar((c) => (c.variantes[n] = structuredClone(c.variantes[nombre])));
    this.seleccion.set(n);
  }

  eliminar(nombre: string): void {
    if (!confirm(`¿Borrar la variante "${nombre}"? (Se aplica al guardar)`)) return;
    this.store.mutar((c) => delete c.variantes[nombre]);
    this.seleccion.set(null);
  }

  renombrar(viejo: string, nuevoCrudo: string): void {
    const nuevo = nuevoCrudo.trim().replace(/\s+/g, '_').replace(/[^\w-]/g, '');
    if (!nuevo || nuevo === viejo) return;
    if (this.store.nombresVariantes().includes(nuevo)) {
      this.store.avisar('error', `Ya existe una variante "${nuevo}"`);
      return;
    }
    this.store.mutar((c) => {
      // conserva el orden de las variantes
      c.variantes = Object.fromEntries(Object.entries(c.variantes).map(([k, v]) => [k === viejo ? nuevo : k, v]));
    });
    this.seleccion.set(nuevo);
  }

  describir(nombre: string, texto: string): void {
    this.store.mutar((c) => (c.variantes[nombre]['_descripcion'] = texto));
  }

  protected readonly asientosPropios = computed(() => {
    const v = this.store.config()?.variantes[this.actual() ?? ''];
    return !!v && (tiene(v, 'migajas_iniciales') || tiene(v, 'migajas_por_asiento'));
  });

  alternarAsientos(nombre: string, activo: boolean): void {
    this.store.mutar((c) => {
      const v = c.variantes[nombre];
      if (activo) {
        v['migajas_iniciales'] = structuredClone(obtener(mezclar(c.base, v), 'migajas_iniciales'));
        v['migajas_por_asiento'] = structuredClone(obtener(mezclar(c.base, v), 'migajas_por_asiento') ?? 0);
      } else {
        delete v['migajas_iniciales'];
        delete v['migajas_por_asiento'];
      }
    });
  }

  cambiarAsientos(nombre: string, tabla: Record<string, number[]>): void {
    this.store.mutar((c) => {
      c.variantes[nombre]['migajas_iniciales'] = tabla;
      c.variantes[nombre]['migajas_por_asiento'] = 0;
    });
  }

  alternar(nombre: string, ruta: string, activo: boolean): void {
    this.store.mutar((c) => {
      if (activo) asignar(c.variantes[nombre], ruta, structuredClone(obtener(c.base, ruta)));
      else borrar(c.variantes[nombre], ruta);
    });
  }

  cambiar(nombre: string, ruta: string, v: any): void {
    this.store.mutar((c) => asignar(c.variantes[nombre], ruta, v));
  }
}

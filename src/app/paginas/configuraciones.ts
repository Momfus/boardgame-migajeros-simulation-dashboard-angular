/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Api } from '../core/api';
import { ConfigStore } from '../core/config-store';

interface ResumenSet {
  nombre: string; descripcion: string; creado: string; variantes: string[];
  cartas: Record<string, number>; conquistas: number; archivo?: string;
}

import { Ayuda } from '../shared/ayuda';
@Component({
  selector: 'app-configuraciones',
  imports: [FormsModule, Ayuda],
  template: `
    <h1 class="titulo-pagina">Configuraciones</h1>
    <p class="subtitulo">Guardá tu configuración como un <b>set de reglas con nombre</b> para ir alternando versiones, y exportala a un archivo
      <code>.json</code> para abrirla en otra computadora. El archivo incluye todo: reglas base, variantes, bots, simulación, cartas y Conquistas.</p>

    <div class="mt-6 grid gap-6 lg:grid-cols-2">
      <!-- Configuración activa -->
      <section class="tarjeta">
        <h2 class="text-lg font-semibold">📌 Configuración activa</h2>
        @if (actual(); as a) {
          <p class="mt-1 text-sm text-stone-500">{{ a.variantes.length }} variantes · {{ textoCartas(a) }} · {{ a.conquistas }} Conquistas</p>
        }
        @if (store.sucio()) {
          <p class="mt-2 rounded-lg bg-mostaza/10 p-2 text-xs text-mostaza">Tenés cambios sin guardar: se guardan solos antes de exportar o crear el set.</p>
        }
        <div class="mt-4 space-y-3">
          <label class="block"><span class="etiqueta">Nombre del set</span>
            <input class="entrada mt-1" [ngModel]="nombre()" (ngModelChange)="nombre.set($event)" placeholder="Ej.: v1.7 con meta 26 en 6J"></label>
          <label class="block"><span class="etiqueta">Descripción (opcional)</span>
            <textarea class="entrada mt-1" rows="2" [ngModel]="descripcion()" (ngModelChange)="descripcion.set($event)" placeholder="Qué probaste con este set"></textarea></label>
          <div class="flex flex-wrap gap-2">
            <button class="btn-primario" [disabled]="!nombre().trim() || ocupado()" (click)="guardarSet()">💾 Guardar como set</button>
            <button class="btn-secundario" [disabled]="ocupado()" (click)="exportarActual()">⬇ Exportar a archivo .json</button>
          </div>
        </div>
      </section>

      <!-- Importar -->
      <section class="tarjeta">
        <h2 class="text-lg font-semibold">📥 Importar archivo<app-ayuda texto="Abre un .json exportado desde este tablero. Los parámetros de reglamentos viejos (por ejemplo, el escalado de mazo) se ignoran." /></h2>
        <p class="mt-1 text-sm text-stone-500">Elegí un <code>.json</code> exportado desde este programa, en esta u otra computadora.</p>
        <input type="file" accept=".json,application/json" class="mt-4 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-bordo file:px-3 file:py-2 file:text-crema"
               (change)="leerArchivo($event)">
        @if (errorArchivo()) { <p class="mt-2 text-sm text-rojo">{{ errorArchivo() }}</p> }
        @if (paquete(); as p) {
          <div class="mt-4 rounded-xl border border-stone-200 p-3 text-sm">
            <div class="font-semibold">{{ p.nombre || 'Sin nombre' }}</div>
            @if (p.descripcion) { <div class="text-stone-500">{{ p.descripcion }}</div> }
            <div class="mt-1 text-xs text-stone-500">Exportado {{ fecha(p.creado) }} · {{ variantesDe(p) }} variantes · {{ cartasDe(p) }}</div>
          </div>
          <label class="mt-3 block"><span class="etiqueta">Guardar como set con el nombre</span>
            <input class="entrada mt-1" [ngModel]="nombreImport()" (ngModelChange)="nombreImport.set($event)"></label>
          <label class="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" class="size-4 accent-bordo" [ngModel]="aplicar()" (ngModelChange)="aplicar.set($event)">
            Aplicarlo ahora (reemplaza la configuración activa; antes se guarda un respaldo)</label>
          <button class="btn-primario mt-3" [disabled]="ocupado()" (click)="importar()">Importar</button>
        }
      </section>
    </div>

    <!-- Sets -->
    <section class="tarjeta mt-6">
      <div class="flex items-center justify-between">
        <h2 class="text-lg font-semibold">🗂️ Mis sets de reglas<app-ayuda texto="Un set guarda todo (reglas, variantes, bots, cartas y Conquistas) con un nombre. Cargar uno lo vuelve la configuración activa; antes se guarda un respaldo." /></h2>
        <button class="text-sm text-stone-500 hover:underline" (click)="cargarLista()">↻ Actualizar</button>
      </div>
      <p class="text-sm text-stone-500">Se guardan en <code>simulador-python/sets/</code>. "Cargar" lo vuelve la configuración activa (para Reglas, Variantes, Ejecutar y Jugar).</p>
      @if (!sets().length) {
        <p class="mt-4 text-sm text-stone-400">Todavía no guardaste ningún set.</p>
      }
      <div class="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        @for (s of sets(); track s.archivo) {
          <article class="rounded-xl border border-stone-200 p-4">
            <div class="font-semibold">{{ s.nombre }}</div>
            @if (s.descripcion) { <p class="mt-0.5 text-sm text-stone-500">{{ s.descripcion }}</p> }
            <p class="mt-1 text-xs text-stone-400">{{ fecha(s.creado) }} · {{ s.variantes.length }} variantes · {{ textoCartas(s) }}</p>
            <div class="mt-3 flex flex-wrap gap-2">
              <button class="btn-primario px-3 py-1.5" [disabled]="ocupado()" (click)="cargarSet(s)">Cargar</button>
              <a class="btn-secundario px-3 py-1.5" [href]="'/api/exportar?set=' + enc(s.archivo!)" download>⬇ Exportar</a>
              <button class="btn-peligro px-3 py-1.5" [disabled]="ocupado()" (click)="borrarSet(s)">Borrar</button>
            </div>
          </article>
        }
      </div>
    </section>
  `,
})
export class ConfiguracionesPagina {
  protected readonly store = inject(ConfigStore);
  private readonly api = inject(Api);
  private readonly http = inject(HttpClient);

  protected readonly sets = signal<ResumenSet[]>([]);
  protected readonly actual = signal<ResumenSet | null>(null);
  protected readonly nombre = signal('');
  protected readonly descripcion = signal('');
  protected readonly paquete = signal<any | null>(null);
  protected readonly nombreImport = signal('');
  protected readonly aplicar = signal(true);
  protected readonly errorArchivo = signal<string | null>(null);
  protected readonly ocupado = signal(false);

  constructor() {
    void this.cargarLista();
  }

  async cargarLista(): Promise<void> {
    try {
      const r = await firstValueFrom(this.http.get<{ sets: ResumenSet[]; actual: ResumenSet }>('/api/sets'));
      this.sets.set(r.sets);
      this.actual.set(r.actual);
    } catch { /* servidor caído */ }
  }

  private async guardarPendiente(): Promise<boolean> {
    return !this.store.sucio() || (await this.store.guardar());
  }

  async guardarSet(): Promise<void> {
    this.ocupado.set(true);
    try {
      if (!(await this.guardarPendiente())) return;
      await firstValueFrom(this.http.post('/api/sets/guardar', { nombre: this.nombre().trim(), descripcion: this.descripcion() }));
      this.store.avisar('ok', `Set «${this.nombre().trim()}» guardado`);
      this.nombre.set('');
      this.descripcion.set('');
      await this.cargarLista();
    } catch (e: any) {
      this.store.avisar('error', e?.error?.error ?? 'No se pudo guardar el set');
    } finally {
      this.ocupado.set(false);
    }
  }

  async exportarActual(): Promise<void> {
    if (!(await this.guardarPendiente())) return;
    const n = this.nombre().trim() || 'Configuración actual';
    const a = document.createElement('a');
    a.href = `/api/exportar?nombre=${encodeURIComponent(n)}`;
    a.download = '';
    a.click();
  }

  async cargarSet(s: ResumenSet): Promise<void> {
    if (this.store.sucio() && !confirm('Tenés cambios sin guardar que se van a perder. ¿Cargar igual?')) return;
    if (!confirm(`¿Cargar «${s.nombre}» como configuración activa? (se guarda un respaldo de la actual)`)) return;
    this.ocupado.set(true);
    try {
      await firstValueFrom(this.http.post('/api/sets/cargar', { archivo: s.archivo }));
      await this.recargarTodo();
      this.store.avisar('ok', `Set «${s.nombre}» cargado`);
    } catch (e: any) {
      this.store.avisar('error', e?.error?.error ?? 'No se pudo cargar el set');
    } finally {
      this.ocupado.set(false);
    }
  }

  async borrarSet(s: ResumenSet): Promise<void> {
    if (!confirm(`¿Borrar el set «${s.nombre}»? No se puede deshacer (si lo exportaste, el archivo sigue).`)) return;
    await firstValueFrom(this.http.post('/api/sets/borrar', { archivo: s.archivo }));
    await this.cargarLista();
  }

  leerArchivo(ev: Event): void {
    this.errorArchivo.set(null);
    this.paquete.set(null);
    const archivo = (ev.target as HTMLInputElement).files?.[0];
    if (!archivo) return;
    const lector = new FileReader();
    lector.onload = () => {
      try {
        const p = JSON.parse(String(lector.result));
        if (p?.formato !== 'migajeros-config') throw new Error('Este archivo no es una configuración exportada de Migajeros.');
        this.paquete.set(p);
        this.nombreImport.set(p.nombre || archivo.name.replace(/\.json$/, ''));
      } catch (e: any) {
        this.errorArchivo.set(e?.message ?? 'No se pudo leer el archivo');
      }
    };
    lector.readAsText(archivo);
  }

  async importar(): Promise<void> {
    const p = this.paquete();
    if (!p) return;
    if (this.aplicar() && this.store.sucio() && !confirm('Tenés cambios sin guardar que se van a perder. ¿Importar igual?')) return;
    this.ocupado.set(true);
    try {
      await firstValueFrom(this.http.post('/api/importar', {
        paquete: p, nombre: this.nombreImport().trim() || p.nombre, aplicar: this.aplicar(), guardar_como_set: true,
      }));
      if (this.aplicar()) await this.recargarTodo();
      this.store.avisar('ok', this.aplicar() ? 'Configuración importada y aplicada' : 'Guardada como set');
      this.paquete.set(null);
      await this.cargarLista();
    } catch (e: any) {
      this.store.avisar('error', e?.error?.error ?? 'No se pudo importar');
    } finally {
      this.ocupado.set(false);
    }
  }

  private async recargarTodo(): Promise<void> {
    await this.store.cargar();
    this.store.datos.set(await firstValueFrom(this.api.datos()));
    await this.cargarLista();
  }

  textoCartas(s: ResumenSet): string {
    return Object.entries(s.cartas ?? {}).filter(([k]) => k === 'cartas_v1_3.json').map(([, v]) => `${v} cartas`).join(' · ');
  }
  variantesDe(p: any): number { return Object.keys(p?.config?.variantes ?? {}).length; }
  cartasDe(p: any): string {
    // Solo cuenta el mazo vigente; los archivos de cartas de reglamentos viejos se ignoran al importar.
    return Object.entries(p?.datos ?? {}).filter(([k]) => k === 'cartas_v1_3.json')
      .map(([, d]: [string, any]) => `${(d.cartas ?? []).reduce((a: number, c: any) => a + (c.copias ?? c.escala?.length ?? 0), 0)} cartas`).join(' · ');
  }
  fecha(iso: string): string { return iso ? new Date(iso).toLocaleString('es-AR', { dateStyle: 'medium', timeStyle: 'short' }) : '—'; }
  enc(s: string): string { return encodeURIComponent(s); }
}

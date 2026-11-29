/* eslint-disable @typescript-eslint/no-explicit-any */
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Api } from './api';
import { TODOS_LOS_CAMPOS } from './campos';
import { mezclar, obtener, tiene } from './rutas';
import { ConfigMigajeros, DatosGdd } from './tipos';

/** Estado global: la configuración de variantes (editable) y si el servidor de Python responde. */
@Injectable({ providedIn: 'root' })
export class ConfigStore {
  private readonly api = inject(Api);

  readonly config = signal<ConfigMigajeros | null>(null);
  readonly sucio = signal(false);
  readonly guardando = signal(false);
  readonly mensaje = signal<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
  readonly online = signal<boolean | null>(null);
  readonly datos = signal<DatosGdd | null>(null);

  readonly nombresVariantes = computed(() => Object.keys(this.config()?.variantes ?? {}));

  constructor() {
    void this.ping();
    setInterval(() => void this.ping(), 5000);
  }

  async ping(): Promise<void> {
    try {
      await firstValueFrom(this.api.salud());
      this.online.set(true);
      if (!this.config()) await this.cargar();
      if (!this.datos()) this.datos.set(await firstValueFrom(this.api.datos()));
    } catch {
      this.online.set(false);
    }
  }

  async cargar(): Promise<void> {
    this.config.set(await firstValueFrom(this.api.config()));
    this.sucio.set(false);
  }

  /** Aplica un cambio sobre una copia y marca la configuración como modificada. */
  mutar(fn: (c: ConfigMigajeros) => void): void {
    const actual = this.config();
    if (!actual) return;
    const copia = structuredClone(actual);
    fn(copia);
    this.config.set(copia);
    this.sucio.set(true);
  }

  async guardar(): Promise<boolean> {
    const c = this.config();
    if (!c) return false;
    this.guardando.set(true);
    try {
      await firstValueFrom(this.api.guardarConfig(c));
      this.sucio.set(false);
      this.avisar('ok', 'Cambios guardados en config/variantes.json');
      return true;
    } catch (e: any) {
      this.avisar('error', e?.error?.error ?? 'No se pudo guardar');
      return false;
    } finally {
      this.guardando.set(false);
    }
  }

  async descartar(): Promise<void> {
    await this.cargar();
    this.avisar('ok', 'Cambios descartados');
  }

  avisar(tipo: 'ok' | 'error', texto: string): void {
    this.mensaje.set({ tipo, texto });
    setTimeout(() => this.mensaje.set(null), 3500);
  }

  reglasDe(nombre: string): any {
    const c = this.config();
    return c ? mezclar(c.base, c.variantes[nombre] ?? {}) : {};
  }

  /** Lista legible de lo que una variante cambia respecto de la base. */
  diferencias(nombre: string): { etiqueta: string; antes: unknown; despues: unknown }[] {
    const c = this.config();
    const v = c?.variantes[nombre];
    if (!c || !v) return [];
    return TODOS_LOS_CAMPOS.filter((campo) => tiene(v, campo.ruta)).map((campo) => ({
      etiqueta: campo.etiqueta,
      antes: obtener(c.base, campo.ruta),
      despues: obtener(mezclar(c.base, v), campo.ruta),
    }));
  }
}

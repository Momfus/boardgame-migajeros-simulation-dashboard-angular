import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { Api } from './api';
import { Resumen } from './tipos';

@Injectable({ providedIn: 'root' })
export class ResultadosStore {
  private readonly api = inject(Api);
  readonly resumen = signal<Resumen | null>(null);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);
  readonly variantes = computed(() => Object.keys(this.resumen()?.variantes ?? {}));
  readonly jugadores = computed(() => [...new Set(this.resumen()?.escalas.map((e) => e.jugadores) ?? [])].sort());

  async cargar(): Promise<void> {
    this.cargando.set(true);
    try {
      this.resumen.set(await firstValueFrom(this.api.resultados()));
      this.error.set(null);
    } catch {
      this.error.set('Todavía no hay resultados. Corré una simulación desde "Ejecutar".');
    } finally {
      this.cargando.set(false);
    }
  }
}

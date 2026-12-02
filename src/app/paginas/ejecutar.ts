import { Component, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { Api } from '../core/api';
import { ConfigStore } from '../core/config-store';
import { ResultadosStore } from '../core/resultados-store';
import { EstadoSimulacion, JUGADORES } from '../core/tipos';

import { Ayuda, PalomaGuia } from '../shared/ayuda';
@Component({
  selector: 'app-ejecutar',
  imports: [FormsModule, RouterLink, Ayuda, PalomaGuia],
  template: `
    <h1 class="titulo-pagina">Ejecutar simulación</h1>
    <p class="subtitulo">Elegí qué comparar. El motor de Python juega todas las partidas en paralelo y guarda los resultados.</p>
    <app-paloma-guia [compacta]="true" avatar="gamer" titulo="El Palomo Gamer dice:" [consejos]="['Para comparar de forma justa, corré la oficial y tu variante juntas, con la misma semilla.', 'Con 300 partidas por escala tarda unos segundos y los números ya son estables.']" />

    @if (store.config(); as cfg) {
      <div class="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div class="space-y-6">
          <section class="tarjeta">
            <div class="flex items-center justify-between">
              <h2 class="font-semibold">Variantes<app-ayuda texto="Qué versiones de las reglas comparar. v1_7_oficial es el reglamento vigente (v1.7); v1_7_amor_fugaz es el modo introductorio; v1_6_anterior sirve para comparar; las otras las creás en Variantes." /></h2>
              <div class="flex gap-2 text-xs">
                <button class="text-bordo hover:underline" (click)="seleccion.set(store.nombresVariantes())">Todas</button>
                <button class="text-stone-500 hover:underline" (click)="seleccion.set([])">Ninguna</button>
              </div>
            </div>
            <div class="mt-3 grid gap-2 sm:grid-cols-2">
              @for (n of store.nombresVariantes(); track n) {
                <label class="flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition"
                       [class]="elegida(n) ? 'border-bordo bg-bordo/5' : 'border-stone-200 hover:bg-stone-50'">
                  <input type="checkbox" class="mt-0.5 size-4 accent-bordo" [checked]="elegida(n)" (change)="alternar(n)">
                  <span><span class="block text-sm font-semibold">{{ n }}</span>
                    <span class="block text-xs text-stone-500">{{ cfg.variantes[n]['_descripcion'] }}</span></span>
                </label>
              }
            </div>
          </section>

          <section class="tarjeta grid gap-6 md:grid-cols-2">
            <div>
              <h2 class="font-semibold">Jugadores<app-ayuda texto="Las escalas a simular: mesas de 3, 4, 5 y 6 jugadores. Cada una se simula por separado." /></h2>
              <div class="mt-3 flex gap-2">
                @for (n of jugadoresTodos; track n) {
                  <button class="h-12 w-14 rounded-xl border text-lg font-bold transition"
                          [class]="jugadores().includes(n) ? 'border-bordo bg-bordo text-crema' : 'border-stone-300 bg-white text-stone-500'"
                          (click)="alternarJ(n)">{{ n }}</button>
                }
              </div>
            </div>
            <div>
              <h2 class="font-semibold">Partidas por escala<app-ayuda texto="Cuántas partidas por variante y por cantidad de jugadores. Con 300, un porcentaje varía ±3 puntos entre corridas; con 50 es solo una prueba rápida." /></h2>
              <div class="mt-3 flex items-center gap-3">
                <input type="range" min="10" max="1000" step="10" class="w-full" [ngModel]="partidas()" (ngModelChange)="partidas.set(+$event)">
                <input type="number" class="entrada w-24 text-right" [ngModel]="partidas()" (ngModelChange)="partidas.set(+$event)">
              </div>
              <p class="mt-1 text-xs text-stone-500">Más partidas = resultados más estables. 300 es un buen punto.</p>
            </div>
            <div>
              <h2 class="font-semibold">Semilla<app-ayuda texto="Fija el azar. Misma semilla + mismas reglas = mismos resultados. Usá la misma al comparar variantes." /></h2>
              <input type="number" class="entrada mt-3" [ngModel]="semilla()" (ngModelChange)="semilla.set($event === '' ? null : +$event)" placeholder="vacío = la de la config">
              <p class="mt-1 text-xs text-stone-500">Misma semilla y reglas = mismos resultados.</p>
            </div>
          </section>
        </div>

        <aside class="space-y-4">
          <div class="tarjeta sticky top-20">
            <div class="text-sm text-stone-500">Total a simular</div>
            <div class="text-4xl font-extrabold tabular-nums text-bordo">{{ total().toLocaleString('es-AR') }}</div>
            <div class="text-sm text-stone-500">partidas · {{ seleccion().length }} variantes × {{ jugadores().length }} escalas</div>
            <div class="mt-1 text-xs text-stone-400">≈ {{ estimado() }}</div>

            @if (store.sucio()) {
              <p class="mt-3 rounded-lg bg-mostaza/10 p-2 text-xs text-mostaza">Tenés cambios sin guardar: se guardan automáticamente antes de correr.</p>
            }

            <button class="btn-primario mt-4 w-full py-3 text-base" [disabled]="corriendo() || !total() || !store.online()" (click)="correr()">
              {{ corriendo() ? 'Simulando…' : '▶ Correr simulación' }}
            </button>

            @if (estado(); as e) {
              @if (e.estado === 'corriendo') {
                <div class="mt-4">
                  <div class="flex justify-between text-xs text-stone-500"><span>Progreso</span><span>{{ pct() }}%</span></div>
                  <div class="mt-1 h-3 overflow-hidden rounded-full bg-stone-100">
                    <div class="h-full rounded-full bg-turquesa transition-all" [style.width.%]="pct()"></div>
                  </div>
                  <div class="mt-1 text-xs text-stone-400">{{ segundos() }} s</div>
                </div>
              } @else if (e.estado === 'terminado' && lanzado()) {
                <div class="mt-4 rounded-xl bg-turquesa/10 p-3 text-sm text-turquesa">
                  ✓ Listo: {{ e.mensaje }}.
                  <a routerLink="/resultados" class="mt-2 block font-semibold underline">Ver resultados →</a>
                </div>
              } @else if (e.estado === 'error') {
                <div class="mt-4 rounded-xl bg-rojo/10 p-3 text-sm text-rojo">Error: {{ e.mensaje }}</div>
              }
            }
          </div>
        </aside>
      </div>
    }
  `,
})
export class EjecutarPagina {
  protected readonly store = inject(ConfigStore);
  private readonly api = inject(Api);
  private readonly resultados = inject(ResultadosStore);
  protected readonly jugadoresTodos = JUGADORES;

  protected readonly seleccion = signal<string[]>([]);
  protected readonly jugadores = signal<number[]>([3, 4, 5, 6]);
  protected readonly partidas = signal(300);
  protected readonly semilla = signal<number | null>(null);
  protected readonly estado = signal<EstadoSimulacion | null>(null);
  protected readonly lanzado = signal(false);
  private sondeo?: ReturnType<typeof setInterval>;

  protected readonly corriendo = computed(() => this.estado()?.estado === 'corriendo');
  protected readonly total = computed(() => this.seleccion().length * this.jugadores().length * (this.partidas() || 0));
  protected readonly pct = computed(() => {
    const e = this.estado();
    return e && e.total ? Math.round((100 * e.progreso) / e.total) : 0;
  });
  protected readonly segundos = computed(() => {
    const e = this.estado();
    return e?.inicio ? Math.round(Date.now() / 1000 - e.inicio) : 0;
  });
  protected readonly estimado = computed(() => {
    const s = Math.max(1, Math.round(this.total() * 0.012));
    return s < 60 ? `${s} segundos` : `${Math.round(s / 60)} minutos`;
  });

  constructor() {
    // Valores iniciales cuando llega la configuración (una sola vez)
    let iniciado = false;
    effect(() => {
      const cfg = this.store.config();
      if (!cfg || iniciado) return;
      iniciado = true;
      untracked(() => {
        this.partidas.set(cfg.simulacion.partidas_por_escala);
        this.jugadores.set([...cfg.simulacion.jugadores]);
        const nombres = Object.keys(cfg.variantes);
        this.seleccion.set(nombres.includes('v1_7_oficial') ? ['v1_7_oficial'] : nombres.slice(0, 1));
      });
    });
    void this.consultar();
    inject(DestroyRef).onDestroy(() => clearInterval(this.sondeo));
  }

  elegida(n: string): boolean {
    return this.seleccion().includes(n);
  }

  alternar(n: string): void {
    this.seleccion.update((s) => (s.includes(n) ? s.filter((x) => x !== n) : [...s, n]));
  }

  alternarJ(n: number): void {
    this.jugadores.update((s) => (s.includes(n) ? s.filter((x) => x !== n) : [...s, n].sort()));
  }

  async correr(): Promise<void> {
    if (this.store.sucio() && !(await this.store.guardar())) return;
    try {
      const orden = this.store.nombresVariantes().filter((v) => this.seleccion().includes(v));
      await firstValueFrom(this.api.simular({ variantes: orden, jugadores: this.jugadores(), partidas: this.partidas(), semilla: this.semilla() }));
      this.lanzado.set(true);
      this.estado.set({ estado: 'corriendo', progreso: 0, total: 1, mensaje: '', inicio: Date.now() / 1000, fin: null, partidas: 0 });
      this.iniciarSondeo();
    } catch (e: unknown) {
      const err = e as { error?: { error?: string } };
      this.store.avisar('error', err?.error?.error ?? 'No se pudo iniciar la simulación');
    }
  }

  private iniciarSondeo(): void {
    clearInterval(this.sondeo);
    this.sondeo = setInterval(() => void this.consultar(), 700);
  }

  private async consultar(): Promise<void> {
    try {
      const e = await firstValueFrom(this.api.estado());
      this.estado.set(e);
      if (e.estado === 'corriendo' && !this.sondeo) this.iniciarSondeo();
      if (e.estado !== 'corriendo' && this.sondeo) {
        clearInterval(this.sondeo);
        this.sondeo = undefined;
        if (e.estado === 'terminado' && this.lanzado()) {
          await this.resultados.cargar();
        }
      }
    } catch {
      /* servidor caído: lo indica la barra lateral */
    }
  }
}

import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Api } from '../core/api';
import { NOMBRES_CONQUISTA } from '../core/campos';
import { ConfigStore } from '../core/config-store';
import { JUGADORES, Narracion, TurnoNarrado } from '../core/tipos';
import { Ayuda } from '../shared/ayuda';
import { AVATARES, Paloma } from '../shared/paloma';

interface Linea { texto: string; clase: string }
interface Ronda { numero: string; lineas: Linea[] }
type Modo = 'turnos' | 'todo';

/** Partida narrada: los bots juegan una partida y se mira turno a turno (con reproducción automática) o toda junta. */
@Component({
  selector: 'app-partida',
  imports: [FormsModule, Paloma, Ayuda],
  template: `
    <h1 class="titulo-pagina">Partida narrada</h1>
    <p class="subtitulo">Mirá una partida jugada por los bots. Podés verla <b>turno a turno</b>, como si estuvieras en la mesa, o <b>toda a la vez</b>.
      Sirve para detectar reglas raras y compararla con una mesa física. Con la misma semilla se repite exactamente la misma partida.</p>

    <section class="tarjeta mt-6 grid gap-4 md:grid-cols-6">
      <label><span class="etiqueta">Variante</span>
        <select class="entrada mt-1" [ngModel]="variante()" (ngModelChange)="variante.set($event)">
          @for (v of store.nombresVariantes(); track v) { <option [value]="v">{{ v }}</option> }
        </select></label>
      <label><span class="etiqueta">Jugadores</span>
        <select class="entrada mt-1" [ngModel]="jugadores()" (ngModelChange)="jugadores.set(+$event)">
          @for (n of js; track n) { <option [value]="n">{{ n }}</option> }
        </select></label>
      <label><span class="etiqueta">Conquista</span>
        <select class="entrada mt-1" [ngModel]="conquista()" (ngModelChange)="conquista.set($event)">
          <option value="">Según la variante</option>
          @for (c of conquistas; track c[0]) { <option [value]="c[0]">{{ c[1] }}</option> }
        </select></label>
      <label><span class="etiqueta">Semilla</span>
        <input type="number" class="entrada mt-1" placeholder="al azar" [ngModel]="semilla()" (ngModelChange)="semilla.set($event === '' || $event === null ? null : +$event)"></label>
      <div><span class="etiqueta">Cómo verla <app-ayuda texto="Turno a turno: aparece un turno por vez; avanzás con el botón o con Reproducir. Todo a la vez: la partida completa agrupada por ronda." /></span>
        <div class="mt-1 grid grid-cols-2 overflow-hidden rounded-lg border border-stone-300 text-xs font-semibold">
          <button class="px-2 py-2" [class]="modo() === 'turnos' ? 'bg-bordo text-crema' : 'bg-white text-stone-600 hover:bg-stone-50'" (click)="cambiarModo('turnos')">Turno a turno</button>
          <button class="px-2 py-2" [class]="modo() === 'todo' ? 'bg-bordo text-crema' : 'bg-white text-stone-600 hover:bg-stone-50'" (click)="cambiarModo('todo')">Todo a la vez</button>
        </div></div>
      <div class="flex items-end"><button class="btn-primario w-full" [disabled]="cargando() || !store.online()" (click)="narrar()">
        {{ cargando() ? 'Jugando…' : '🎙️ Narrar partida' }}</button></div>
    </section>

    @if (narracion(); as n) {
      @if (modo() === 'todo' || terminado()) {
        <section class="aparece mt-6 rounded-2xl p-5 text-white shadow"
                 [class]="n.resultado['tipo'] === 'darse_cuenta' ? 'bg-turquesa' : n.resultado['tipo'] === 'rey' ? 'bg-bordo' : 'bg-stone-600'">
          <div class="text-sm opacity-80">Resultado · {{ n.resultado['conquista_nombre'] ?? '' }} · meta {{ n.resultado['meta'] ?? '' }} · semilla {{ n.semilla }}</div>
          <div class="text-2xl font-bold">
            @switch (n.resultado['tipo']) {
              @case ('rey') { 👑 Ganó J{{ n.resultado['ganador_posicion'] }} ({{ n.resultado['ganador_perfil'] }}) como Rey de los Migajeros }
              @case ('darse_cuenta') { 🚪 Ganó J{{ n.resultado['ganador_posicion'] }} ({{ n.resultado['ganador_perfil'] }}) con Darse Cuenta }
              @default { ⏱️ Partida trabada }
            }
          </div>
          <div class="mt-2 flex flex-wrap gap-2 text-xs">
            <span class="chip bg-white/20">{{ n.resultado['rondas'] }} rondas</span>
            <span class="chip bg-white/20">{{ n.resultado['turnos'] }} turnos</span>
            <span class="chip bg-white/20">{{ n.resultado['caprichos'] }} Caprichos</span>
            <span class="chip bg-white/20">{{ n.resultado['crisis'] }} Crisis</span>
            <span class="chip bg-white/20">{{ n.resultado['rf_accion'] }} Red Flags como acción</span>
            <span class="chip bg-white/20">{{ n.resultado['tratos'] }} tratos</span>
            <span class="chip bg-white/20">{{ n.resultado['reacciones'] }} reacciones</span>
            @if (n.resultado['promesas'] != null) {
              <span class="chip bg-white/20" title="Promesas de Migajas para después hechas en los tratos">🤞 {{ n.resultado['promesas'] }} promesas</span>
              <span class="chip bg-turquesa/80 ring-1 ring-white/40" title="Promesas que se pagaron">💌 {{ n.resultado['promesas_cumplidas'] ?? 0 }} cumplidas</span>
              <span class="chip bg-rojo/80 ring-1 ring-white/40" title="Promesas que no se pagaron («después hablamos»)">💔 {{ n.resultado['promesas_rotas'] ?? 0 }} rotas</span>
            }
          </div>
        </section>
      }

      @if (modo() === 'turnos' && turnos().length) {
        <!-- Marcador: cómo queda la mesa después del turno que se está mirando -->
        @if (turnoActual(); as t) {
          <section class="tarjeta mt-6">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <div class="text-sm font-semibold text-bordo">Ronda {{ t.ronda }} · Turno {{ indice() + 1 }} de {{ turnos().length }}</div>
              <div class="text-xs text-stone-500">🏦 Banco: <b>{{ t.banco }}</b> 🍞 · Meta del Rey: <b>{{ t.meta }}</b></div>
            </div>
            <div class="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-100">
              <div class="h-full rounded-full bg-alerta transition-all duration-500" [style.width.%]="100 * (indice() + 1) / turnos().length"></div>
            </div>
            <div class="mt-4 grid gap-3" style="grid-template-columns: repeat(auto-fit, minmax(170px, 1fr))">
              @for (m of t.mesa; track m.jugador) {
                <div class="rounded-xl border p-3 transition-all duration-300"
                     [class]="m.jugador === t.jugador ? 'border-alerta bg-alerta/10 shadow-md -translate-y-0.5' : 'border-stone-200 bg-white'">
                  <div class="flex items-center gap-2">
                    <app-paloma [avatar]="avatarDe(m.jugador)" [tam]="38" [animado]="m.jugador === t.jugador" />
                    <div class="min-w-0">
                      <div class="truncate text-sm font-semibold">{{ m.nombre }}</div>
                      <div class="text-xs text-stone-500">{{ m.jugador === t.jugador ? '▶ jugó este turno' : '' }}</div>
                    </div>
                    <div class="ml-auto text-right">
                      <div class="text-xl font-extrabold text-bordo tabular-nums">{{ m.migajas }}</div>
                      @if (delta(m.jugador); as d) {
                        <div class="aparece text-xs font-bold" [class]="d > 0 ? 'text-turquesa' : 'text-rojo'">{{ d > 0 ? '+' + d : d }} 🍞</div>
                      }
                    </div>
                  </div>
                  <div class="mt-2 h-2 overflow-hidden rounded-full bg-stone-100" [title]="m.migajas + ' de ' + t.meta + ' Migajas'">
                    <div class="h-full rounded-full bg-bordo transition-all duration-700" [style.width.%]="Math.min(100, 100 * m.migajas / t.meta)"></div>
                  </div>
                  <div class="mt-2 flex flex-wrap gap-1 text-[11px]">
                    <span class="chip bg-stone-100 text-stone-600" title="Cartas en la Inversión (límite 5)">💞 {{ m.inversion }}{{ m.boca_abajo ? ' (' + m.boca_abajo + ' boca abajo)' : '' }}</span>
                    <span class="chip bg-stone-100 text-stone-600" title="Cartas en la mano">🂠 {{ m.mano }}</span>
                    @if (m.red_flags) { <span class="chip bg-rojo/10 text-rojo" title="Red Flags en la mano">🚩 {{ m.red_flags }}</span> }
                  </div>
                </div>
              }
            </div>
          </section>
        }

        <!-- Controles -->
        <section class="sticky top-16 z-[5] mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-stone-200 bg-crema/95 p-3 shadow-sm backdrop-blur">
          <button class="btn-secundario" (click)="ir(0)" [disabled]="indice() === 0" title="Volver al primer turno">⏮</button>
          <button class="btn-secundario" (click)="ir(indice() - 1)" [disabled]="indice() === 0">◀ Anterior</button>
          <button class="btn-primario" (click)="ir(indice() + 1)" [disabled]="terminado()">Siguiente turno ▶</button>
          <button class="btn-secundario" (click)="alternarReproduccion()" [disabled]="terminado() && !reproduciendo()">
            {{ reproduciendo() ? '⏸ Pausar' : '⏵ Reproducir' }}</button>
          <label class="flex items-center gap-1 text-xs text-stone-600">Velocidad
            <select class="entrada w-auto py-1" [ngModel]="velocidad()" (ngModelChange)="cambiarVelocidad(+$event)">
              <option [value]="2500">Lenta</option><option [value]="1400">Normal</option><option [value]="600">Rápida</option>
            </select></label>
          <div class="flex-1"></div>
          <button class="btn-secundario" (click)="ir(turnos().length - 1)" [disabled]="terminado()">Mostrar todo ⏭</button>
        </section>

        <!-- Turnos ya jugados (el último arriba) -->
        <section class="mt-4 space-y-3">
          @for (t of visibles(); track t.i) {
            <div class="tarjeta p-4" [class.aparece]="t.i === indice()" [class.ring-2]="t.i === indice()" [class.ring-alerta]="t.i === indice()">
              <div class="mb-2 flex items-center gap-2">
                <app-paloma [avatar]="avatarDe(t.turno.jugador)" [tam]="28" />
                <div class="text-xs font-bold tracking-wide text-bordo uppercase">Ronda {{ t.turno.ronda }} · {{ t.turno.nombre }}</div>
              </div>
              <ul class="space-y-1 text-sm">
                @for (l of t.lineas; track $index) { <li [class]="l.clase">{{ l.texto }}</li> }
              </ul>
            </div>
          }
        </section>
      } @else if (modo() === 'turnos') {
        <p class="mt-6 text-sm text-stone-500">Esta narración no trae turnos separados (¿el motor de Python está desactualizado?). Mostrala con "Todo a la vez".</p>
      }

      @if (modo() === 'todo') {
        <section class="mt-6 space-y-3">
          @for (r of rondas(); track r.numero) {
            <div class="tarjeta p-4">
              <div class="mb-2 text-xs font-bold tracking-wide text-bordo uppercase">{{ r.numero === '0' ? 'Preparación' : 'Ronda ' + r.numero }}</div>
              <ul class="space-y-1 text-sm">
                @for (l of r.lineas; track $index) { <li [class]="l.clase">{{ l.texto }}</li> }
              </ul>
            </div>
          }
        </section>
      }
    }
  `,
})
export class PartidaPagina implements OnDestroy {
  protected readonly store = inject(ConfigStore);
  private readonly api = inject(Api);
  protected readonly Math = Math;
  protected readonly js = JUGADORES;
  protected readonly conquistas = Object.entries(NOMBRES_CONQUISTA);
  protected readonly variante = signal('v1_7_oficial');
  protected readonly jugadores = signal(4);
  protected readonly conquista = signal('');
  protected readonly semilla = signal<number | null>(null);
  protected readonly modo = signal<Modo>('turnos');
  protected readonly cargando = signal(false);
  protected readonly narracion = signal<Narracion | null>(null);
  protected readonly indice = signal(0);
  protected readonly reproduciendo = signal(false);
  protected readonly velocidad = signal(1400);
  private reloj: ReturnType<typeof setInterval> | null = null;

  protected readonly turnos = computed<TurnoNarrado[]>(() => this.narracion()?.turnos ?? []);
  protected readonly turnoActual = computed(() => this.turnos()[this.indice()] ?? null);
  protected readonly terminado = computed(() => this.indice() >= this.turnos().length - 1);
  protected readonly visibles = computed(() =>
    this.turnos().slice(0, this.indice() + 1).map((turno, i) => ({ i, turno, lineas: turno.lineas.slice(1).map((t) => this.linea(t)) })).reverse());

  protected readonly rondas = computed<Ronda[]>(() => {
    const salida: Ronda[] = [];
    for (const l of this.narracion()?.lineas ?? []) {
      const m = /^\[R(\d+)\] (.*)$/.exec(l);
      const numero = m?.[1] ?? '?';
      const texto = m?.[2] ?? l;
      let ronda = salida[salida.length - 1];
      if (!ronda || ronda.numero !== numero) salida.push((ronda = { numero, lineas: [] }));
      ronda.lineas.push(this.linea(texto));
    }
    return salida;
  });

  /** Cuántas Migajas ganó o perdió cada jugador en el turno que se está mirando. */
  protected delta(jugador: number): number {
    const i = this.indice();
    const ahora = this.turnos()[i]?.mesa.find((m) => m.jugador === jugador)?.migajas ?? 0;
    if (i === 0) return 0;
    const antes = this.turnos()[i - 1]?.mesa.find((m) => m.jugador === jugador)?.migajas ?? ahora;
    return ahora - antes;
  }

  protected avatarDe(jugador: number): string {
    return AVATARES[(jugador - 1) % AVATARES.length].id;
  }

  private linea(t: string): Linea {
    return { texto: t, clase: this.clase(t) };
  }

  private clase(t: string): string {
    if (t.includes('👑') || t.includes('🚪')) return 'font-bold text-bordo text-base';
    if (t.startsWith('▶ Turno')) return 'mt-2 border-t border-stone-100 pt-2 text-xs font-bold text-stone-500 uppercase tracking-wide';
    if (t.includes('💥')) return 'font-semibold text-rojo';
    if (t.includes('💌')) return 'pl-5 font-semibold text-turquesa';
    if (t.includes('💔')) return 'pl-5 font-semibold text-rojo';
    if (t.includes('🤝') && t.includes('🤞')) return 'text-mostaza font-medium italic';
    if (t.includes('🤝')) return 'text-mostaza';
    if (t.trim().startsWith('⚡') || t.trim().startsWith('⏳')) return 'pl-5 text-turquesa';
    if (t.startsWith('   ')) return 'pl-5 text-stone-500';
    if (t.includes('cumple Capricho')) return 'text-carbon font-medium';
    return 'text-stone-700';
  }

  protected ir(i: number): void {
    const max = this.turnos().length - 1;
    this.indice.set(Math.max(0, Math.min(max, i)));
    if (this.terminado()) this.detener();
  }

  protected cambiarModo(m: Modo): void {
    this.modo.set(m);
    if (m === 'todo') this.detener();
  }

  protected alternarReproduccion(): void {
    if (this.reproduciendo()) this.detener();
    else this.arrancar();
  }

  protected cambiarVelocidad(ms: number): void {
    this.velocidad.set(ms);
    if (this.reproduciendo()) { this.detener(); this.arrancar(); }
  }

  private arrancar(): void {
    if (this.terminado()) return;
    this.reproduciendo.set(true);
    this.reloj = setInterval(() => this.ir(this.indice() + 1), this.velocidad());
  }

  private detener(): void {
    this.reproduciendo.set(false);
    if (this.reloj) clearInterval(this.reloj);
    this.reloj = null;
  }

  ngOnDestroy(): void { this.detener(); }

  async narrar(): Promise<void> {
    this.cargando.set(true);
    this.detener();
    try {
      this.narracion.set(await firstValueFrom(this.api.narrar({
        variante: this.variante(), jugadores: this.jugadores(), conquista: this.conquista() || null, semilla: this.semilla(),
      })));
      this.indice.set(0);
    } catch (e: unknown) {
      const err = e as { error?: { error?: string } };
      this.store.avisar('error', err?.error?.error ?? 'No se pudo narrar la partida');
    } finally {
      this.cargando.set(false);
    }
  }
}

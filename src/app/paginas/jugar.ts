/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { NOMBRES_CONQUISTA } from '../core/campos';
import { ConfigStore } from '../core/config-store';
import { COLOR_FAMILIA } from '../core/tipos';

interface CartaVista { uid: number; id: string; nombre: string; sub: string; familia: string; icono: string; etiquetas: string[]; regla: string; frase: string; red_flag: boolean; boca_abajo?: boolean }
interface JugadorVista {
  idx: number; nombre: string; humano: boolean; perfil: string; migajas: number; lider: boolean; turno: boolean;
  mano_n: number; mano: CartaVista[] | null; borrador: CartaVista | true | null; inversion: CartaVista[]; renta: string[];
  red_flags: number | null; protegido: boolean; necesito_tiempo: boolean; puede_salir: boolean;
}
interface Opcion { id: string; texto: string; detalle?: string; grupo?: string }
interface Pendiente { id: number; jugador: number | null; nombre: string | null; tipo: string; texto: string; opciones: Opcion[]; extra: any }
interface EstadoMesa {
  activa: boolean; variante: string; semilla: unknown; ronda: number; banco: number; mazo: number; archivo_n: number;
  archivo_top: CartaVista | null; mercado: CartaVista[]; jugadores: JugadorVista[]; mira: number | null;
  conquista: { nombre: string; mania: string; dificultad: number; caprichos: { n: number; pide: string; paga: number; distintas: boolean; incluye: string[] | null }[] };
  reglas: { meta: number; rf_salir: number; migajas_salir: number; limite_inversion: number; mano_max: number; costo_mercado: number; costo_releer: number; acciones: number };
  pendiente: Pendiente | null; log: string[]; terminada: boolean; ganador: string | null; tipo_victoria: string | null; error: string | null;
}
interface Asiento { nombre: string; tipo: 'humano' | 'ia'; perfil: string }

const PERFILES_IA = [
  { id: 'adaptativo', texto: 'Adaptativo (cambia de plan)' },
  { id: 'codicioso', texto: 'Codicioso (va por la corona)' },
  { id: 'salidor', texto: 'Salidor (busca Darse Cuenta)' },
  { id: 'agresivo', texto: 'Agresivo (ataca al líder)' },
  { id: 'azar', texto: 'Al azar' },
];
const NOMBRES_IA = ['Paloma', 'Migue', 'Visto', 'Ghosty', 'Loli Bombing', 'Tito Breadcrumb'];
const MANIAS: Record<string, string> = {
  desinteres_selectivo: 'Desinterés Selectivo: quien tenga más Inversión cobra 1 menos por Capricho.',
  montana_rusa: 'Montaña Rusa: renta con 2 cartas iguales, pero una Crisis cuesta 3 🍞.',
  idas_y_vueltas: 'Idas y Vueltas: al cumplir con Excusa, barajá 1 de tu Inversión y robá 1.',
  peaje_validacion: 'Peaje de Validación: si el trato incluye PÚBLICO o ELOGIO, ambos ganan +1 🍞.',
  recaida: 'Recaída: podés pagar con 1 carta de tu Inversión; ese Capricho paga 2 menos.',
  premio_consuelo: 'Premio Consuelo: si te afecta un Histeriqueo y no lo cancelás, barajás 1 de tu Inversión o robás 1.',
  cotizacion_alta: 'Cotización Alta: el Mercado cuesta 3; si tu trato cambia 2+ cartas, robás 1.',
  fobia_compromiso: 'Fobia al Compromiso: límite de Inversión 3 para todos.',
};

/** Carta chica para la mesa. */
@Component({
  selector: 'app-carta-mini',
  template: `
    @if (c(); as c) {
      <div class="w-28 shrink-0 rounded-lg border bg-white p-1.5 text-left shadow-sm" [style.borderColor]="color()"
           [class.opacity-60]="c.boca_abajo" [title]="c.regla + (c.frase ? ' — “' + c.frase + '”' : '')">
        <div class="flex items-center justify-between text-[9px] font-bold tracking-wide" [style.color]="color()">
          <span>{{ familia() }}</span>@if (c.red_flag) {<span>🚩</span>}@if (c.boca_abajo) {<span>⬇ negación</span>}
        </div>
        <div class="mt-0.5 flex items-start gap-1"><span class="text-base leading-none">{{ c.icono }}</span>
          <span class="text-[11px] leading-tight font-semibold">{{ c.nombre }}@if (c.sub) {<span class="block text-[9px] font-medium" [style.color]="color()">{{ c.sub }}</span>}</span></div>
        @if (!compacta()) { <div class="mt-1 line-clamp-3 text-[9.5px] leading-snug text-stone-600">{{ c.regla }}</div> }
      </div>
    }
  `,
})
export class CartaMini {
  readonly c = input<CartaVista | null>(null);
  readonly compacta = input(false);
  protected readonly color = computed(() => (this.c()?.red_flag ? '#B82025' : COLOR_FAMILIA[this.c()?.familia ?? ''] ?? '#999'));
  protected readonly familia = computed(() => ({ ATENCION: 'ATENCIÓN', HISTERIQUEO: 'HISTERIQUEO', EXCUSAS: 'EXCUSAS', REALIDAD: 'REALIDAD' } as any)[this.c()?.familia ?? ''] ?? '');
}

@Component({
  selector: 'app-jugar',
  imports: [FormsModule, CartaMini],
  template: `
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="titulo-pagina">Jugar</h1>
        <p class="subtitulo">Probá Migajeros en la compu con las reglas reales del motor. Sumá jugadores humanos (se pasan la compu por turnos) y jugadores IA.</p>
      </div>
      @if (mesa()?.activa) {
        <div class="flex flex-wrap gap-2">
          <label class="btn-secundario cursor-pointer"><input type="checkbox" class="accent-bordo" [ngModel]="verTodo()" (ngModelChange)="verTodo.set($event)"> Ver todas las manos</label>
          <button class="btn-secundario" (click)="configurando.set(true)">Nueva partida</button>
          <button class="btn-peligro" (click)="cerrar()">Cerrar mesa</button>
        </div>
      }
    </div>

    @if (!mesa()?.activa || configurando()) {
      <!-- ============ ARMADO DE LA MESA ============ -->
      <section class="tarjeta mt-6">
        <h2 class="text-lg font-semibold">Jugadores ({{ asientos().length }}/6)</h2>
        <p class="text-sm text-stone-500">El orden de la lista es el orden de turno (J1 empieza). Entre 3 y 6 jugadores.</p>
        <div class="mt-4 space-y-2">
          @for (a of asientos(); track $index; let i = $index) {
            <div class="flex flex-wrap items-center gap-2 rounded-xl border border-stone-200 p-2">
              <span class="w-8 text-center font-bold text-bordo">J{{ i + 1 }}</span>
              <input class="entrada w-48" [ngModel]="a.nombre" (ngModelChange)="editar(i, 'nombre', $event)" placeholder="Nombre">
              <div class="flex overflow-hidden rounded-lg border border-stone-300 text-sm">
                <button class="px-3 py-1.5" [class]="a.tipo === 'humano' ? 'bg-bordo text-crema' : 'bg-white'" (click)="editar(i, 'tipo', 'humano')">🙋 Humano</button>
                <button class="px-3 py-1.5" [class]="a.tipo === 'ia' ? 'bg-bordo text-crema' : 'bg-white'" (click)="editar(i, 'tipo', 'ia')">🤖 IA</button>
              </div>
              @if (a.tipo === 'ia') {
                <select class="entrada w-60" [ngModel]="a.perfil" (ngModelChange)="editar(i, 'perfil', $event)">
                  @for (p of perfilesIa; track p.id) { <option [value]="p.id">{{ p.texto }}</option> }
                </select>
              }
              <div class="ml-auto flex gap-1">
                <button class="btn-secundario px-2 py-1" [disabled]="i === 0" (click)="mover(i, -1)" title="Subir">↑</button>
                <button class="btn-secundario px-2 py-1" [disabled]="i === asientos().length - 1" (click)="mover(i, 1)" title="Bajar">↓</button>
                <button class="btn-peligro px-2 py-1" [disabled]="asientos().length <= 3" (click)="quitar(i)">✕</button>
              </div>
            </div>
          }
        </div>
        <div class="mt-3 flex flex-wrap gap-2">
          <button class="btn-secundario" [disabled]="asientos().length >= 6" (click)="agregar('humano')">＋ Jugador humano</button>
          <button class="btn-secundario" [disabled]="asientos().length >= 6" (click)="agregar('ia')">＋ Jugador IA</button>
        </div>

        <div class="mt-6 grid gap-4 md:grid-cols-4">
          <label><span class="etiqueta">Variante de reglas</span>
            <select class="entrada mt-1" [ngModel]="variante()" (ngModelChange)="variante.set($event)">
              @for (v of store.nombresVariantes(); track v) { <option [value]="v">{{ v }}</option> }
            </select></label>
          <label><span class="etiqueta">Conquista</span>
            <select class="entrada mt-1" [ngModel]="conquista()" (ngModelChange)="conquista.set($event)">
              <option value="">Según la variante / al azar</option>
              @for (c of conquistas; track c[0]) { <option [value]="c[0]">{{ c[1] }}</option> }
            </select></label>
          <label><span class="etiqueta">Semilla (opcional)</span>
            <input type="number" class="entrada mt-1" placeholder="al azar" [ngModel]="semilla()" (ngModelChange)="semilla.set($event === '' || $event === null ? null : +$event)"></label>
          <div class="space-y-2 pt-6 text-sm">
            <label class="flex items-center gap-2"><input type="checkbox" class="size-4 accent-bordo" [ngModel]="pausaIa()" (ngModelChange)="pausaIa.set($event)"> Pausar después de cada turno IA</label>
            <label class="flex items-center gap-2"><input type="checkbox" class="size-4 accent-bordo" [ngModel]="sortear()" (ngModelChange)="sortear.set($event)"> Sortear el orden</label>
          </div>
        </div>
        <div class="mt-6 flex gap-2">
          <button class="btn-primario px-6 py-3 text-base" [disabled]="!store.online() || asientos().length < 3" (click)="empezar()">🎲 Empezar partida</button>
          @if (mesa()?.activa) { <button class="btn-secundario" (click)="configurando.set(false)">Volver a la partida</button> }
        </div>
      </section>
    } @else if (mesa(); as m) {
      <!-- ============ MESA ============ -->
      @if (m.terminada) {
        <section class="mt-6 rounded-2xl p-5 text-white shadow" [class]="m.tipo_victoria === 'darse_cuenta' ? 'bg-turquesa' : m.tipo_victoria === 'rey' ? 'bg-bordo' : 'bg-stone-600'">
          <div class="text-2xl font-bold">
            @if (m.tipo_victoria === 'rey') { 👑 {{ m.ganador }} es Rey de los Migajeros }
            @else if (m.tipo_victoria === 'darse_cuenta') { 💡 {{ m.ganador }} se dio cuenta y se fue. ¡Ganó! }
            @else { Partida terminada {{ m.error ? '(error: ' + m.error + ')' : '' }} }
          </div>
          <div class="mt-1 text-sm opacity-80">Ronda {{ m.ronda }} · semilla {{ m.semilla }}</div>
          <button class="btn mt-3 bg-white text-carbon" (click)="configurando.set(true)">Jugar otra</button>
        </section>
      }

      <!-- Barra de la mesa -->
      <div class="mt-4 flex flex-wrap gap-2 text-sm">
        <span class="chip bg-white px-3 py-1 shadow-sm">Ronda <b class="ml-1">{{ m.ronda }}</b></span>
        <span class="chip bg-white px-3 py-1 shadow-sm">🍞 Banco <b class="ml-1">{{ m.banco }}</b></span>
        <span class="chip bg-white px-3 py-1 shadow-sm">🂠 Mazo <b class="ml-1">{{ m.mazo }}</b></span>
        <span class="chip bg-white px-3 py-1 shadow-sm">👑 Meta <b class="ml-1">{{ m.reglas.meta }}</b></span>
        <span class="chip bg-white px-3 py-1 shadow-sm">💡 Salir: {{ m.reglas.rf_salir }} 🚩 · ≤{{ m.reglas.migajas_salir >= 99 ? '∞' : m.reglas.migajas_salir }} 🍞 · sin Inversión · no líder</span>
        <span class="chip bg-white px-3 py-1 shadow-sm">Inversión máx. {{ m.reglas.limite_inversion }} · mano máx. {{ m.reglas.mano_max }}</span>
      </div>

      <div class="mt-4 grid gap-4 xl:grid-cols-[1fr_360px]">
        <div class="space-y-4">
          <!-- Decisión pendiente -->
          @if (m.pendiente; as p) {
            <section class="tarjeta border-2 border-bordo/40">
              @if (requiereCambio(p)) {
                <div class="py-6 text-center">
                  <div class="text-sm text-stone-500">Pasale la compu a</div>
                  <div class="text-3xl font-extrabold text-bordo">{{ p.nombre }}</div>
                  <button class="btn-primario mt-4" (click)="confirmado.set(p.jugador)">Soy {{ p.nombre }}, mostrar mis cartas</button>
                </div>
              } @else {
                <div class="text-xs font-bold tracking-wide text-bordo uppercase">{{ p.nombre ? 'Decide ' + p.nombre : 'Turno de la IA' }}</div>
                <h2 class="mt-1 text-lg font-semibold">{{ p.texto }}</h2>
                @if (p.tipo === 'trato') {
                  <div class="mt-3 grid gap-3 md:grid-cols-4">
                    <label><span class="etiqueta">Con</span>
                      <select class="entrada mt-1" [ngModel]="trato().socio" (ngModelChange)="setTrato('socio', +$event)">
                        @for (o of p.extra.otros; track o.idx) { <option [value]="o.idx">{{ o.nombre }} ({{ o.migajas }} 🍞)</option> }
                      </select></label>
                    <label><span class="etiqueta">Le pedís</span>
                      <select class="entrada mt-1" [ngModel]="trato().pide" (ngModelChange)="setTrato('pide', $event)">
                        <option value="">—</option>
                        @for (c of cartasDe(p, trato().socio); track c.uid) { <option [value]="c.uid">{{ c.icono }} {{ c.nombre }} {{ c.sub }}</option> }
                      </select></label>
                    <label><span class="etiqueta">Le das</span>
                      <select class="entrada mt-1" [ngModel]="trato().da" (ngModelChange)="setTrato('da', $event)">
                        <option value="">Ninguna carta</option>
                        @for (c of p.extra.mis_cartas; track c.uid) { <option [value]="c.uid">{{ c.icono }} {{ c.nombre }} {{ c.sub }}</option> }
                      </select></label>
                    <label><span class="etiqueta">+ Migajas</span>
                      <input type="number" min="0" [max]="p.extra.mis_migajas" class="entrada mt-1" [ngModel]="trato().migajas" (ngModelChange)="setTrato('migajas', +$event)"></label>
                  </div>
                  <p class="mt-2 text-xs text-stone-500">Para probar se ven las cartas del otro; en mesa real preguntás "¿quién tiene...?". Si acepta, tu socio cobra el Bono de Trato.</p>
                  <div class="mt-3 flex flex-wrap gap-2">
                    <button class="btn-primario" [disabled]="!trato().pide || (!trato().da && !trato().migajas)" (click)="responder(p, { accion: 'proponer', socio: trato().socio, pide: trato().pide, da: trato().da || null, migajas: trato().migajas })">🤝 Proponer trato</button>
                    @if (p.extra.trueque) {
                      <button class="btn-secundario" (click)="responder(p, { accion: 'trueque', descartar: [] })" [title]="'Descartás tus 2 peores cartas y tomás ' + p.extra.trueque.nombre">Trueque de Descarte (tomar {{ p.extra.trueque.nombre }})</button>
                    }
                    <button class="btn-secundario" (click)="responder(p, { accion: 'pasar' })">No negociar</button>
                  </div>
                } @else {
                  @for (g of grupos(p); track g.nombre) {
                    @if (g.nombre) { <div class="mt-3 text-xs font-semibold text-stone-500">{{ g.nombre }}</div> }
                    <div class="mt-1 flex flex-wrap gap-2">
                      @for (o of g.opciones; track o.id) {
                        <button class="rounded-xl border px-3 py-2 text-left text-sm transition hover:-translate-y-0.5 hover:shadow"
                                [class]="estiloOpcion(o, p)" (click)="responder(p, o.id)" [title]="o.detalle || ''">
                          <span class="font-semibold">{{ o.texto }}</span>
                          @if (o.detalle) { <span class="block max-w-xs text-xs text-stone-500">{{ o.detalle }}</span> }
                        </button>
                      }
                    </div>
                  }
                }
              }
            </section>
          } @else if (!m.terminada) {
            <section class="tarjeta text-sm text-stone-500">La IA está jugando…</section>
          }

          <!-- Jugadores -->
          <div class="grid gap-3 lg:grid-cols-2">
            @for (j of m.jugadores; track j.idx) {
              <section class="tarjeta p-4" [class.ring-2]="j.turno" [class.ring-bordo]="j.turno">
                <div class="flex items-center justify-between gap-2">
                  <div class="font-semibold">{{ j.turno ? '▶ ' : '' }}{{ j.nombre }}
                    @if (j.lider) { <span class="chip ml-1 bg-alerta/30">👑 líder</span> }
                    @if (j.protegido) { <span class="chip ml-1 bg-turquesa/15 text-turquesa">🔒 protegido</span> }
                    @if (j.necesito_tiempo) { <span class="chip ml-1 bg-mostaza/15 text-mostaza">⏳ Necesito tiempo</span> }
                  </div>
                  <div class="text-xl font-extrabold tabular-nums">{{ j.migajas }} 🍞</div>
                </div>
                <div class="mt-1 h-1.5 overflow-hidden rounded-full bg-stone-100"><div class="h-full bg-alerta" [style.width.%]="100 * j.migajas / m.reglas.meta"></div></div>

                <div class="mt-3 text-xs font-semibold text-stone-500">Mano ({{ j.mano_n }})
                  @if (j.red_flags !== null) { · 🚩 {{ j.red_flags }} Red Flags }
                  @if (j.puede_salir) { <span class="text-turquesa">· ¡puede Darse Cuenta!</span> }</div>
                <div class="mt-1 flex gap-1.5 overflow-x-auto pb-1">
                  @if (j.mano && !ocultar(j)) {
                    @for (c of j.mano; track c.uid) { <app-carta-mini [c]="c" /> }
                  } @else {
                    @for (x of rango(j.mano_n); track x) { <div class="h-16 w-11 shrink-0 rounded-lg border border-bordo/30 bg-bordo/10"></div> }
                  }
                  @if (j.borrador) {
                    <div class="ml-2 border-l border-dashed pl-2">
                      <div class="text-[10px] text-stone-400">Borrador</div>
                      @if (j.borrador === true || ocultar(j)) { <div class="h-16 w-11 rounded-lg border-2 border-dashed border-bordo/40"></div> }
                      @else { <app-carta-mini [c]="$any(j.borrador)" [compacta]="true" /> }
                    </div>
                  }
                </div>

                <div class="mt-2 text-xs font-semibold text-stone-500">Inversión ({{ j.inversion.length }}/{{ m.reglas.limite_inversion }})
                  @if (j.renta.length) { <span class="text-turquesa">· cobra renta</span> }</div>
                <div class="mt-1 flex flex-wrap gap-1.5">
                  @for (c of j.inversion; track c.uid) { <app-carta-mini [c]="c" [compacta]="true" /> }
                  @if (!j.inversion.length) { <span class="text-xs text-stone-400">vacía</span> }
                </div>
              </section>
            }
          </div>

          <!-- Mercado y Archivo -->
          <section class="tarjeta p-4">
            <div class="flex flex-wrap gap-6">
              <div><div class="text-xs font-semibold text-stone-500">Mercado ({{ m.reglas.costo_mercado }} 🍞)</div>
                <div class="mt-1 flex gap-1.5">@for (c of m.mercado; track c.uid) { <app-carta-mini [c]="c" /> }</div></div>
              <div><div class="text-xs font-semibold text-stone-500">Archivo del Chat ({{ m.archivo_n }})</div>
                <div class="mt-1">@if (m.archivo_top) { <app-carta-mini [c]="m.archivo_top" /> } @else { <span class="text-xs text-stone-400">vacío</span> }</div></div>
            </div>
          </section>
        </div>

        <!-- Conquista y registro -->
        <aside class="space-y-4">
          <section class="tarjeta p-4">
            <div class="flex items-center justify-between text-xs font-bold tracking-wide text-bordo">👑 LA CONQUISTA <span class="text-alerta">{{ estrellas(m.conquista.dificultad) }}</span></div>
            <h3 class="mt-1 text-lg font-bold">{{ m.conquista.nombre }}</h3>
            <div class="mt-2 space-y-1.5">
              @for (c of m.conquista.caprichos; track c.n) {
                <div class="flex items-center justify-between gap-2 rounded-lg bg-crema px-2 py-1.5 text-sm">
                  <span><b class="text-bordo">C{{ c.n }}</b> {{ c.pide }}{{ c.distintas ? ' (distintas)' : '' }}{{ c.incluye ? ' (1 ' + c.incluye.join('/') + ')' : '' }}</span>
                  <b>{{ c.paga }} 🍞</b>
                </div>
              }
            </div>
            <p class="mt-2 rounded-lg border border-turquesa/40 p-2 text-xs"><b class="text-turquesa">Manía:</b> {{ mania(m.conquista.mania) }}</p>
          </section>
          <section class="tarjeta p-4">
            <h3 class="font-semibold">Registro</h3>
            <div class="mt-2 max-h-[560px] space-y-0.5 overflow-y-auto text-xs" #registro>
              @for (l of logInvertido(); track $index) {
                <div [class]="claseLog(l)">{{ l }}</div>
              }
            </div>
          </section>
        </aside>
      </div>
    }
  `,
})
export class JugarPagina {
  protected readonly store = inject(ConfigStore);
  private readonly http = inject(HttpClient);
  protected readonly perfilesIa = PERFILES_IA;
  protected readonly conquistas = Object.entries(NOMBRES_CONQUISTA);

  protected readonly asientos = signal<Asiento[]>([
    { nombre: 'Yo', tipo: 'humano', perfil: 'adaptativo' },
    { nombre: 'Paloma', tipo: 'ia', perfil: 'codicioso' },
    { nombre: 'Migue', tipo: 'ia', perfil: 'salidor' },
    { nombre: 'Visto', tipo: 'ia', perfil: 'agresivo' },
  ]);
  protected readonly variante = signal('v1_3_oficial');
  protected readonly conquista = signal('ex_vuelve');
  protected readonly semilla = signal<number | null>(null);
  protected readonly pausaIa = signal(true);
  protected readonly sortear = signal(false);
  protected readonly configurando = signal(false);
  protected readonly verTodo = signal(false);
  protected readonly confirmado = signal<number | null>(null);
  protected readonly mesa = signal<EstadoMesa | null>(null);
  protected readonly trato = signal<{ socio: number; pide: string; da: string; migajas: number }>({ socio: -1, pide: '', da: '', migajas: 0 });
  private enviando = false;

  protected readonly logInvertido = computed(() => [...(this.mesa()?.log ?? [])].reverse());
  private readonly humanos = computed(() => (this.mesa()?.jugadores ?? []).filter((j) => j.humano).length);

  constructor() {
    const t = setInterval(() => void this.refrescar(), 700);
    inject(DestroyRef).onDestroy(() => clearInterval(t));
    void this.refrescar();
    // al llegar una pregunta de trato, preselecciona el primer socio
    effect(() => {
      const p = this.mesa()?.pendiente;
      if (p?.tipo === 'trato' && !p.extra.otros.some((o: any) => o.idx === this.trato().socio)) {
        this.trato.set({ socio: p.extra.otros[0]?.idx ?? -1, pide: '', da: '', migajas: 0 });
      }
    });
  }

  async refrescar(): Promise<void> {
    if (this.enviando || this.store.online() === false) return;
    try {
      const e = await firstValueFrom(this.http.get<EstadoMesa>(`/api/mesa/estado${this.verTodo() ? '?ver_todo=1' : ''}`));
      this.mesa.set(e);
    } catch { /* servidor caído: lo indica la barra lateral */ }
  }

  // ---- armado
  editar(i: number, campo: keyof Asiento, v: string): void {
    this.asientos.update((a) => a.map((x, k) => (k === i ? { ...x, [campo]: v } : x)));
  }
  agregar(tipo: 'humano' | 'ia'): void {
    const usados = new Set(this.asientos().map((a) => a.nombre));
    const nombre = tipo === 'ia' ? (NOMBRES_IA.find((n) => !usados.has(n)) ?? `IA ${this.asientos().length + 1}`) : `Jugador ${this.asientos().length + 1}`;
    this.asientos.update((a) => [...a, { nombre, tipo, perfil: 'adaptativo' }]);
  }
  quitar(i: number): void { this.asientos.update((a) => a.filter((_, k) => k !== i)); }
  mover(i: number, d: number): void {
    this.asientos.update((a) => { const b = [...a]; [b[i], b[i + d]] = [b[i + d], b[i]]; return b; });
  }

  async empezar(): Promise<void> {
    try {
      await firstValueFrom(this.http.post('/api/mesa/nueva', {
        variante: this.variante(), conquista: this.conquista() || null, semilla: this.semilla(),
        pausa_ia: this.pausaIa(), sortear: this.sortear(), jugadores: this.asientos(),
      }));
      this.configurando.set(false);
      this.confirmado.set(null);
      setTimeout(() => void this.refrescar(), 150);
    } catch (e: any) {
      this.store.avisar('error', e?.error?.error ?? 'No se pudo crear la mesa');
    }
  }

  async cerrar(): Promise<void> {
    await firstValueFrom(this.http.post('/api/mesa/cerrar', {}));
    this.mesa.set(null);
  }

  // ---- decisiones
  async responder(p: Pendiente, respuesta: unknown): Promise<void> {
    this.enviando = true;
    try {
      await firstValueFrom(this.http.post('/api/mesa/responder', { id: p.id, respuesta }));
    } catch (e: any) {
      this.store.avisar('error', e?.error?.error ?? 'No se pudo enviar la respuesta');
    } finally {
      this.enviando = false;
      void this.refrescar();
    }
  }

  setTrato(campo: string, v: any): void {
    this.trato.update((t) => ({ ...t, [campo]: v, ...(campo === 'socio' ? { pide: '' } : {}) }));
  }
  cartasDe(p: Pendiente, idx: number): CartaVista[] {
    return p.extra.otros.find((o: any) => o.idx === idx)?.cartas ?? [];
  }

  /** Con 2+ humanos, antes de mostrar una decisión se pide pasar la compu (para no ver cartas ajenas). */
  requiereCambio(p: Pendiente): boolean {
    return this.humanos() > 1 && p.jugador !== null && p.jugador !== this.confirmado() && !this.verTodo();
  }
  ocultar(j: JugadorVista): boolean {
    const p = this.mesa()?.pendiente;
    return !!p && this.requiereCambio(p) && j.idx === p.jugador;
  }

  grupos(p: Pendiente): { nombre: string; opciones: Opcion[] }[] {
    const g: { nombre: string; opciones: Opcion[] }[] = [];
    for (const o of p.opciones) {
      const n = o.grupo ?? '';
      let x = g.find((y) => y.nombre === n);
      if (!x) g.push((x = { nombre: n, opciones: [] }));
      x.opciones.push(o);
    }
    return g;
  }

  estiloOpcion(o: Opcion, p: Pendiente): string {
    if (o.grupo === 'Ganar') return 'border-turquesa bg-turquesa text-white';
    if (o.grupo === 'Caprichos') return 'border-alerta bg-alerta/15';
    if (o.grupo === 'Fin' || o.id === 'no' || p.tipo === 'continuar') return 'border-stone-300 bg-white';
    if (o.grupo === 'Cartas') return 'border-bordo/40 bg-bordo/5';
    return 'border-stone-300 bg-white';
  }

  claseLog(l: string): string {
    if (l.includes('👑') || l.includes('🚪') || l.includes('💡')) return 'font-bold text-bordo';
    if (l.includes('— Turno de')) return 'mt-1 border-t border-stone-100 pt-1 font-semibold text-stone-700';
    if (l.includes('💥')) return 'font-semibold text-rojo';
    if (l.includes('🤝')) return 'text-mostaza';
    if (l.includes('⚡') || l.includes('⏳')) return 'text-turquesa';
    return 'text-stone-600';
  }

  mania(id: string): string { return MANIAS[id] ?? id; }
  estrellas(n: number): string { return '★'.repeat(n || 0) + '☆'.repeat(Math.max(0, 5 - (n || 0))); }
  rango(n: number): number[] { return Array.from({ length: n }, (_, i) => i); }
}

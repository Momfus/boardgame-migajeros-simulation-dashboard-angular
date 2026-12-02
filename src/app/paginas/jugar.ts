/* eslint-disable @typescript-eslint/no-explicit-any */
import { HttpClient } from '@angular/common/http';
import { Component, DestroyRef, computed, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { NOMBRES_CONQUISTA } from '../core/campos';
import { ConfigStore } from '../core/config-store';
import { COLOR_FAMILIA } from '../core/tipos';
import { Ayuda, PalomaGuia } from '../shared/ayuda';
import { AVATARES, Paloma, avatarPorId } from '../shared/paloma';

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
interface Asiento { nombre: string; tipo: 'humano' | 'ia'; perfil: string; avatar: string }

const CLAVE_AVATARES = 'migajeros.avatares';
const CLAVE_RELOJ = 'migajeros.reloj';
/** Reloj de partida: cuándo empezó la mesa (y cuándo terminó, si ya terminó). */
interface RelojMesa { clave: string; inicio: number; fin: number | null }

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
  montana_rusa: 'Montaña Rusa: renta con 2 cartas en un mismo montón, pero una Crisis cuesta 3 🍞.',
  idas_y_vueltas: 'Idas y Vueltas: al cumplir con Excusa, barajá 1 de tu Inversión y robá 1.',
  peaje_validacion: 'Peaje de Validación: si el trato incluye PÚBLICO o ELOGIO, ambos ganan +1 🍞.',
  recaida: 'Recaída: podés pagar con 1 carta boca arriba de tu Inversión; ese Capricho paga 2 menos.',
  premio_consuelo: 'Premio Consuelo: si te afecta un Histeriqueo y no lo cancelás, barajás 1 de tu Inversión o robás 1.',
  cotizacion_alta: 'Cotización Alta: el Mercado cuesta 3; si tu trato cambia 2+ cartas, robás 1.',
  fobia_compromiso: 'Fobia al Compromiso: límite de Inversión 3 para todos.',
};

/** Carta chica para la mesa. */
@Component({
  selector: 'app-carta-mini',
  template: `
    @if (c(); as c) {
      <div class="carta-mesa aparece relative w-28 shrink-0 overflow-hidden rounded-lg border-2 bg-white p-1.5 pt-2 text-left shadow-sm" [style.borderColor]="color()"
           [class.opacity-60]="c.boca_abajo" [title]="c.regla + (c.frase ? ' — “' + c.frase + '”' : '')">
        <div class="absolute inset-x-0 top-0 h-1" [style.background]="color()"></div>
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

/** Dorso de carta: bordó con la paloma coronada, como el reverso impreso. */
@Component({
  selector: 'app-dorso',
  imports: [Paloma],
  template: `
    <div class="dorso-carta relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg border-2 border-alerta/70 shadow-sm"
         [style.width.px]="ancho()" [style.height.px]="ancho() * 1.4" [style.transform]="'rotate(' + giro() + 'deg)'">
      <app-paloma avatar="reina" [tam]="ancho() * 0.8" />
    </div>
  `,
})
export class Dorso {
  readonly ancho = input(44);
  readonly giro = input(0);
}

@Component({
  selector: 'app-jugar',
  imports: [FormsModule, CartaMini, Dorso, Paloma, Ayuda, PalomaGuia],
  template: `
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="titulo-pagina">Jugar</h1>
        <p class="subtitulo">Probá Migajeros en la compu con las reglas reales del motor. Sumá jugadores humanos (se pasan la compu por turnos) y jugadores IA.</p>
      </div>
      @if (mesa()?.activa) {
        <div class="flex flex-wrap gap-2">
          @if (turnoHumano(); as t) {
            @if (!verTodo()) {
              @if (ocultar(t)) {
                <button class="btn-primario" (click)="mostrarTurno()" title="Muestra la mano (y el Borrador, si se juega «Chat privado») de quien tiene el turno">👁 Mostrar cartas de {{ t.nombre }}</button>
              } @else {
                <button class="btn-secundario" (click)="ocultarTurno()" title="Tapa las cartas para pasar la compu sin que se vean">🙈 Ocultar cartas de {{ t.nombre }}</button>
              }
            }
          }
          <label class="btn-secundario cursor-pointer"><input type="checkbox" class="accent-bordo" [ngModel]="verTodo()" (ngModelChange)="verTodo.set($event)"> Ver todas las manos</label>
          <button class="btn-secundario" (click)="configurando.set(true)">Nueva partida</button>
          <button class="btn-peligro" (click)="cerrar()">Cerrar mesa</button>
        </div>
      }
    </div>

    @if (!mesa()?.activa || configurando()) {
      <!-- ============ ARMADO DE LA MESA ============ -->
      <app-paloma-guia [consejos]="consejosArmado" />
      <section class="tarjeta mt-6">
        <h2 class="text-lg font-semibold">Jugadores ({{ asientos().length }}/6)
          <app-ayuda texto="Cada asiento es una persona (se pasan la compu en su turno) o una IA con un perfil de juego. Tocá la paloma para elegir el avatar." /></h2>
        <p class="text-sm text-stone-500">El orden de la lista es el orden de turno (J1 empieza). Entre 3 y 6 jugadores.</p>
        <div class="mt-4 space-y-2">
          @for (a of asientos(); track $index; let i = $index) {
            <div class="flex flex-wrap items-center gap-2 rounded-xl border border-stone-200 p-2">
              <span class="w-8 text-center font-bold text-bordo">J{{ i + 1 }}</span>
              <div class="relative">
                <button type="button" class="rounded-full border-2 border-transparent bg-crema p-0.5 hover:border-bordo/50" [class.border-bordo]="eligiendo() === i"
                        (click)="eligiendo.set(eligiendo() === i ? null : i)" [title]="'Avatar: ' + avatarDe(a.avatar).nombre + ' (tocá para cambiarlo)'">
                  <app-paloma [avatar]="a.avatar" [tam]="40" />
                </button>
                @if (eligiendo() === i) {
                  <div class="absolute top-12 left-0 z-40 w-[22rem] rounded-2xl border border-stone-200 bg-white p-3 shadow-xl">
                    <div class="mb-2 text-xs font-semibold text-stone-500">Elegí la paloma de {{ a.nombre || 'J' + (i + 1) }}</div>
                    <div class="grid grid-cols-4 gap-2">
                      @for (av of avatares; track av.id) {
                        <button type="button" class="flex flex-col items-center rounded-xl border p-1 text-[10px] leading-tight hover:bg-crema"
                                [class]="a.avatar === av.id ? 'border-bordo bg-bordo/5' : 'border-transparent'" [class.opacity-40]="usadoPorOtro(av.id, i)"
                                [title]="av.nombre + ': «' + av.frase + '»' + (usadoPorOtro(av.id, i) ? ' (ya la eligió otro jugador)' : '')"
                                (click)="editar(i, 'avatar', av.id); eligiendo.set(null)">
                          <app-paloma [avatar]="av.id" [tam]="48" /><span class="mt-0.5 text-center">{{ av.nombre }}</span>
                        </button>
                      }
                    </div>
                  </div>
                }
              </div>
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

        <div class="mt-6">
          <span class="etiqueta">¿Qué partida juegan? <app-ayuda texto="Atajo para elegir la variante. «Amor Fugaz» es el mismo juego con menos piezas: meta 22, salís con 2 Red Flags (3 en 5–6 jugadores) sin tope de Migajas, sin Manía ni Releer el Chat. Ideal para la primera vez, con El Casi Algo." /></span>
          <div class="mt-1 grid gap-2 sm:grid-cols-2">
            <button type="button" class="rounded-xl border-2 p-3 text-left transition hover:-translate-y-0.5 hover:shadow"
                    [class]="variante() === varianteFugaz ? 'border-coral bg-coral/10' : 'border-stone-200 bg-white'" (click)="elegirModo('fugaz')">
              <div class="font-semibold">💘 Amor Fugaz <span class="text-xs font-normal text-stone-500">(introductorio, ~15 min con 3–4)</span></div>
              <div class="text-xs text-stone-500">Meta 22, salís con 2 🚩 (3 en 5–6). Sin Manía ni Releer el Chat. Se explica en 3 minutos.</div>
            </button>
            <button type="button" class="rounded-xl border-2 p-3 text-left transition hover:-translate-y-0.5 hover:shadow"
                    [class]="variante() === varianteOficial ? 'border-bordo bg-bordo/5' : 'border-stone-200 bg-white'" (click)="elegirModo('completo')">
              <div class="font-semibold">💍 Juego completo <span class="text-xs font-normal text-stone-500">(reglamento v1.7)</span></div>
              <div class="text-xs text-stone-500">Meta impresa en la Conquista, salís con 3 🚩, con Manía y Releer el Chat.</div>
            </button>
          </div>
        </div>
        <div class="mt-4 grid gap-4 md:grid-cols-4">
          <label><span class="etiqueta">Variante de reglas <app-ayuda texto="Qué reglas usa la partida. v1_7_oficial es el reglamento vigente (v1.7); v1_7_amor_fugaz es el modo introductorio; v1_7_chat_privado agrega el Borrador; las demás son para comparar o las que creaste en Variantes." /></span>
            <select class="entrada mt-1" [ngModel]="variante()" (ngModelChange)="variante.set($event)">
              @for (v of store.nombresVariantes(); track v) { <option [value]="v">{{ v }}</option> }
            </select></label>
          <label><span class="etiqueta">Conquista <app-ayuda texto="La carta del centro: pide Caprichos y paga Migajas. El Casi Algo es la recomendada para la primera partida (la más pareja)." /></span>
            <select class="entrada mt-1" [ngModel]="conquista()" (ngModelChange)="conquista.set($event)">
              <option value="">Según la variante / al azar</option>
              @for (c of conquistas; track c[0]) { <option [value]="c[0]">{{ c[1] }}</option> }
            </select></label>
          <label><span class="etiqueta">Semilla (opcional) <app-ayuda texto="Con la misma semilla, el mazo se mezcla igual: sirve para repetir una partida. Vacía = al azar." /></span>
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
        <section class="aparece relative mt-6 overflow-hidden rounded-2xl p-5 text-white shadow-lg" [class]="m.tipo_victoria === 'darse_cuenta' ? 'bg-turquesa' : m.tipo_victoria === 'rey' ? 'bg-bordo' : 'bg-stone-600'">
          <div class="pointer-events-none absolute inset-0" aria-hidden="true">
            @for (x of lluvia; track x.i) { <span class="migaja-cae absolute -top-6 text-xl" [style.left.%]="x.izq" [style.animationDelay.s]="x.demora">{{ m.tipo_victoria === 'darse_cuenta' ? '💡' : '🍞' }}</span> }
          </div>
          <div class="text-2xl font-bold">
            @if (m.tipo_victoria === 'rey') { 👑 {{ m.ganador }} es Rey de los Migajeros }
            @else if (m.tipo_victoria === 'darse_cuenta') { 💡 {{ m.ganador }} se dio cuenta y se fue. ¡Ganó! }
            @else { Partida terminada {{ m.error ? '(error: ' + m.error + ')' : '' }} }
          </div>
          <div class="mt-1 text-sm opacity-80">Ronda {{ m.ronda }} · semilla {{ m.semilla }}</div>
          <button class="btn mt-3 bg-white text-carbon" (click)="configurando.set(true)">Jugar otra</button>
        </section>
      }

      @if (anuncio(); as a) {
        <div class="anuncio-turno pointer-events-none fixed top-20 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-2xl bg-bordo px-5 py-3 text-crema shadow-2xl">
          <app-paloma [avatar]="a.avatar" [tam]="44" [animado]="true" /><div><div class="text-xs tracking-widest text-alerta uppercase">Ronda {{ a.ronda }}</div><div class="text-lg font-extrabold">Turno de {{ a.nombre }}</div></div>
        </div>
      }
      @if (esAmorFugaz(m)) {
        <div class="mt-4 inline-flex items-center gap-2 rounded-xl border border-coral/40 bg-coral/10 px-3 py-1.5 text-sm text-carbon">
          💘 <b>Modo Amor Fugaz:</b> meta 22, sin Manía y sin Releer el Chat.
        </div>
      }
      <!-- Barra de la mesa -->
      <div class="mt-4 flex flex-wrap gap-2 text-sm">
        <span class="chip bg-white px-3 py-1 text-stone-500 shadow-sm tabular-nums" title="Tiempo desde que empezó la mesa. Sirve para medir el ritmo en las pruebas: la meta es que la partida entre en 30 minutos.">⏱ {{ reloj() }}</span>
        <span class="chip bg-white px-3 py-1 shadow-sm">Ronda <b class="ml-1">{{ m.ronda }}</b><app-ayuda texto="Una ronda es una vuelta completa a la mesa: cada jugador juega un turno." /></span>
        <span class="chip bg-white px-3 py-1 shadow-sm">🍞 Banco <b class="ml-1">{{ m.banco }}</b><app-ayuda texto="Las Migajas que no tiene nadie. Los pagos salen de acá y las pérdidas vuelven acá. Si no alcanza para un pago, lo que falta lo paga el líder." /></span>
        <span class="chip bg-white px-3 py-1 shadow-sm">🂠 Mazo <b class="ml-1">{{ m.mazo }}</b><app-ayuda texto="Cartas por robar. Si se acaba, se mezcla el Archivo y se arma un mazo nuevo." /></span>
        <span class="chip bg-white px-3 py-1 shadow-sm">👑 Meta <b class="ml-1">{{ m.reglas.meta }}</b><app-ayuda texto="Quien llega a esta cantidad de Migajas gana al instante como Rey de los Migajeros (v1.7: la meta impresa en la Conquista para esta cantidad de jugadores; en Amor Fugaz, 22)." /></span>
        <span class="chip bg-white px-3 py-1 shadow-sm">💡 Salir: {{ m.reglas.rf_salir }} 🚩 · ≤{{ m.reglas.migajas_salir >= 99 ? '∞' : m.reglas.migajas_salir }} 🍞 · sin Inversión · no líder<app-ayuda texto="Para ganar con Darse Cuenta (modo A) necesitás estas Red Flags en mano, no pasarte del tope de Migajas, tener la Inversión vacía y no ser el líder." /></span>
        <span class="chip bg-white px-3 py-1 shadow-sm">Inversión máx. {{ m.reglas.limite_inversion }} · mano máx. {{ m.reglas.mano_max }}<app-ayuda texto="Si entra una carta más que el máximo de Inversión, hay Crisis de Papelón: conservás 1, el resto vuelve al mazo y pagás 1 Migaja al Banco (Montaña Rusa: 3). Al cerrar el turno te quedás con la mano máxima (+1 en el Borrador, solo en la variante «Chat privado»)." /></span>
      </div>

      <div class="mt-4 grid gap-4 xl:grid-cols-[1fr_360px]">
        <div class="space-y-4">
          <!-- Decisión pendiente -->
          @if (m.pendiente; as p) {
            <section class="tarjeta border-2 border-bordo/40">
              @if (requiereCambio(p)) {
                <div class="aparece py-6 text-center">
                  <div class="flex justify-center -space-x-3">
                    @for (g of [-12, -4, 4, 12]; track g) { <app-dorso [ancho]="48" [giro]="g" /> }
                  </div>
                  @if (humanosEnMesa() > 1) {
                    <div class="mt-3 text-sm text-stone-500">Pasale la compu a</div>
                    <div class="text-3xl font-extrabold text-bordo">{{ p.nombre }}</div>
                    <button class="btn-primario mt-4" (click)="soy(p.jugador)">Soy {{ p.nombre }}, mostrar mis cartas</button>
                  } @else {
                    <div class="mt-3 text-2xl font-extrabold text-bordo">Tu mano está oculta</div>
                    <div class="text-sm text-stone-500">Mostrala cuando nadie esté mirando (o cuando no te importe).</div>
                    <button class="btn-primario mt-4" (click)="soy(p.jugador)">👁 Mostrar mi mano</button>
                  }
                </div>
              } @else {
                <div class="text-xs font-bold tracking-wide text-bordo uppercase">{{ p.nombre ? 'Decide ' + p.nombre : 'Turno de la IA' }}</div>
                <h2 class="mt-1 text-lg font-semibold">{{ p.texto }}</h2>
                @if (p.tipo === 'promesa') { <p class="mt-1 text-xs text-stone-500">Cumplir es opcional (como en la vida real). Eso sí: la mesa se acuerda.</p> }
                @if (p.tipo === 'trato') {
                  <p class="mt-2 rounded-lg border border-alerta/50 bg-alerta/10 px-3 py-2 text-xs text-carbon">👀 <b>Regla del visto:</b> ofrecé; si el otro no contesta mientras contás hasta 10, te clavó el visto y no hay trato. Una sola contraoferta.</p>
                  <div class="mt-3 grid gap-3" [class]="hayPromesas(m) ? 'md:grid-cols-5' : 'md:grid-cols-4'">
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
                    @if (hayPromesas(m)) {
                      <label><span class="etiqueta">🤞 Promesa (🍞 después) <app-ayuda texto="Migajas que prometés pagar al empezar tu próximo turno (0 a 5). Nada obliga a cumplir: decidís en ese momento (como en la vida real)." /></span>
                        <input type="number" min="0" max="5" class="entrada mt-1" [ngModel]="trato().promesa" (ngModelChange)="setTrato('promesa', Math.max(0, Math.min(5, +$event || 0)))"></label>
                    }
                  </div>
                  <p class="mt-2 text-xs text-stone-500">Para probar se ven las cartas del otro; en mesa real preguntás "¿quién tiene...?". Si acepta, tu socio cobra el Bono de Trato (si el Banco está vacío, no hay Bono).@if (hayPromesas(m)) { Podés prometer lo que quieras: solo se entrega lo que das ahora; la promesa se decide en tu próximo turno. }</p>
                  <div class="mt-3 flex flex-wrap gap-2">
                    <button class="btn-primario" [disabled]="!trato().pide || (!trato().da && !trato().migajas && !(hayPromesas(m) && trato().promesa))" (click)="responder(p, { accion: 'proponer', socio: trato().socio, pide: trato().pide, da: trato().da || null, migajas: trato().migajas, promesa: hayPromesas(m) ? trato().promesa : 0 })">🤝 Proponer trato</button>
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
                          <span class="font-semibold">@if (p.tipo === 'promesa') { {{ o.id === 'si' ? '💌' : '💔' }} }{{ o.texto }}</span>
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
              <section class="tarjeta p-4 transition-all duration-300" [class.ring-2]="j.turno" [class.ring-bordo]="j.turno" [class.turno-brilla]="j.turno">
                <div class="flex items-center justify-between gap-2">
                  <div class="flex flex-wrap items-center gap-1 font-semibold"><app-paloma [avatar]="avatarJugador(j)" [tam]="38" [fondo]="j.turno ? '#FAF3E8' : null" [animado]="j.turno" />{{ j.turno ? '▶ ' : '' }}{{ j.nombre }}
                    @if (j.lider) { <span class="chip ml-1 bg-alerta/30">👑 líder</span> }
                    @if (j.protegido) { <span class="chip ml-1 bg-turquesa/15 text-turquesa">🔒 protegido</span> }
                    @if (j.necesito_tiempo) { <span class="chip ml-1 bg-mostaza/15 text-mostaza">⏳ Necesito tiempo</span> }
                  </div>
                  <div class="flex items-center gap-2">
                    @if (j.turno && j.humano && !verTodo()) {
                      <button class="rounded-lg border border-stone-300 bg-white px-2 py-0.5 text-xs" (click)="ocultar(j) ? mostrarTurno() : ocultarTurno()"
                              [title]="ocultar(j) ? 'Mostrar tus cartas' : 'Tapar tus cartas'">{{ ocultar(j) ? '👁 Mostrar' : '🙈 Ocultar' }}</button>
                    }
                    <div class="relative text-xl font-extrabold tabular-nums">
                      @if (deltas()[j.idx]; as d) {
                        @if (d.v !== 0) { <span class="flota-migajas absolute -top-5 right-0 text-sm font-bold" [class]="d.v > 0 ? 'text-turquesa' : 'text-rojo'">{{ d.v > 0 ? '+' + d.v : d.v }} 🍞</span> }
                      }
                      <span [class.salta]="!!deltas()[j.idx]?.v">{{ j.migajas }} 🍞</span>
                    </div>
                  </div>
                </div>
                <div class="mt-1 h-2 overflow-hidden rounded-full bg-stone-100"><div class="h-full rounded-full bg-gradient-to-r from-alerta to-mostaza transition-all duration-700" [style.width.%]="Math.min(100, 100 * j.migajas / m.reglas.meta)"></div></div>

                <div class="mt-3 text-xs font-semibold text-stone-500">Mano ({{ j.mano_n }})<app-ayuda texto="Tus cartas. Solo las ve quien tiene el turno; usá 👁 Mostrar / 🙈 Ocultar para pasar la compu sin mostrar nada." />
                  @if (j.red_flags !== null && !ocultar(j)) { · 🚩 {{ j.red_flags }} Red Flags }
                  @if (j.puede_salir && !ocultar(j)) { <span class="text-turquesa">· ¡puede Darse Cuenta!</span> }</div>
                <div class="mt-1 flex gap-1.5 overflow-x-auto pb-1">
                  @if (j.mano && !ocultar(j)) {
                    @for (c of j.mano; track c.uid) { <app-carta-mini [c]="c" /> }
                  } @else {
                    <div class="flex items-center -space-x-4 py-1 pl-1">
                      @for (x of rango(j.mano_n); track x) { <app-dorso [ancho]="40" [giro]="(x - (j.mano_n - 1) / 2) * 5" /> }
                    </div>
                    @if (j.turno && j.humano && !verTodo() && j.mano_n) {
                      <button class="ml-3 self-center rounded-xl border border-bordo/40 bg-white px-3 py-1.5 text-xs font-semibold text-bordo hover:bg-bordo/5" (click)="mostrarTurno()">👁 Mostrar mano</button>
                    }
                  }
                  @if (j.borrador) {
                    <div class="ml-2 border-l border-dashed pl-2">
                      <div class="text-[10px] text-stone-400">Borrador<app-ayuda texto="1 carta guardada boca abajo: nadie te la puede sacar. Vuelve a tu mano al empezar tu turno." /></div>
                      @if (j.borrador === true || ocultar(j)) { <app-dorso [ancho]="40" /> }
                      @else { <app-carta-mini [c]="$any(j.borrador)" [compacta]="true" /> }
                    </div>
                  }
                </div>

                <div class="mt-2 text-xs font-semibold text-stone-500">Inversión ({{ j.inversion.length }}/{{ m.reglas.limite_inversion }})<app-ayuda texto="Lo que ya pusiste en la relación. 3 cartas en un mismo montón dan +1 Migaja de renta por turno. Las cartas boca abajo (negación) no dan renta y no te dejan salir." />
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
              <div><div class="text-xs font-semibold text-stone-500">Mercado ({{ m.reglas.costo_mercado }} 🍞)<app-ayuda texto="Cartas a la vista. Comprar una cuesta 1 acción y estas Migajas; se repone con la de arriba del mazo." /></div>
                <div class="mt-1 flex gap-1.5">@for (c of m.mercado; track c.uid) { <app-carta-mini [c]="c" /> }</div></div>
              <div><div class="text-xs font-semibold text-stone-500">Archivo del Chat ({{ m.archivo_n }})<app-ayuda texto="La pila de descarte. Releer el Chat (3 Migajas) te deja tomar cualquier carta de acá. En Amor Fugaz no se usa." /></div>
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
            @if (esAmorFugaz(m)) {
              <p class="mt-2 rounded-lg border border-dashed border-stone-300 p-2 text-xs text-stone-400 line-through decoration-coral/60"><b>Manía:</b> {{ mania(m.conquista.mania) }}</p>
              <p class="mt-1 text-xs text-coral">💘 En Amor Fugaz la Manía se ignora.</p>
            } @else {
              <p class="mt-2 rounded-lg border border-turquesa/40 p-2 text-xs"><b class="text-turquesa">Manía<app-ayuda texto="Regla especial de esta Conquista que vale toda la partida." lado="arriba" />:</b> {{ mania(m.conquista.mania) }}</p>
            }
          </section>
          <section class="tarjeta p-4">
            <h3 class="font-semibold">Registro<app-ayuda texto="Todo lo que pasó, de lo más nuevo a lo más viejo. En dorado los tratos, en rojo las Crisis, en turquesa las promesas cumplidas 💌 y en rojo las rotas 💔." /></h3>
            <div class="mt-2 max-h-[560px] space-y-0.5 overflow-y-auto text-xs" #registro>
              @for (l of logInvertido(); track $index) {
                <div [class]="claseLog(l) + ($index < nuevasLog() ? ' aparece bg-alerta/10 rounded' : '')">{{ l }}</div>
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

  protected readonly avatares = AVATARES;
  protected readonly eligiendo = signal<number | null>(null);
  protected readonly consejosArmado = [
    'Armá la mesa: entre 3 y 6 jugadores, personas o IA. El orden de la lista es el orden de turno.',
    'Tocá la paloma de cada asiento para elegir su avatar. Hay 12 para todos los gustos (y todas las red flags).',
    'Para la primera partida elegí 💘 Amor Fugaz con El Casi Algo: se explica en 3 minutos y dura unos 15.',
    'En los tratos podés prometer Migajas para después 🤞. Cumplir es opcional (como en la vida real).',
    'Tu mano empieza oculta en cada turno: tocá 👁 Mostrar cuando quieras verla, y 🙈 Ocultar para taparla otra vez.',
    'En mesa real, armá los kits al guardar: cada uno separa 1 Atención, 1 Histeriqueo que no sea Red Flag y 1 Excusa para la próxima. La preparación baja a ~2 minutos.',
    'Si dudás, renová: si no tenés jugada clara, descartá 1, robá 1 y pasá. La mesa te lo agradece.',
  ];
  protected readonly asientos = signal<Asiento[]>([
    { nombre: 'Yo', tipo: 'humano', perfil: 'adaptativo', avatar: 'reina' },
    { nombre: 'Paloma', tipo: 'ia', perfil: 'codicioso', avatar: 'influencer' },
    { nombre: 'Migue', tipo: 'ia', perfil: 'salidor', avatar: 'lectora' },
    { nombre: 'Visto', tipo: 'ia', perfil: 'agresivo', avatar: 'fantasma' },
  ]);
  /** Avatar de cada jugador de la mesa en curso, por nombre (se guarda en el navegador). */
  private readonly avataresMesa = signal<Record<string, string>>(JSON.parse(localStorage.getItem(CLAVE_AVATARES) ?? '{}'));
  protected readonly varianteOficial = 'v1_7_oficial';
  protected readonly varianteFugaz = 'v1_7_amor_fugaz';
  protected readonly variante = signal('v1_7_oficial');
  protected readonly conquista = signal('casi_algo');
  protected readonly semilla = signal<number | null>(null);
  protected readonly pausaIa = signal(true);
  protected readonly sortear = signal(false);
  protected readonly configurando = signal(false);
  protected readonly verTodo = signal(false);
  protected readonly confirmado = signal<number | null>(null);
  /** El jugador humano del turno pidió ver (o tapar) sus cartas. Se reinicia cuando cambia el turno. */
  protected readonly verTurno = signal(false);
  protected readonly ocultoTurno = signal(false);
  protected readonly mesa = signal<EstadoMesa | null>(null);
  protected readonly trato = signal<{ socio: number; pide: string; da: string; migajas: number; promesa: number }>({ socio: -1, pide: '', da: '', migajas: 0, promesa: 0 });
  private enviando = false;

  protected readonly Math = Math;
  protected readonly logInvertido = computed(() => [...(this.mesa()?.log ?? [])].reverse());
  private readonly humanos = computed(() => (this.mesa()?.jugadores ?? []).filter((j) => j.humano).length);
  protected readonly humanosEnMesa = this.humanos;
  /** Cuántas Migajas cambió cada jugador en el último refresco (para el "+3 🍞" que flota). */
  protected readonly deltas = signal<Record<number, { v: number; k: number }>>({});
  /** Cartel "Turno de ..." que aparece un momento cuando cambia el turno. */
  protected readonly anuncio = signal<{ nombre: string; ronda: number; avatar: string } | null>(null);
  /** Líneas nuevas del registro desde el último refresco (se resaltan). */
  protected readonly nuevasLog = signal(0);
  protected readonly lluvia = Array.from({ length: 18 }, (_, i) => ({ i, izq: (i * 37) % 100, demora: (i % 6) * 0.35 }));
  private turnoMesa: string | null = null;
  private relojAnuncio: ReturnType<typeof setTimeout> | null = null;
  protected readonly turnoHumano = computed(() => (this.mesa()?.terminada ? null : this.mesa()?.jugadores?.find((j) => j.turno && j.humano) ?? null));
  private turnoAnterior: number | null = null;
  /** Reloj de partida (mm:ss desde que empezó la mesa). Se guarda en el navegador para sobrevivir a un refresco. */
  private readonly relojMesa = signal<RelojMesa | null>(this.leerReloj());
  private readonly ahora = signal(Date.now());
  private reiniciarReloj = false;
  protected readonly reloj = computed(() => {
    const r = this.relojMesa();
    if (!r) return '00:00';
    const s = Math.max(0, Math.floor(((r.fin ?? this.ahora()) - r.inicio) / 1000));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  });

  constructor() {
    const t = setInterval(() => void this.refrescar(), 700);
    const tic = setInterval(() => this.ahora.set(Date.now()), 1000);
    inject(DestroyRef).onDestroy(() => { clearInterval(t); clearInterval(tic); });
    void this.refrescar();
    // cuando cambia el turno, las cartas se tapan: la mano empieza oculta y se muestra con el botón
    effect(() => {
      const idx = this.turnoHumano()?.idx ?? null;
      if (idx !== this.turnoAnterior) {
        this.turnoAnterior = idx;
        this.verTurno.set(false);
        // cada turno humano empieza con la mano oculta: el jugador elige cuándo mostrarla
        this.ocultoTurno.set(idx !== null);
      }
    });
    // al llegar una pregunta de trato, preselecciona el primer socio
    effect(() => {
      const p = this.mesa()?.pendiente;
      if (p?.tipo === 'trato' && !p.extra.otros.some((o: any) => o.idx === this.trato().socio)) {
        this.trato.set({ socio: p.extra.otros[0]?.idx ?? -1, pide: '', da: '', migajas: 0, promesa: 0 });
      }
    });
  }

  async refrescar(): Promise<void> {
    if (this.enviando || this.store.online() === false) return;
    try {
      const q = this.verTodo() ? '?ver_todo=1' : this.verTurno() ? '?ver_turno=1' : '';
      const e = await firstValueFrom(this.http.get<EstadoMesa>(`/api/mesa/estado${q}`));
      this.animarCambios(this.mesa(), e);
      this.mesa.set(e);
      this.sincronizarReloj(e);
    } catch { /* servidor caído: lo indica la barra lateral */ }
  }

  /** Compara el estado anterior con el nuevo para animar Migajas, turnos y registro. */
  private animarCambios(antes: EstadoMesa | null, ahora: EstadoMesa): void {
    if (!antes?.activa || !ahora.activa) {
      this.deltas.set({});
      this.nuevasLog.set(0);
      return;
    }
    const d: Record<number, { v: number; k: number }> = { ...this.deltas() };
    for (const j of ahora.jugadores) {
      const previo = antes.jugadores.find((x) => x.idx === j.idx)?.migajas ?? j.migajas;
      if (previo !== j.migajas) d[j.idx] = { v: j.migajas - previo, k: Date.now() };
      else if (d[j.idx] && Date.now() - d[j.idx].k > 1600) delete d[j.idx];
    }
    this.deltas.set(d);
    this.nuevasLog.set(Math.max(0, Math.min(ahora.log.length - antes.log.length, 12)));
    const enTurno = ahora.jugadores.find((j) => j.turno);
    const clave = enTurno ? `${ahora.ronda}-${enTurno.idx}` : null;
    if (enTurno && clave !== this.turnoMesa && !ahora.terminada) {
      this.anuncio.set({ nombre: enTurno.nombre, ronda: ahora.ronda, avatar: this.avatarJugador(enTurno) });
      if (this.relojAnuncio) clearTimeout(this.relojAnuncio);
      this.relojAnuncio = setTimeout(() => this.anuncio.set(null), 1700);
    }
    this.turnoMesa = clave;
  }

  // ---- reloj de partida
  private leerReloj(): RelojMesa | null {
    try { return JSON.parse(localStorage.getItem(CLAVE_RELOJ) ?? 'null'); } catch { return null; }
  }
  private guardarReloj(r: RelojMesa | null): void {
    this.relojMesa.set(r);
    try { localStorage.setItem(CLAVE_RELOJ, JSON.stringify(r)); } catch { /* sin almacenamiento: el reloj vive en memoria */ }
  }
  /** Arranca el reloj con una mesa nueva y lo congela cuando la partida termina. */
  private sincronizarReloj(e: EstadoMesa): void {
    if (!e.activa) return;
    const clave = `${e.variante}|${String(e.semilla)}|${(e.jugadores ?? []).map((j) => j.nombre).join(',')}`;
    const r = this.relojMesa();
    if (this.reiniciarReloj || !r || r.clave !== clave) {
      this.reiniciarReloj = false;
      this.guardarReloj({ clave, inicio: Date.now(), fin: e.terminada ? Date.now() : null });
    } else if (e.terminada && r.fin == null) {
      this.guardarReloj({ ...r, fin: Date.now() });
    }
  }

  // ---- armado
  elegirModo(modo: 'fugaz' | 'completo'): void {
    this.variante.set(modo === 'fugaz' ? this.varianteFugaz : this.varianteOficial);
    if (modo === 'fugaz') this.conquista.set('casi_algo');
  }
  editar(i: number, campo: keyof Asiento, v: string): void {
    this.asientos.update((a) => a.map((x, k) => (k === i ? { ...x, [campo]: v } : x)));
  }
  agregar(tipo: 'humano' | 'ia'): void {
    const usados = new Set(this.asientos().map((a) => a.nombre));
    const nombre = tipo === 'ia' ? (NOMBRES_IA.find((n) => !usados.has(n)) ?? `IA ${this.asientos().length + 1}`) : `Jugador ${this.asientos().length + 1}`;
    const libres = AVATARES.filter((av) => !this.asientos().some((x) => x.avatar === av.id));
    this.asientos.update((a) => [...a, { nombre, tipo, perfil: 'adaptativo', avatar: (libres[0] ?? AVATARES[a.length % AVATARES.length]).id }]);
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
      const mapa = Object.fromEntries(this.asientos().map((a) => [a.nombre.trim(), a.avatar]));
      this.avataresMesa.set(mapa);
      localStorage.setItem(CLAVE_AVATARES, JSON.stringify(mapa));
      this.reiniciarReloj = true;
      this.configurando.set(false);
      this.eligiendo.set(null);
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

  /** Con 2+ humanos, antes de mostrar una decisión se pide pasar la compu (para no ver cartas ajenas).
   *  También si el jugador del turno tapó sus cartas. */
  requiereCambio(p: Pendiente): boolean {
    if (this.verTodo() || p.jugador === null) return false;
    const turno = this.turnoHumano()?.idx;
    if (p.jugador === turno && this.ocultoTurno()) return true;
    if (p.jugador === turno && this.verTurno()) return false;
    return this.humanos() > 1 && p.jugador !== this.confirmado();
  }
  ocultar(j: JugadorVista): boolean {
    if (this.verTodo()) return false;
    if (j.turno && j.humano) {
      if (this.ocultoTurno()) return true;
      if (this.verTurno()) return false;
    }
    const p = this.mesa()?.pendiente;
    return (!!p && this.requiereCambio(p) && j.idx === p.jugador) || (j.turno && j.humano && !j.mano && j.mano_n > 0);
  }

  /** Muestra las cartas de quien tiene el turno, en cualquier momento (no solo al empezar el turno). */
  mostrarTurno(): void {
    const t = this.turnoHumano();
    if (!t) return;
    this.soy(t.idx);
  }
  ocultarTurno(): void {
    this.verTurno.set(false);
    this.ocultoTurno.set(true);
  }
  soy(idx: number | null): void {
    this.confirmado.set(idx);
    this.ocultoTurno.set(false);
    if (idx !== null && idx === this.turnoHumano()?.idx) this.verTurno.set(true);
    void this.refrescar();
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

  /** «Amor Fugaz»: por nombre de variante o porque sus reglas apagan Manía y Releer el Chat. */
  esAmorFugaz(m: EstadoMesa): boolean {
    if (m.variante?.includes('amor_fugaz')) return true;
    const r = this.store.reglasDe(m.variante);
    return r.manias === false && r.releer_chat === false;
  }
  /** Si la variante de la mesa permite promesas en los tratos (v1.5 a v1.7: sí; si no se sabe, sí). */
  hayPromesas(m: EstadoMesa): boolean { return this.store.reglasDe(m.variante)?.promesas !== false; }

  estiloOpcion(o: Opcion, p: Pendiente): string {
    if (p.tipo === 'promesa') return o.id === 'si' ? 'border-turquesa bg-turquesa/10 text-turquesa' : 'border-rojo/40 bg-rojo/5 text-rojo';
    if (o.grupo === 'Ganar') return 'border-turquesa bg-turquesa text-white';
    if (o.grupo === 'Caprichos') return 'border-alerta bg-alerta/15';
    if (o.grupo === 'Fin' || o.id === 'no' || p.tipo === 'continuar') return 'border-stone-300 bg-white';
    if (o.grupo === 'Cartas') return 'border-bordo/40 bg-bordo/5';
    return 'border-stone-300 bg-white';
  }

  claseLog(l: string): string {
    if (l.includes('👑') || l.includes('🚪') || l.includes('💡')) return 'font-bold text-bordo';
    if (l.includes('▶ Turno de')) return 'mt-1 border-t border-stone-100 pt-1 font-semibold text-stone-700';
    if (l.includes('💥')) return 'font-semibold text-rojo';
    if (l.includes('💌')) return 'font-semibold text-turquesa';
    if (l.includes('💔')) return 'font-semibold text-rojo';
    if (l.includes('🤝')) return 'text-mostaza';
    if (l.includes('⚡') || l.includes('⏳')) return 'text-turquesa';
    return 'text-stone-600';
  }

  avatarDe(id: string) { return avatarPorId(id); }
  usadoPorOtro(id: string, i: number): boolean { return this.asientos().some((a, k) => k !== i && a.avatar === id); }
  avatarJugador(j: JugadorVista): string {
    const nombre = j.nombre.replace(/\s*🤖\s*$/u, '').trim();
    return this.avataresMesa()[nombre] ?? AVATARES[j.idx % AVATARES.length].id;
  }

  mania(id: string): string { return MANIAS[id] ?? id; }
  estrellas(n: number): string { return '★'.repeat(n || 0) + '☆'.repeat(Math.max(0, 5 - (n || 0))); }
  rango(n: number): number[] { return Array.from({ length: n }, (_, i) => i); }
}

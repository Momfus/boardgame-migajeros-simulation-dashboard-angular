/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, computed, inject, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Campo, NOMBRES_CONQUISTA } from '../core/campos';
import { ConfigStore } from '../core/config-store';
import { JUGADORES } from '../core/tipos';

/**
 * Control visual para una regla. En modo variante (con [base]) muestra un interruptor
 * "Cambiar en esta variante" y, si no está activo, el valor heredado de la base en gris.
 */
@Component({
  selector: 'app-campo-regla',
  imports: [FormsModule],
  template: `
    <div class="rounded-xl border p-3 transition"
         [class]="enVariante() && sobrescrito() ? 'border-bordo/40 bg-bordo/5' : 'border-stone-200 bg-white'">
      <div class="flex items-start justify-between gap-3">
        <div>
          <div class="etiqueta">{{ campo().etiqueta }}</div>
          <p class="mt-0.5 text-xs text-stone-500">{{ campo().ayuda }}</p>
        </div>
        @if (enVariante()) {
          <label class="flex shrink-0 cursor-pointer items-center gap-1.5 text-xs font-medium text-stone-600">
            <input type="checkbox" class="size-4 accent-bordo" [checked]="sobrescrito()" (change)="alternar.emit($any($event.target).checked)">
            Cambiar
          </label>
        }
      </div>

      <div class="mt-3" [class.opacity-50]="bloqueado()" [class.pointer-events-none]="bloqueado()">
        @switch (campo().tipo) {
          @case ('numero') {
            <div class="flex items-center gap-3">
              <input type="range" class="w-full" [min]="campo().min ?? 0" [max]="campo().max ?? 100" [step]="campo().paso ?? 1"
                     [ngModel]="mostrado()" (ngModelChange)="emitir(+$event)">
              <input type="number" class="entrada w-20 text-right" [min]="campo().min ?? 0" [max]="campo().max ?? 100" [step]="campo().paso ?? 1"
                     [ngModel]="mostrado()" (ngModelChange)="emitir(+$event)">
            </div>
          }
          @case ('bool') {
            <button type="button" role="switch" [attr.aria-checked]="!!mostrado()" (click)="emitir(!mostrado())"
                    class="relative inline-flex h-6 w-11 items-center rounded-full transition"
                    [class]="mostrado() ? 'bg-turquesa' : 'bg-stone-300'">
              <span class="inline-block size-5 rounded-full bg-white shadow transition" [class]="mostrado() ? 'translate-x-5.5' : 'translate-x-0.5'"></span>
            </button>
            <span class="ml-2 text-sm text-stone-600">{{ mostrado() ? 'Sí' : 'No' }}</span>
          }
          @case ('boolOPorJugadores') {
            <label class="mb-2 flex items-center gap-2 text-xs text-stone-600">
              <input type="checkbox" class="size-4 accent-bordo" [checked]="esObjeto()" (change)="alternarFormaBool($any($event.target).checked)">
              Distinto según cantidad de jugadores
            </label>
            @if (esObjeto()) {
              <div class="grid grid-cols-4 gap-2">
                @for (n of jugadores; track n) {
                  <label class="flex flex-col items-center gap-1 text-center">
                    <span class="block text-xs font-semibold text-stone-500">{{ n }}J</span>
                    <input type="checkbox" class="size-5 accent-turquesa" [checked]="!!mostrado()?.[n]" (change)="emitirJugadorBool(n, $any($event.target).checked)">
                  </label>
                }
              </div>
            } @else {
              <button type="button" role="switch" [attr.aria-checked]="!!mostrado()" (click)="emitir(!mostrado())"
                      class="relative inline-flex h-6 w-11 items-center rounded-full transition"
                      [class]="mostrado() ? 'bg-turquesa' : 'bg-stone-300'">
                <span class="inline-block size-5 rounded-full bg-white shadow transition" [class]="mostrado() ? 'translate-x-5.5' : 'translate-x-0.5'"></span>
              </button>
              <span class="ml-2 text-sm text-stone-600">{{ mostrado() ? 'Sí' : 'No' }}</span>
            }
          }
          @case ('opciones') {
            <select class="entrada" [ngModel]="mostrado()" (ngModelChange)="emitir($event)">
              @for (o of campo().opciones ?? []; track o.valor) {
                <option [value]="o.valor">{{ o.texto }}</option>
              }
            </select>
          }
          @case ('conquista') {
            <select class="entrada" [ngModel]="mostrado()" (ngModelChange)="emitir($event)">
              <option value="aleatoria">Aleatoria en cada partida</option>
              @for (c of conquistas(); track c.id) {
                <option [value]="c.id">{{ c.nombre }} (dif. {{ c.dificultad }}/5)</option>
              }
            </select>
          }
          @case ('porJugadores') {
            <div class="grid grid-cols-4 gap-2">
              @for (n of jugadores; track n) {
                <label class="text-center">
                  <span class="block text-xs font-semibold text-stone-500">{{ n }}J</span>
                  <input type="number" class="entrada text-center" [min]="campo().min ?? 0" [max]="campo().max ?? 99"
                         [ngModel]="mostrado()?.[n]" (ngModelChange)="emitirJugador(n, +$event)">
                </label>
              }
            </div>
          }
          @case ('numeroOPorJugadores') {
            <label class="mb-2 flex items-center gap-2 text-xs text-stone-600">
              <input type="checkbox" class="size-4 accent-bordo" [checked]="esObjeto()" (change)="alternarForma($any($event.target).checked)">
              Distinto según cantidad de jugadores
            </label>
            @if (esObjeto()) {
              <div class="grid grid-cols-4 gap-2">
                @for (n of jugadores; track n) {
                  <label class="text-center">
                    <span class="block text-xs font-semibold text-stone-500">{{ n }}J</span>
                    @if (esLista(mostrado()?.[n])) {
                      <span class="entrada block text-center font-mono text-xs" title="Lista por asiento (editala en el JSON)">{{ mostrado()?.[n].join(',') }}</span>
                    } @else {
                      <input type="number" class="entrada text-center" [min]="campo().min ?? 0" [max]="campo().max ?? 99"
                             [ngModel]="mostrado()?.[n]" (ngModelChange)="emitirJugador(n, +$event)">
                    }
                  </label>
                }
              </div>
            } @else {
              <div class="flex items-center gap-3">
                <input type="range" class="w-full" [min]="campo().min ?? 0" [max]="campo().max ?? 10" [ngModel]="mostrado()" (ngModelChange)="emitir(+$event)">
                <input type="number" class="entrada w-20 text-right" [ngModel]="mostrado()" (ngModelChange)="emitir(+$event)">
              </div>
            }
          }
        }
      </div>

      @if (enVariante() && sobrescrito()) {
        <p class="mt-2 text-xs text-stone-500">Base: <span class="font-mono">{{ texto(base()) }}</span></p>
      }
    </div>
  `,
})
export class CampoRegla {
  readonly campo = input.required<Campo>();
  readonly valor = input<any>();
  /** Valor de la base (solo en modo variante). */
  readonly base = input<any>(undefined);
  readonly enVariante = input(false);
  readonly sobrescrito = input(false);

  readonly cambio = output<any>();
  readonly alternar = output<boolean>();

  private readonly store = inject(ConfigStore);
  readonly jugadores = JUGADORES;
  readonly conquistas = computed(() => this.store.datos()?.conquistas ?? Object.entries(NOMBRES_CONQUISTA).map(([id, nombre]) => ({ id, nombre, dificultad: 0 })));

  readonly bloqueado = computed(() => this.enVariante() && !this.sobrescrito());
  readonly mostrado = computed(() => (this.bloqueado() ? this.base() : this.valor()));
  readonly esObjeto = computed(() => typeof this.mostrado() === 'object' && this.mostrado() !== null);

  esLista(v: any): boolean {
    return Array.isArray(v);
  }

  emitir(v: any): void {
    if (typeof v === 'number' && Number.isNaN(v)) return;
    this.cambio.emit(v);
  }

  emitirJugador(n: number, v: number): void {
    if (Number.isNaN(v)) return;
    this.cambio.emit({ ...(this.mostrado() ?? {}), [n]: v });
  }

  emitirJugadorBool(n: number, v: boolean): void {
    this.cambio.emit({ ...(this.mostrado() ?? {}), [n]: v });
  }

  alternarFormaBool(porJugadores: boolean): void {
    const actual = this.mostrado();
    if (porJugadores) this.cambio.emit(Object.fromEntries(JUGADORES.map((j) => [j, !!actual])));
    else this.cambio.emit(typeof actual === 'object' && actual ? !!actual[5] : false);
  }

  alternarForma(porJugadores: boolean): void {
    const actual = this.mostrado();
    if (porJugadores) {
      const n = typeof actual === 'number' ? actual : 3;
      this.cambio.emit(Object.fromEntries(JUGADORES.map((j) => [j, n])));
    } else {
      this.cambio.emit(typeof actual === 'object' && actual ? Number(actual[3] ?? 3) : 3);
    }
  }

  texto(v: any): string {
    if (typeof v === 'boolean') return v ? 'Sí' : 'No';
    const op = this.campo().opciones?.find((o) => o.valor === v);
    if (op) return op.texto;
    if (Array.isArray(v)) return v.join(', ');
    if (v && typeof v === 'object') return JUGADORES.map((n) => `${n}J: ${Array.isArray(v[n]) ? v[n].join(',') : typeof v[n] === 'boolean' ? (v[n] ? 'Sí' : 'No') : (v[n] ?? '—')}`).join(' · ');
    return String(v ?? '—');
  }
}

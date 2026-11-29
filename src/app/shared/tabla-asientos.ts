/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { JUGADORES } from '../core/tipos';

/** Valor por escala: número, {"3":..,"4":..} o lista. Igual que resolver_por_jugadores en Python. */
function porEscala(v: any, n: number): any {
  if (v && typeof v === 'object' && !Array.isArray(v)) return v[n] ?? v[String(n)] ?? Object.values(v)[0];
  return v;
}

/** Migajas con las que arranca cada asiento en una mesa de n jugadores (misma lógica que motor.migajas_de_salida). */
export function migajasPorAsiento(reglas: any, n: number): number[] {
  const base = porEscala(reglas?.migajas_iniciales ?? 3, n);
  if (Array.isArray(base)) return Array.from({ length: n }, (_, i) => Number(base[i] ?? base[base.length - 1] ?? 0));
  const extra = porEscala(reglas?.migajas_por_asiento ?? 0, n);
  return Array.from({ length: n }, (_, i) =>
    Number(base) + (Array.isArray(extra) ? Number(extra[i] ?? extra[extra.length - 1] ?? 0) : Number(extra) * i));
}

/**
 * Tabla editable de Migajas iniciales por asiento (filas 3J–6J, columnas J1–J6).
 * Emite la tabla completa {"3":[..],"4":[..],"5":[..],"6":[..]} para guardar en `migajas_iniciales`.
 */
@Component({
  selector: 'app-tabla-asientos',
  imports: [FormsModule],
  template: `
    <div class="overflow-x-auto">
      <table class="w-full min-w-[560px] text-sm">
        <thead>
          <tr class="text-xs text-stone-500">
            <th class="py-1 text-left font-medium">Mesa</th>
            @for (a of asientos; track a) { <th class="py-1 font-medium">J{{ a }}</th> }
            <th class="py-1 font-medium">Repartidas</th>
            <th class="py-1 text-left font-medium">Atajo</th>
          </tr>
        </thead>
        <tbody>
          @for (fila of filas(); track fila.n) {
            <tr class="border-t border-stone-100">
              <td class="py-2 pr-2 font-semibold">{{ fila.n }} jugadores</td>
              @for (a of asientos; track a) {
                <td class="px-1 py-2 text-center">
                  @if (a <= fila.n) {
                    <input type="number" min="0" max="30" class="entrada w-14 text-center font-semibold" [disabled]="bloqueado()"
                           [ngModel]="fila.valores[a - 1]" (ngModelChange)="cambiarCelda(fila.n, a - 1, +$event)">
                  } @else { <span class="text-stone-300">·</span> }
                </td>
              }
              <td class="py-2 text-center tabular-nums" [class.text-rojo]="fila.total > banco()">{{ fila.total }} / {{ banco() }}</td>
              <td class="py-2">
                <div class="flex gap-1">
                  @for (paso of [0, 1, 2]; track paso) {
                    <button type="button" class="rounded-md border border-stone-300 px-1.5 py-0.5 text-xs hover:bg-stone-100 disabled:opacity-40"
                            [disabled]="bloqueado()" (click)="escalonar(fila.n, paso)"
                            [title]="'J1 con ' + fila.valores[0] + ' y +' + paso + ' por cada asiento siguiente'">+{{ paso }}</button>
                  }
                </div>
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
    <p class="mt-2 text-xs text-stone-500">Cada celda es con cuántas Migajas arranca ese asiento (J1 = quien empieza). Los botones +0/+1/+2
      rellenan la fila partiendo del J1. "Repartidas" es lo que sale del Banco al empezar.</p>
  `,
})
export class TablaAsientos {
  readonly reglas = input.required<any>();
  readonly bloqueado = input(false);
  readonly cambio = output<Record<string, number[]>>();
  protected readonly asientos = [1, 2, 3, 4, 5, 6];

  protected readonly banco = computed(() => Number(porEscala(this.reglas()?.banco_total ?? 120, 6)));
  protected readonly tabla = computed(() =>
    Object.fromEntries(JUGADORES.map((n) => [String(n), migajasPorAsiento(this.reglas(), n)])) as Record<string, number[]>);
  protected readonly filas = computed(() =>
    JUGADORES.map((n) => {
      const valores = this.tabla()[String(n)];
      return { n, valores, total: valores.reduce((a, b) => a + b, 0) };
    }));

  cambiarCelda(n: number, idx: number, valor: number): void {
    if (Number.isNaN(valor) || valor < 0) return;
    const t = structuredClone(this.tabla());
    t[String(n)][idx] = valor;
    this.cambio.emit(t);
  }

  escalonar(n: number, paso: number): void {
    const t = structuredClone(this.tabla());
    const primero = t[String(n)][0];
    t[String(n)] = Array.from({ length: n }, (_, i) => primero + paso * i);
    this.cambio.emit(t);
  }
}

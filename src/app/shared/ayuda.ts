import { Component, computed, input, signal } from '@angular/core';
import { Paloma } from './paloma';

/**
 * Tooltip de ayuda: un "?" que al pasar el mouse, enfocar con Tab o tocar muestra una explicación corta.
 * Uso: <app-ayuda texto="..." />  ·  lado="arriba" | "abajo"
 */
@Component({
  selector: 'app-ayuda',
  host: { class: 'relative inline-flex align-middle' },
  template: `
    <button type="button" class="ml-1 inline-flex h-4 min-w-4 px-0.5 items-center justify-center rounded-full border border-stone-400 bg-white text-[9px] font-bold leading-none text-stone-500 hover:border-bordo hover:text-bordo focus:border-bordo focus:text-bordo focus:outline-none"
            [attr.aria-label]="'Ayuda: ' + texto()" (mouseenter)="abierto.set(true)" (mouseleave)="abierto.set(false)"
            (focus)="abierto.set(true)" (blur)="abierto.set(false)" (click)="abierto.set(!abierto()); $event.stopPropagation()">?</button>
    @if (abierto()) {
      <span role="tooltip" class="absolute left-1/2 z-50 w-64 -translate-x-1/2 rounded-xl bg-carbon px-3 py-2 text-left text-xs font-normal normal-case leading-snug tracking-normal text-crema shadow-lg"
            [class]="lado() === 'arriba' ? 'bottom-6' : 'top-6'">{{ texto() }}</span>
    }
  `,
})
export class Ayuda {
  readonly texto = input.required<string>();
  readonly lado = input<'arriba' | 'abajo'>('abajo');
  protected readonly abierto = signal(false);
}

/** El Rey de las Migajas guía: aparece con un globo de diálogo y da consejos (se pueden pasar con "Otro consejo"). */
@Component({
  selector: 'app-paloma-guia',
  imports: [Paloma],
  template: `
    @if (visible()) {
      <div class="flex items-start gap-3" [class]="compacta() ? '' : 'mt-4'">
        <div class="shrink-0 drop-shadow-sm" [class.animate-bounce]="saludo()"><app-paloma [avatar]="avatar()" [tam]="compacta() ? 52 : 72" [animado]="true" /></div>
        <div class="relative rounded-2xl border border-alerta/60 bg-white px-4 py-3 text-sm text-stone-700 shadow-sm">
          <span class="absolute top-4 -left-2 size-4 rotate-45 border-b border-l border-alerta/60 bg-white"></span>
          <div class="relative">
            <b class="text-bordo">{{ titulo() }}</b>
            <p class="mt-0.5">{{ actual() }}</p>
            <div class="mt-1.5 flex gap-3 text-xs">
              @if (consejos().length > 1) { <button class="font-semibold text-turquesa hover:underline" (click)="siguiente()">Otro consejo →</button> }
              <button class="text-stone-400 hover:underline" (click)="visible.set(false)">Ocultar</button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class PalomaGuia {
  readonly consejos = input.required<string[]>();
  readonly titulo = input('El Rey de las Migajas dice:');
  readonly avatar = input('reina');
  readonly compacta = input(false);
  protected readonly visible = signal(true);
  protected readonly i = signal(0);
  protected readonly saludo = signal(true);
  protected readonly actual = computed(() => this.consejos()[this.i() % Math.max(1, this.consejos().length)]);

  constructor() {
    setTimeout(() => this.saludo.set(false), 1600);
  }
  siguiente(): void { this.i.update((x) => x + 1); }
}

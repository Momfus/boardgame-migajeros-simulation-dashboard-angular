import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { ConfigStore } from './core/config-store';
import { Paloma } from './shared/paloma';

interface ItemMenu { ruta: string; texto: string; icono: string; exacto?: boolean }

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Paloma],
  template: `
    <div class="flex min-h-dvh">
      <!-- Barra lateral -->
      <aside class="fixed inset-y-0 left-0 z-30 flex w-64 flex-col bg-bordo text-crema transition-transform lg:translate-x-0"
             [class.-translate-x-full]="!menuAbierto()">
        <div class="flex items-center gap-3 px-5 py-6">
          <span class="rounded-2xl bg-crema/95 p-0.5 ring-2 ring-alerta/60"><app-paloma avatar="reina" [tam]="40" /></span>
          <div>
            <div class="text-lg font-extrabold tracking-wide">MIGAJEROS</div>
            <div class="text-xs text-crema/70">Tablero de simulación</div>
          </div>
        </div>
        <nav class="flex-1 space-y-1 px-3">
          @for (item of menu; track item.ruta) {
            <a [routerLink]="item.ruta" routerLinkActive="bg-crema/15 text-white" [routerLinkActiveOptions]="{ exact: !!item.exacto }"
               (click)="menuAbierto.set(false)"
               class="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-crema/85 hover:bg-crema/10">
              <span class="w-5 text-center">{{ item.icono }}</span>{{ item.texto }}
            </a>
          }
        </nav>
        <div class="m-3 rounded-xl bg-bordo-oscuro/70 p-3 text-xs">
          <div class="flex items-center gap-2 font-semibold">
            <span class="size-2.5 rounded-full"
                  [class]="store.online() === true ? 'bg-green-400' : store.online() === false ? 'bg-red-400' : 'bg-stone-400'"></span>
            Motor Python {{ store.online() === true ? 'conectado' : store.online() === false ? 'desconectado' : '…' }}
          </div>
          <div class="mt-1 text-crema/60">localhost:8765</div>
        </div>
      </aside>
      @if (menuAbierto()) {
        <div class="fixed inset-0 z-20 cursor-pointer bg-black/30 lg:hidden" (click)="menuAbierto.set(false)"></div>
      }

      <div class="flex min-w-0 flex-1 flex-col lg:pl-64">
        <!-- Barra superior -->
        <header class="sticky top-0 z-10 flex items-center gap-3 border-b border-stone-200 bg-crema/90 px-4 py-3 backdrop-blur lg:px-8">
          <button class="btn-secundario px-2.5 lg:hidden" (click)="menuAbierto.set(true)" aria-label="Abrir menú">☰</button>
          <div class="flex-1"></div>
          @if (store.sucio()) {
            <span class="hidden text-sm text-mostaza sm:inline">● Hay cambios sin guardar</span>
            <button class="btn-secundario" (click)="store.descartar()">Descartar</button>
            <button class="btn-primario" [disabled]="store.guardando()" (click)="store.guardar()">
              {{ store.guardando() ? 'Guardando…' : 'Guardar cambios' }}
            </button>
          }
        </header>

        @if (store.online() === false) {
          <div class="mx-4 mt-4 rounded-2xl border border-rojo/30 bg-rojo/5 p-4 text-sm lg:mx-8">
            <div class="font-semibold text-rojo">No encuentro el motor de Python.</div>
            <p class="mt-1 text-stone-700">Abrí una terminal y ejecutá:</p>
            <pre class="mt-2 overflow-x-auto rounded-lg bg-carbon p-3 text-xs text-crema">cd ~/Downloads/Migajeros/Proyecto-claude/simulador-python
python3 servidor.py</pre>
            <p class="mt-2 text-stone-600">O usá <code class="rounded bg-stone-200 px-1">npm start</code> en dashboard-angular, que levanta los dos juntos.</p>
          </div>
        }

        <main class="mx-auto w-full max-w-7xl flex-1 px-4 py-6 lg:px-8">
          <router-outlet />
        </main>
      </div>
    </div>

    @if (store.mensaje(); as m) {
      <div class="fixed right-4 bottom-4 z-40 rounded-xl px-4 py-3 text-sm font-medium shadow-lg"
           [class]="m.tipo === 'ok' ? 'bg-turquesa text-white' : 'bg-rojo text-white'">{{ m.texto }}</div>
    }
  `,
})
export class App {
  protected readonly store = inject(ConfigStore);
  protected readonly menuAbierto = signal(false);
  protected readonly menu: ItemMenu[] = [
    { ruta: '/', texto: 'Inicio', icono: '🏠', exacto: true },
    { ruta: '/tutorial', texto: 'Tutorial', icono: '🧭' },
    { ruta: '/reglas', texto: 'Reglas base', icono: '📜' },
    { ruta: '/variantes', texto: 'Variantes', icono: '🧪' },
    { ruta: '/bots', texto: 'Bots', icono: '🤖' },
    { ruta: '/ejecutar', texto: 'Ejecutar', icono: '▶️' },
    { ruta: '/resultados', texto: 'Resultados y KPIs', icono: '📊' },
    { ruta: '/jugar', texto: 'Jugar', icono: '🎲' },
    { ruta: '/partida', texto: 'Partida narrada', icono: '🎙️' },
    { ruta: '/configuraciones', texto: 'Configuraciones', icono: '💾' },
    { ruta: '/cartas', texto: 'Cartas del GDD', icono: '🃏' },
  ];
}

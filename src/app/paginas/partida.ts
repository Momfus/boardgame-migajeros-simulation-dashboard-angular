import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Api } from '../core/api';
import { NOMBRES_CONQUISTA } from '../core/campos';
import { ConfigStore } from '../core/config-store';
import { JUGADORES, Narracion } from '../core/tipos';

interface Ronda { numero: string; lineas: { texto: string; clase: string }[] }

@Component({
  selector: 'app-partida',
  imports: [FormsModule],
  template: `
    <h1 class="titulo-pagina">Partida narrada</h1>
    <p class="subtitulo">Mirá una partida jugada por los bots, jugada a jugada. Sirve para detectar reglas raras y compararla con una mesa física.
      Usá la misma semilla para repetir exactamente la misma partida.</p>

    <section class="tarjeta mt-6 grid gap-4 md:grid-cols-5">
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
      <div class="flex items-end"><button class="btn-primario w-full" [disabled]="cargando() || !store.online()" (click)="narrar()">
        {{ cargando() ? 'Jugando…' : '🎙️ Narrar partida' }}</button></div>
    </section>

    @if (narracion(); as n) {
      <section class="mt-6 rounded-2xl p-5 text-white shadow"
               [class]="n.resultado['tipo'] === 'darse_cuenta' ? 'bg-turquesa' : n.resultado['tipo'] === 'rey' ? 'bg-bordo' : 'bg-stone-600'">
        <div class="text-sm opacity-80">Resultado · semilla {{ n.semilla }}</div>
        <div class="text-2xl font-bold">
          @switch (n.resultado['tipo']) {
            @case ('rey') { 👑 Ganó J{{ n.resultado['ganador_posicion'] }} ({{ n.resultado['ganador_perfil'] }}) como Rey de los Migajeros }
            @case ('darse_cuenta') { 🚪 Ganó J{{ n.resultado['ganador_posicion'] }} ({{ n.resultado['ganador_perfil'] }}) con Darse Cuenta }
            @default { ⏱️ Partida trabada }
          }
        </div>
        <div class="mt-2 flex flex-wrap gap-2 text-xs">
          <span class="chip bg-white/20">{{ n.resultado['rondas'] }} rondas</span>
          <span class="chip bg-white/20">{{ n.resultado['caprichos'] }} Caprichos</span>
          <span class="chip bg-white/20">{{ n.resultado['crisis'] }} Crisis</span>
          <span class="chip bg-white/20">{{ n.resultado['rf_accion'] }} Red Flags como acción</span>
          <span class="chip bg-white/20">{{ n.resultado['tratos'] }} tratos</span>
          <span class="chip bg-white/20">{{ n.resultado['reacciones'] }} reacciones</span>
        </div>
      </section>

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
  `,
})
export class PartidaPagina {
  protected readonly store = inject(ConfigStore);
  private readonly api = inject(Api);
  protected readonly js = JUGADORES;
  protected readonly conquistas = Object.entries(NOMBRES_CONQUISTA);
  protected readonly variante = signal('v1_3_oficial');
  protected readonly jugadores = signal(4);
  protected readonly conquista = signal('');
  protected readonly semilla = signal<number | null>(null);
  protected readonly cargando = signal(false);
  protected readonly narracion = signal<Narracion | null>(null);

  protected readonly rondas = computed<Ronda[]>(() => {
    const salida: Ronda[] = [];
    for (const linea of this.narracion()?.lineas ?? []) {
      const m = /^\[R(\d+)\] (.*)$/.exec(linea);
      const numero = m?.[1] ?? '?';
      const texto = m?.[2] ?? linea;
      let ronda = salida[salida.length - 1];
      if (!ronda || ronda.numero !== numero) salida.push((ronda = { numero, lineas: [] }));
      ronda.lineas.push({ texto, clase: this.clase(texto) });
    }
    return salida;
  });

  private clase(t: string): string {
    if (t.includes('👑') || t.includes('🚪')) return 'font-bold text-bordo text-base';
    if (t.includes('💥')) return 'font-semibold text-rojo';
    if (t.includes('🤝')) return 'text-mostaza';
    if (t.trim().startsWith('⚡') || t.trim().startsWith('⏳')) return 'pl-5 text-turquesa';
    if (t.startsWith('   ')) return 'pl-5 text-stone-500';
    if (t.includes('cumple Capricho')) return 'text-carbon font-medium';
    return 'text-stone-700';
  }

  async narrar(): Promise<void> {
    this.cargando.set(true);
    try {
      this.narracion.set(await firstValueFrom(this.api.narrar({
        variante: this.variante(), jugadores: this.jugadores(), conquista: this.conquista() || null, semilla: this.semilla(),
      })));
    } catch (e: unknown) {
      const err = e as { error?: { error?: string } };
      this.store.avisar('error', err?.error?.error ?? 'No se pudo narrar la partida');
    } finally {
      this.cargando.set(false);
    }
  }
}

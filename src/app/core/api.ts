import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { ConfigMigajeros, DatosGdd, EstadoSimulacion, Narracion, Resumen } from './tipos';

/** Habla con simulador-python/servidor.py (vía proxy de Angular en /api). */
@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);

  salud() { return this.http.get<{ ok: boolean }>('/api/salud'); }
  config() { return this.http.get<ConfigMigajeros>('/api/config'); }
  guardarConfig(config: ConfigMigajeros) { return this.http.put<{ ok: boolean }>('/api/config', config); }
  datos() { return this.http.get<DatosGdd>('/api/datos'); }
  simular(params: { variantes: string[]; jugadores: number[]; partidas: number; semilla: number | null }) {
    return this.http.post<{ ok: boolean }>('/api/simular', params);
  }
  estado() { return this.http.get<EstadoSimulacion>('/api/simular/estado'); }
  resultados() { return this.http.get<Resumen>('/api/resultados'); }
  narrar(params: { variante: string; jugadores: number; conquista: string | null; semilla: number | null }) {
    return this.http.post<Narracion>('/api/narrar', params);
  }
}

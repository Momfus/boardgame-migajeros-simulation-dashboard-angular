import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./paginas/inicio').then((m) => m.Inicio), title: 'Inicio · Migajeros' },
  { path: 'reglas', loadComponent: () => import('./paginas/reglas').then((m) => m.ReglasPagina), title: 'Reglas base · Migajeros' },
  { path: 'variantes', loadComponent: () => import('./paginas/variantes').then((m) => m.VariantesPagina), title: 'Variantes · Migajeros' },
  { path: 'bots', loadComponent: () => import('./paginas/bots').then((m) => m.BotsPagina), title: 'Bots · Migajeros' },
  { path: 'ejecutar', loadComponent: () => import('./paginas/ejecutar').then((m) => m.EjecutarPagina), title: 'Ejecutar · Migajeros' },
  { path: 'resultados', loadComponent: () => import('./paginas/resultados').then((m) => m.ResultadosPagina), title: 'Resultados · Migajeros' },
  { path: 'jugar', loadComponent: () => import('./paginas/jugar').then((m) => m.JugarPagina), title: 'Jugar · Migajeros' },
  { path: 'partida', loadComponent: () => import('./paginas/partida').then((m) => m.PartidaPagina), title: 'Partida narrada · Migajeros' },
  { path: 'configuraciones', loadComponent: () => import('./paginas/configuraciones').then((m) => m.ConfiguracionesPagina), title: 'Configuraciones · Migajeros' },
  { path: 'cartas', loadComponent: () => import('./paginas/cartas').then((m) => m.CartasPagina), title: 'Cartas del GDD · Migajeros' },
  { path: 'tutorial', loadComponent: () => import('./paginas/tutorial').then((m) => m.TutorialPagina), title: 'Tutorial · Migajeros' },
  { path: '**', redirectTo: '' },
];

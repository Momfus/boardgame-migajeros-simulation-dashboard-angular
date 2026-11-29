/* eslint-disable @typescript-eslint/no-explicit-any */
import { Component, DestroyRef, ElementRef, afterRenderEffect, inject, input, viewChild } from '@angular/core';
import { Chart, ChartConfiguration, Plugin, registerables } from 'chart.js';

/** Dibuja una línea horizontal punteada (objetivo de diseño). Uso: options.plugins.lineaObjetivo = { valor, texto }. */
const lineaObjetivo: Plugin = {
  id: 'lineaObjetivo',
  afterDatasetsDraw(chart, _args, opciones: any) {
    if (opciones?.valor == null || !chart.scales['y']) return;
    const y = chart.scales['y'].getPixelForValue(opciones.valor);
    const { left, right } = chart.chartArea;
    const ctx = chart.ctx;
    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.strokeStyle = '#232323';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#232323';
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText(opciones.texto ?? `objetivo ${opciones.valor}`, left + 6, y - 6);
    ctx.restore();
  },
};

Chart.register(...registerables, lineaObjetivo);
Chart.defaults.font.family = 'Inter, ui-sans-serif, system-ui, sans-serif';
Chart.defaults.color = '#57534e';
Chart.defaults.plugins.legend.labels.usePointStyle = true;

@Component({
  selector: 'app-grafico',
  template: `<div class="relative w-full" [style.height.px]="alto()"><canvas #lienzo></canvas></div>`,
})
export class Grafico {
  readonly config = input.required<ChartConfiguration>();
  readonly alto = input(300);
  private readonly lienzo = viewChild.required<ElementRef<HTMLCanvasElement>>('lienzo');
  private grafico?: Chart;

  constructor() {
    afterRenderEffect(() => {
      const cfg = this.config();
      this.grafico?.destroy();
      this.grafico = new Chart(this.lienzo().nativeElement, {
        ...cfg,
        options: { responsive: true, maintainAspectRatio: false, ...(cfg.options as any) },
      } as ChartConfiguration);
    });
    inject(DestroyRef).onDestroy(() => this.grafico?.destroy());
  }
}

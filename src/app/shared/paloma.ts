import { Component, computed, input } from '@angular/core';

/** Accesorios que puede llevar una paloma. */
export type Accesorio = 'corona' | 'gorra' | 'anteojos_sol' | 'anteojos' | 'mono' | 'auriculares' | 'flor' | 'gorro_fiesta' | 'bufanda' | 'corazon' | 'celular' | 'ninguno';

export interface Avatar {
  id: string;
  nombre: string;
  frase: string;
  cuerpo: string;
  ala: string;
  cuello: string;
  accesorio: Accesorio;
  fantasma?: boolean;
}

/** El abanico de palomas para representar a los jugadores. */
export const AVATARES: Avatar[] = [
  { id: 'reina', nombre: 'Rey de las Migajas', frase: 'Todas las migajas son mías.', cuerpo: '#B4BCC7', ala: '#8F99A7', cuello: '#5E8C7A', accesorio: 'corona' },
  { id: 'plaza', nombre: 'Palomo de Plaza', frase: 'Vivo de lo que me tiran.', cuerpo: '#9AA3AE', ala: '#7D8692', cuello: '#5E8C7A', accesorio: 'gorra' },
  { id: 'influencer', nombre: 'Paloma Influencer', frase: 'Subime a mejores amigos.', cuerpo: '#F2B8C6', ala: '#E596A9', cuello: '#C86F8C', accesorio: 'anteojos_sol' },
  { id: 'fantasma', nombre: 'Paloma Ghosting', frase: 'Visto 23:47.', cuerpo: '#EEF1F4', ala: '#D5DBE1', cuello: '#C3CBD3', accesorio: 'ninguno', fantasma: true },
  { id: 'romantica', nombre: 'Paloma Romántica', frase: 'Esta vez va a cambiar.', cuerpo: '#F3A08F', ala: '#E06A55', cuello: '#B84A3A', accesorio: 'flor' },
  { id: 'fiestera', nombre: 'Paloma Fiestera', frase: '¿Y si vamos a otro lado?', cuerpo: '#F7D77A', ala: '#F4C430', cuello: '#D99A1E', accesorio: 'gorro_fiesta' },
  { id: 'lectora', nombre: 'Paloma de Terapia', frase: 'Mi psicóloga ya te conoce.', cuerpo: '#C9A98A', ala: '#A88566', cuello: '#7E5E44', accesorio: 'anteojos' },
  { id: 'gamer', nombre: 'Palomo Gamer', frase: 'Pará que termino la partida.', cuerpo: '#8CC7B5', ala: '#2E6F5E', cuello: '#245849', accesorio: 'auriculares' },
  { id: 'dandy', nombre: 'Palomo Dandy', frase: 'Te traje un alfajor.', cuerpo: '#4A4A4A', ala: '#2E2E2E', cuello: '#6B4A8C', accesorio: 'mono' },
  { id: 'friolenta', nombre: 'Paloma Friolenta', frase: 'Necesito tiempo (y una manta).', cuerpo: '#A9C4E3', ala: '#7FA3CC', cuello: '#4F79A8', accesorio: 'bufanda' },
  { id: 'enamorada', nombre: 'Paloma Love Bomber', frase: 'Te conozco hace 48 horas.', cuerpo: '#E98A8F', ala: '#B82025', cuello: '#8E1A1F', accesorio: 'corazon' },
  { id: 'chat', nombre: 'Paloma en Línea', frase: 'Escribiendo...', cuerpo: '#D8C7E8', ala: '#B49ACF', cuello: '#7E5BA6', accesorio: 'celular' },
];

export function avatarPorId(id: string | null | undefined): Avatar {
  return AVATARES.find((a) => a.id === id) ?? AVATARES[0];
}

let siguienteId = 0;

/**
 * Paloma dibujada en SVG, de perfil y rechoncha, con un accesorio. Sirve de logo, guía y avatar.
 * Tiene volumen (luz y sombra sobre el color de cada avatar), cuello tornasolado, dos franjas en el ala,
 * banda oscura en la cola y cera blanca sobre el pico, como una paloma de plaza de verdad.
 * Con [animado]="true" cabecea y parpadea.
 */
@Component({
  selector: 'app-paloma',
  template: `
    <svg [attr.viewBox]="'0 0 100 100'" [attr.width]="tam()" [attr.height]="tam()" role="img" [attr.aria-label]="a().nombre"
         [style.opacity]="a().fantasma ? 0.85 : 1" class="overflow-visible" [class.paloma-animada]="animado()">
      <defs>
        <radialGradient [attr.id]="uid + '-luz'" cx="38%" cy="28%" r="78%">
          <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.6" />
          <stop offset="0.5" stop-color="#FFFFFF" stop-opacity="0" />
          <stop offset="1" stop-color="#1E1410" stop-opacity="0.22" />
        </radialGradient>
        <linearGradient [attr.id]="uid + '-tornasol'" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#6FCDA8" stop-opacity="0.95" />
          <stop offset="0.45" [attr.stop-color]="a().cuello" />
          <stop offset="1" stop-color="#9161C4" stop-opacity="0.9" />
        </linearGradient>
      </defs>
      @if (fondo()) { <circle cx="50" cy="50" r="49" [attr.fill]="fondo()" /> }
      <!-- sombra en el piso -->
      <ellipse cx="47" cy="93" rx="25" ry="3.2" fill="#1E1410" opacity="0.13" />
      <g [attr.stroke]="trazo()" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"
         [attr.stroke-dasharray]="a().fantasma ? '3 2.5' : null">
        <!-- cola con banda oscura en la punta -->
        <path d="M30 61 L7 54 Q3 63 7 73 L30 71 Z" [attr.fill]="a().ala" />
        <path d="M11 56 Q7.5 63.5 11 71.5" fill="none" stroke-width="4" opacity="0.35" />
        <!-- patitas rosadas -->
        <path d="M43 81 L41 90 M41 90 L37 92 M41 90 L44.5 93 M55 81 L55.5 90 M55.5 90 L51.5 92 M55.5 90 L59 93" stroke="#D9707A" stroke-width="2.2" fill="none" />
        <!-- cuerpo rechoncho, con luz y sombra -->
        <path d="M24 64 C24 50 38 43 54 45 C66 46 76 53 77 63 C78 75 64 83 47 83 C33 83 24 76 24 64 Z" [attr.fill]="a().cuerpo" />
        <path d="M24 64 C24 50 38 43 54 45 C66 46 76 53 77 63 C78 75 64 83 47 83 C33 83 24 76 24 64 Z" [attr.fill]="'url(#' + uid + '-luz)'" stroke="none" />
        <!-- cuello y pechera tornasolados -->
        <path d="M54 47 C55 39 60 34 66 33 L77 41 C79 49 77 57 71 61 C64 59 58 55 54 47 Z" [attr.fill]="'url(#' + uid + '-tornasol)'" />
        <!-- ala plegada con las dos franjas de paloma -->
        <path d="M29 57 C39 47 56 48 66 57 C60 70 46 75 29 71 C33 66 33 62 29 57 Z" [attr.fill]="a().ala" />
        <path d="M41 57.5 C47 56.5 53 57.5 58 60.5" fill="none" stroke-width="2.4" opacity="0.55" />
        <path d="M38 63 C45 62 51 63 56 66" fill="none" stroke-width="2.4" opacity="0.55" />
        <path d="M31 69 C38 70 46 69 52 67" fill="none" stroke-width="1" opacity="0.7" />
      </g>
      <!-- cabeza, pico, ojo y accesorio -->
      <g transform="translate(-4 6)">
      <g class="paloma-cabeza">
      <g [attr.stroke]="trazo()" stroke-width="1.6" stroke-linejoin="round" [attr.stroke-dasharray]="a().fantasma ? '3 2.5' : null">
        <circle cx="72" cy="32" r="12" [attr.fill]="a().cuerpo" />
        <circle cx="72" cy="32" r="12" [attr.fill]="'url(#' + uid + '-luz)'" stroke="none" />
        <!-- pico corto y oscuro con la cera blanca arriba -->
        <path d="M83 31.5 Q88 32.5 91.5 35 Q87.5 36.6 83 36.6 Z" fill="#5A4A44" />
        <ellipse cx="84" cy="31.2" rx="2.6" ry="1.7" fill="#FFFFFF" stroke-width="0.8" />
      </g>
      <!-- ojo naranja -->
      <g class="paloma-ojo">
        <circle cx="75" cy="29" r="3.6" fill="#F28C28" stroke="#8A4A10" stroke-width="0.6" />
        <circle cx="75.6" cy="28.6" r="1.9" fill="#1E1E1E" />
        <circle cx="76.3" cy="27.9" r="0.7" fill="#FFFFFF" />
      </g>
      <!-- mejilla -->
      <ellipse cx="69.5" cy="37" rx="3.2" ry="1.9" fill="#E06A55" opacity="0.35" />

      @switch (a().accesorio) {
        @case ('corona') {
          <g stroke="#8A6A00" stroke-width="1.2" stroke-linejoin="round">
            <path d="M62 22 L63 10 L68 16 L72 7 L76 16 L81 10 L82 22 Z" fill="#F4C430" />
            <circle cx="72" cy="7" r="1.6" fill="#B82025" /><circle cx="63" cy="10" r="1.3" fill="#2E6F5E" /><circle cx="81" cy="10" r="1.3" fill="#2E6F5E" />
            <rect x="62" y="19" width="20" height="3.5" rx="1" fill="#E8A020" />
          </g>
        }
        @case ('gorra') {
          <g stroke="#3A2E2A" stroke-width="1.2"><path d="M61 26 C61 15 83 14 83 26 Z" fill="#E06A55" /><path d="M80 25 L94 27 L81 28 Z" fill="#B84A3A" /><circle cx="72" cy="16" r="1.5" fill="#FAF3E8" /></g>
        }
        @case ('anteojos_sol') {
          <g stroke="#1E1E1E" stroke-width="1.2"><rect x="69" y="25" width="10" height="7" rx="3" fill="#1E1E1E" /><path d="M69 28 L61 27" fill="none" /><path d="M71 27 L74 26" stroke="#FFFFFF" stroke-width="0.8" /></g>
        }
        @case ('anteojos') {
          <g stroke="#3A2E2A" stroke-width="1.3" fill="#FFFFFF" fill-opacity="0.25"><circle cx="75" cy="29" r="5" /><path d="M70 28 L61 27" fill="none" /></g>
        }
        @case ('mono') {
          <g stroke="#3A2E2A" stroke-width="1"><path d="M60 47 L52 42 L52 52 Z M60 47 L68 42 L68 52 Z" fill="#B82025" /><circle cx="60" cy="47" r="2.2" fill="#8E1A1F" /></g>
        }
        @case ('auriculares') {
          <g stroke="#1E1E1E" stroke-width="1.2"><path d="M62 30 C60 14 84 14 82 30" fill="none" stroke-width="3" /><rect x="58" y="27" width="6" height="9" rx="2.5" fill="#2E2E2E" /></g>
        }
        @case ('flor') {
          <g stroke="#3A2E2A" stroke-width="0.8">
            <circle cx="66" cy="18" r="3.2" fill="#F2B8C6" /><circle cx="71" cy="16" r="3.2" fill="#F2B8C6" /><circle cx="70" cy="21" r="3.2" fill="#F2B8C6" />
            <circle cx="64" cy="22" r="3.2" fill="#F2B8C6" /><circle cx="68" cy="19.5" r="2.2" fill="#F4C430" />
          </g>
        }
        @case ('gorro_fiesta') {
          <g stroke="#3A2E2A" stroke-width="1.1"><path d="M64 22 L72 2 L80 22 Z" fill="#2E6F5E" /><path d="M67 15 L77 15 M65.5 19 L78.5 19" stroke="#F4C430" stroke-width="1.8" /><circle cx="72" cy="2" r="2.4" fill="#E06A55" /></g>
        }
        @case ('bufanda') {
          <g stroke="#3A2E2A" stroke-width="1"><path d="M58 44 C64 50 74 48 79 42 L81 47 C75 54 63 55 57 50 Z" fill="#B82025" /><path d="M60 49 L56 62 L61 62 L63 51 Z" fill="#B82025" /><path d="M57 58 L61 58" stroke="#FAF3E8" /></g>
        }
        @case ('corazon') {
          <g stroke="#8E1A1F" stroke-width="1"><path d="M91 14 C91 10 86 9 85 13 C84 9 79 10 79 14 C79 18 85 21 85 23 C85 21 91 18 91 14 Z" fill="#E06A55" /></g>
        }
        @case ('celular') {
          <g stroke="#1E1E1E" stroke-width="1.1"><rect x="84" y="10" width="11" height="18" rx="2" fill="#2E2E2E" /><rect x="85.5" y="12" width="8" height="12" rx="1" fill="#A9E3D4" />
            <circle cx="87.5" cy="18" r="0.9" fill="#1E1E1E" stroke="none" /><circle cx="89.5" cy="18" r="0.9" fill="#1E1E1E" stroke="none" /><circle cx="91.5" cy="18" r="0.9" fill="#1E1E1E" stroke="none" /></g>
        }
      }
      </g>
      </g>
    </svg>
  `,
})
export class Paloma {
  readonly avatar = input<string | Avatar>('reina');
  readonly tam = input(48);
  readonly fondo = input<string | null>(null);
  readonly animado = input(false);
  protected readonly uid = 'paloma-' + ++siguienteId;
  protected readonly a = computed(() => {
    const v = this.avatar();
    return typeof v === 'string' ? avatarPorId(v) : v;
  });
  protected readonly trazo = computed(() => (this.a().fantasma ? '#9AA6B2' : '#3A2E2A'));
}

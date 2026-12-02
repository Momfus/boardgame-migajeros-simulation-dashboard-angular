import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

interface Seccion {
  ruta: string;
  icono: string;
  titulo: string;
  paraQue: string;
  pasos: string[];
  ojo?: string;
}

/** Tutorial del tablero: para qué sirve cada sección y un recorrido típico. */
import { Ayuda, PalomaGuia } from '../shared/ayuda';
import { Paloma } from '../shared/paloma';
@Component({
  selector: 'app-tutorial',
  imports: [RouterLink, Paloma, PalomaGuia],
  template: `
    <div class="flex items-center gap-3"><app-paloma avatar="reina" [tam]="64" /><h1 class="titulo-pagina">Tutorial del tablero</h1></div>
    <p class="subtitulo">Este tablero es un laboratorio de reglas de Migajeros: cambiás parámetros, el motor de Python juega cientos de
      partidas con bots y te muestra si el juego quedó parejo. También podés jugar partidas propias contra la IA o entre personas.</p>

    <app-paloma-guia [consejos]="['Yo te guío. Abrí cada sección de abajo para ver para qué sirve y cómo se usa.', 'Los signos ? del tablero explican cada dato: pasá el mouse o tocalos.', 'Si algo no carga, mirá abajo a la izquierda: tiene que decir Motor Python conectado.']" />

    <!-- Cómo funciona -->
    <section class="tarjeta mt-6">
      <h2 class="text-lg font-semibold">🧭 Cómo funciona, en 30 segundos</h2>
      <div class="mt-3 grid gap-3 md:grid-cols-3">
        <div class="rounded-xl bg-crema p-3 text-sm"><b class="text-bordo">1 · Reglas</b><br>Las reglas vigentes son las del
          reglamento v1.7. El mazo es fijo (72 cartas + 8 Conquistas): lo único que se ajusta son números, como la meta,
          las Red Flags para salir o las Migajas iniciales, y pueden ser distintos para 3, 4, 5 y 6 jugadores.</div>
        <div class="rounded-xl bg-crema p-3 text-sm"><b class="text-bordo">2 · Simulación</b><br>El tablero manda la configuración
          al motor de Python (<code>servidor.py</code>), que juega las partidas con bots y guarda los resultados.</div>
        <div class="rounded-xl bg-crema p-3 text-sm"><b class="text-bordo">3 · Lectura</b><br>Los resultados se comparan contra
          objetivos de diseño: ~30% de victorias por Darse Cuenta, partidas de duración razonable, pocas trabadas y asientos parejos.</div>
      </div>
      <p class="mt-3 text-sm text-stone-600">Abajo a la izquierda tiene que decir <b class="text-turquesa">Motor Python conectado</b>.
        Si dice desconectado, el servidor no está corriendo: cerrá todo y volvé a lanzar <code>npm start</code>.</p>
    </section>

    <!-- Novedades v1.7 -->
    <section class="tarjeta mt-6">
      <h2 class="text-lg font-semibold">✂️ Lo nuevo de la v1.7: menos piezas, misma tensión</h2>
      <p class="mt-1 text-sm text-stone-500">Se aplicó la revisión del diseñador (propuestas «sacar y sumar»): se sacan reglas que casi no cambiaban la partida y se simplifican números.</p>
      <ul class="mt-3 grid gap-3 text-sm md:grid-cols-2">
        <li class="rounded-xl bg-crema p-3"><b class="text-bordo">👑 La meta viene en la Conquista</b><br>Cada Conquista trae impresa su meta para 3 · 4 · 5 · 6 jugadores. Chau tabla de metas + modificador. Lo ves en Cartas.</li>
        <li class="rounded-xl bg-crema p-3"><b class="text-bordo">🚩 Siempre 3 Red Flags para salir</b><br>En todas las escalas. Tope de Migajas para salir: 8 · 10 · 8 · 8. En «Amor Fugaz»: 2 Red Flags (3 en 5–6 jugadores), sin tope.</li>
        <li class="rounded-xl bg-crema p-3"><b class="text-bordo">🗑️ Afuera: Trueque de Descarte y Borrador</b><br>El Borrador queda como variante opcional «Chat privado» (<code>v1_7_chat_privado</code>). El Trueque solo sirve para comparar con la v1.6.</li>
        <li class="rounded-xl bg-crema p-3"><b class="text-bordo">🫂 «¡Amigo, date cuenta!» no gasta acción</b><br>Una vez por turno la jugás gratis. Compensa la salida que se perdió con el Trueque.</li>
        <li class="rounded-xl bg-crema p-3"><b class="text-bordo">🙋 «¿Quién me da bola?» con 5 y 6</b><br>Con mesas grandes la negociación es una ronda de ofertas: pedís una familia, cada uno ofrece una vez y elegís.</li>
        <li class="rounded-xl bg-crema p-3"><b class="text-bordo">💘 Amor Fugaz con El Casi Algo</b><br>Meta 22 en todas las escalas. Se recomienda El Casi Algo como primera Conquista: es la más pareja.</li>
      </ul>
    </section>

    <!-- Novedades v1.6 -->
    <section class="tarjeta mt-6">
      <h2 class="text-lg font-semibold">⏱ Lo de la v1.6: ritmo</h2>
      <p class="mt-1 text-sm text-stone-500">No hay mecánicas nuevas: se afina cuánto se espera, cuánto tarda un trato y cuánto se tarda en preparar la mesa.</p>
      <ul class="mt-3 grid gap-3 text-sm md:grid-cols-2">
        <li class="rounded-xl bg-crema p-3"><b class="text-bordo">👀 Regla del visto</b><br>Ofrecé; si el otro no contesta mientras contás hasta 10, te clavó el visto y no hay trato. Una sola contraoferta. Vale también en «Amor Fugaz».</li>
        <li class="rounded-xl bg-crema p-3"><b class="text-bordo">🍞 Tope para salir</b><br>Para salir con Darse Cuenta hay que tener pocas Migajas (v1.7: 8 · 10 · 8 · 8). En «Amor Fugaz» sigue sin tope.</li>
        <li class="rounded-xl bg-crema p-3"><b class="text-bordo">🗺️ Mapa de la mesa</b><br>El manual trae un dibujo de dónde va cada cosa: Conquista al centro, Mercado, mazo, Archivo y Banco; frente a cada uno, mano e Inversión.</li>
        <li class="rounded-xl bg-crema p-3"><b class="text-bordo">📊 Gráfica de duración</b><br>En Resultados, los minutos estimados por escala y variante, con la línea de 30 min. En Jugar, un reloj de partida para medir las pruebas.</li>
      </ul>
    </section>

    <!-- Novedades v1.5 -->
    <section class="tarjeta mt-6">
      <h2 class="text-lg font-semibold">💘 Lo nuevo de la v1.5: «Amor Fugaz» y las promesas</h2>
      <div class="mt-3 grid gap-3 md:grid-cols-2">
        <div class="rounded-xl border border-coral/40 bg-coral/10 p-3 text-sm"><b class="text-bordo">💘 Amor Fugaz</b> (variante <code>v1_7_amor_fugaz</code>)<br>
          El mismo juego con menos piezas, para la primera vez: ~15 minutos con 3–4 (~25 con 5–6) y se explica en 3. Meta del Rey 22 en todas las escalas;
          salís con 2 Red Flags (3 en 5–6 jugadores), sin tope de Migajas. Sin Manía y sin Releer el Chat. Primera Conquista recomendada: El Casi Algo. En Jugar lo elegís con un toque.</div>
        <div class="rounded-xl border border-turquesa/40 bg-turquesa/10 p-3 text-sm"><b class="text-bordo">🤞 Promesas en los tratos</b><br>
          Además de cartas y Migajas podés prometer Migajas para después («te doy 2 en mi próximo turno»). Cumplir es opcional (como en la vida real):
          al empezar tu próximo turno decidís. En el registro, 💌 es una promesa cumplida y 💔 una rota.</div>
      </div>
    </section>

    <!-- Recorrido típico -->
    <section class="tarjeta mt-6">
      <h2 class="text-lg font-semibold">🛤️ Recorrido típico para probar un cambio</h2>
      <ol class="mt-3 space-y-2 text-sm">
        @for (p of recorrido; track $index; let i = $index) {
          <li class="flex gap-3"><span class="flex size-6 shrink-0 items-center justify-center rounded-full bg-bordo text-xs font-bold text-crema">{{ i + 1 }}</span>
            <span><b>{{ p[0] }}</b> {{ p[1] }}</span></li>
        }
      </ol>
    </section>

    <!-- Índice -->
    <div class="mt-6 flex flex-wrap gap-2">
      @for (s of secciones; track s.ruta) {
        <button class="chip border border-stone-300 bg-white px-3 py-1 text-sm" [class.font-bold]="abierta() === s.ruta"
                (click)="abierta.set(abierta() === s.ruta ? '' : s.ruta)">{{ s.icono }} {{ s.titulo }}</button>
      }
    </div>

    <!-- Secciones -->
    <div class="mt-4 space-y-3">
      @for (s of secciones; track s.ruta) {
        <section class="tarjeta" [class.ring-2]="abierta() === s.ruta" [class.ring-bordo]="abierta() === s.ruta">
          <button class="flex w-full items-center justify-between gap-3 text-left" (click)="abierta.set(abierta() === s.ruta ? '' : s.ruta)">
            <h2 class="flex items-center gap-2 text-lg font-semibold"><span>{{ s.icono }}</span>{{ s.titulo }}</h2>
            <span class="text-stone-400">{{ abierta() === s.ruta ? '▲' : '▼' }}</span>
          </button>
          <p class="mt-1 text-sm text-stone-600">{{ s.paraQue }}</p>
          @if (abierta() === s.ruta) {
            <ul class="mt-3 list-disc space-y-1.5 pl-5 text-sm">
              @for (p of s.pasos; track $index) { <li>{{ p }}</li> }
            </ul>
            @if (s.ojo) { <p class="mt-3 rounded-lg border border-alerta/50 bg-alerta/10 p-2 text-sm">⚠️ {{ s.ojo }}</p> }
            <a class="btn-primario mt-3 inline-block" [routerLink]="s.ruta">Ir a {{ s.titulo }} →</a>
          }
        </section>
      }
    </div>

    <!-- Glosario -->
    <section class="tarjeta mt-6">
      <h2 class="text-lg font-semibold">📖 Palabras que vas a ver</h2>
      <dl class="mt-3 grid gap-3 text-sm md:grid-cols-2">
        @for (g of glosario; track g[0]) {
          <div><dt class="font-semibold text-bordo">{{ g[0] }}</dt><dd class="text-stone-600">{{ g[1] }}</dd></div>
        }
      </dl>
    </section>
  `,
})
export class TutorialPagina {
  protected readonly abierta = signal('/reglas');

  protected readonly recorrido: [string, string][] = [
    ['Mirá la línea base.', 'En Ejecutar corré v1_7_oficial con 300 partidas por escala y mirá el semáforo en Resultados.'],
    ['Creá una variante.', 'En Variantes tocá "Nueva variante" y activá "Cambiar" solo en el parámetro que querés probar (por ejemplo, la meta en 6J).'],
    ['Guardá.', 'Los cambios se guardan en simulador-python/config/variantes.json. Si te olvidás, Ejecutar los guarda antes de correr.'],
    ['Simulá las dos.', 'En Ejecutar elegí v1_7_oficial y tu variante, las cuatro escalas y la misma semilla.'],
    ['Compará.', 'En Resultados mirá el semáforo, el % de Darse Cuenta por escala y la ventaja por asiento.'],
    ['Probalo en mesa.', 'En Jugar armá una partida con tu variante, o mirá una Partida narrada para ver si la regla se siente bien.'],
    ['Guardá el set.', 'Si te gusta, en Configuraciones guardalo como set con nombre o exportalo a .json para compartirlo.'],
  ];

  protected readonly secciones: Seccion[] = [
    {
      ruta: '/', icono: '🏠', titulo: 'Inicio',
      paraQue: 'Resumen de la última simulación y accesos rápidos.',
      pasos: [
        'Las tarjetas de arriba muestran partidas simuladas, % de victorias por Darse Cuenta, rondas promedio y cuántas escalas cumplen los KPIs (de la variante oficial).',
        'Los botones "Correr simulación" y "Crear variante" te llevan directo a esas secciones.',
        'Abajo ves si el motor de Python está conectado y cuántas variantes hay configuradas.',
      ],
    },
    {
      ruta: '/reglas', icono: '📜', titulo: 'Reglas base',
      paraQue: 'Los números del reglamento vigente. Todas las variantes heredan de acá.',
      pasos: [
        'Migajas iniciales por asiento: una fila por cantidad de jugadores y una columna por asiento (J1 es quien empieza). Los botones +0, +1 y +2 escalonan la fila; "Repartidas" indica cuánto sale del Banco.',
        'Cada parámetro dice entre paréntesis el valor oficial de la v1.7 (y, si cambia, el de «Amor Fugaz»).',
        'Los que muestran 3J / 4J / 5J / 6J se pueden fijar distinto por cantidad de jugadores. Así se balancea el juego, porque el mazo no cambia.',
        'Tocá "Guardar cambios" para que el motor los use.',
      ],
      ojo: 'Cambiar la base cambia todas las variantes. Para probar algo puntual, conviene hacer una variante y dejar la base como el reglamento oficial.',
    },
    {
      ruta: '/variantes', icono: '🧪', titulo: 'Variantes',
      paraQue: 'Versiones alternativas de las reglas para comparar contra la oficial.',
      pasos: [
        '"Nueva variante" crea una copia vacía: hereda todo de la base.',
        'Activá "Cambiar" solo en lo que querés probar. Lo demás sigue igual a la base.',
        'Escribí una descripción corta: aparece en el reporte y en los resultados.',
        'Podés duplicar o borrar variantes. v1_7_oficial representa el reglamento vigente: conviene no tocarla.',
      ],
    },
    {
      ruta: '/bots', icono: '🤖', titulo: 'Bots',
      paraQue: 'Quiénes se sientan a la mesa en la simulación y cómo juegan.',
      pasos: [
        'Mezcla de la mesa: el peso con que se sortea el perfil de cada asiento (0 = ese perfil no juega).',
        'Perfiles: codicioso (va por la corona), salidor (busca Darse Cuenta), agresivo (ataca al líder), adaptativo (cambia de plan según su mano) y al azar (línea base).',
        'Cada perfil tiene perillas: interés en Caprichos, agresividad, uso de Excusas y desconfianza (no pasarle Red Flags a quien parece estar por irse).',
      ],
      ojo: 'Los bots son una aproximación: sirven para comparar variantes entre sí, no para predecir una mesa real.',
    },
    {
      ruta: '/ejecutar', icono: '▶️', titulo: 'Ejecutar',
      paraQue: 'Lanza la simulación en el motor de Python.',
      pasos: [
        'Elegí las variantes a comparar y las escalas (3, 4, 5 y 6 jugadores).',
        'Partidas por escala: más partidas dan resultados más estables. 300 es un buen punto; 50 sirve para una prueba rápida.',
        'Semilla: con la misma semilla y las mismas reglas salen exactamente los mismos resultados. Sirve para comparar de forma justa.',
        'Se ve el progreso en vivo. Al terminar, "Ver resultados" te lleva a los gráficos.',
      ],
    },
    {
      ruta: '/resultados', icono: '📊', titulo: 'Resultados y KPIs',
      paraQue: 'Si el juego quedó parejo, y dónde no.',
      pasos: [
        'Objetivos de diseño: definís qué es una partida "sana" (% de Darse Cuenta objetivo y tolerancia, rondas mínimas y máximas, % de trabadas y Crisis máximas).',
        'Semáforo: por variante y escala. Verde cumple todo, amarillo falla un KPI y rojo falla dos o más. Pasá el mouse para ver qué falla.',
        'Comparar variantes: elegí una métrica (Darse Cuenta, Rey, rondas, tratos...) y mirala lado a lado.',
        'Detalle de una variante: victorias por perfil de bot, por Conquista y por asiento. Si J1 gana mucho más que los demás, la compensación por asiento no alcanza.',
        '"Reporte HTML" abre el reporte completo que genera el motor.',
      ],
    },
    {
      ruta: '/jugar', icono: '🎲', titulo: 'Jugar',
      paraQue: 'Una partida real con el motor: personas y bots en la misma mesa.',
      pasos: [
        'Armá la mesa (3 a 6 jugadores): cada asiento es Humano o IA. El orden de la lista es el orden de turno.',
        'Tocá la paloma de cada asiento para elegir su avatar entre 12 palomas (el Rey de las Migajas, la Influencer, la Ghosting...). Se ve en la mesa durante la partida.',
        'Elegí 💘 Amor Fugaz (introductorio, ~15 min con 3–4) o 💍 Juego completo, o cualquier variante de la lista; después la Conquista (El Casi Algo es la recomendada para empezar) y, si querés, una semilla.',
        'En el trato podés sumar una 🤞 Promesa (Migajas para después, 0 a 5). En tu próximo turno te pregunta si cumplís: 💌 sí o 💔 «después hablamos».',
        'Con varias personas en la misma compu, cuando le toca decidir a otra aparece "Pasale la compu a..." para que nadie vea cartas ajenas.',
        'En cualquier momento del turno, "👁 Mostrar cartas de..." muestra la mano de quien tiene el turno, y "🙈 Ocultar" las tapa para pasar la compu. Está arriba y en el panel del jugador.',
        '"Ver todas las manos" destapa todo (para revisar reglas, no para jugar).',
        'El registro de la derecha cuenta cada jugada; la Conquista muestra sus Caprichos y su Manía.',
      ],
    },
    {
      ruta: '/partida', icono: '🎙️', titulo: 'Partida narrada',
      paraQue: 'Una partida de bots contada jugada a jugada.',
      pasos: [
        'Elegí variante, cantidad de jugadores, Conquista y semilla.',
        'Sirve para detectar reglas raras y para compararla con una partida en mesa física.',
        'Con la misma semilla, la partida se repite igual.',
      ],
    },
    {
      ruta: '/configuraciones', icono: '💾', titulo: 'Configuraciones',
      paraQue: 'Guardar, cargar y compartir conjuntos de reglas.',
      pasos: [
        'Guardar como set: guarda reglas, variantes, bots, simulación, cartas y Conquistas con un nombre, en simulador-python/sets/.',
        '"Cargar" vuelve activo un set. Antes se hace un respaldo automático de lo que había.',
        'Exportar a .json te da un archivo para abrir en otra computadora. "Importar archivo" lo aplica o lo guarda como set.',
        'Si importás un archivo viejo, los parámetros que ya no existen (por ejemplo, el escalado de mazo) se ignoran.',
      ],
    },
    {
      ruta: '/cartas', icono: '🃏', titulo: 'Cartas del GDD',
      paraQue: 'Las 72 cartas y las 8 Conquistas que usa el motor.',
      pasos: [
        'Filtrá por familia: Atención 21, Histeriqueo 25, Excusas 13 y Realidad 13.',
        'Cada carta muestra copias, etiquetas, regla y frase. Las de efecto declarado en datos muestran sus operaciones.',
        'Las Conquistas muestran sus Caprichos, la Manía y la dificultad medida con simulación.',
      ],
    },
  ];

  protected readonly glosario: [string, string][] = [
    ['Signo ?', 'Pasá el mouse, tocalo o enfocalo con Tab: muestra una explicación corta de ese dato.'],
    ['Escala', 'La cantidad de jugadores: 3J, 4J, 5J o 6J.'],
    ['Variante', 'Una versión de las reglas que cambia algunos parámetros respecto de la base.'],
    ['% Darse Cuenta / % Rey', 'De cada 100 partidas, cuántas se ganan saliendo con Darse Cuenta y cuántas llegando a la meta de Migajas. El objetivo es ~30 / 70.'],
    ['Trabada', 'Partida en la que nadie ganó antes del límite de rondas del simulador. Tiene que ser casi 0%.'],
    ['Ronda', 'Una vuelta completa a la mesa (cada jugador juega un turno).'],
    ['Ventaja por asiento', '% de victorias según el orden de turno. Lo justo es 1 / cantidad de jugadores (25% en 4J).'],
    ['Semilla', 'Número que fija el azar: misma semilla y mismas reglas dan los mismos resultados.'],
    ['Amor Fugaz', 'El modo introductorio de la v1.7: el mismo juego con menos piezas (meta 22, salir con 2 Red Flags, 3 en 5–6, sin tope de Migajas, sin Manía ni Releer el Chat). El juego completo es Amor Fugaz con tres cosas más: Manía, la meta de la Conquista y Releer el Chat (y más Red Flags para salir).'],
    ['Promesa 🤞', 'Migajas que prometés en un trato para tu próximo turno. Nada obliga a cumplirla: solo se entrega lo que se da en el momento.'],
    ['Mazo fijo', 'Siempre 72 cartas + 8 Conquistas, juegue quien juegue. El balance se hace solo con parámetros.'],
  ];
}

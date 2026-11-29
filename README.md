# Dashboard Migajeros (Angular 22 + Tailwind 4 + Chart.js 4)

Tablero para editar reglas y variantes, correr simulaciones del motor de Python y ver KPIs y gráficas.

## Levantarlo paso a paso

1. Requisitos: Node.js 22.22+, 24.15+ o 26+ (`node -v`) y Python 3.9+ (`python3 --version`).
2. Entrá a la carpeta: `cd ~/Downloads/Migajeros/Proyecto-claude/dashboard-angular`
3. Instalá dependencias (la primera vez o después de clonar): `npm install`
4. Levantá todo: `npm start` (arranca el servidor de Python y Angular, y abre http://localhost:4200)
   - Si ya tenés `python3 servidor.py` corriendo aparte: `npm run web`
5. Verificá que la barra lateral diga **Motor Python conectado**.
6. Para cortar: Ctrl+C.

En **Reglas base** y **Variantes** está la tabla **Migajas iniciales por asiento** (3J–6J × J1–J6).
Editás cada celda o usás los atajos +0/+1/+2, guardás y corrés la simulación desde **Ejecutar**.
En **Resultados** el gráfico "Ventaja por asiento" muestra si quedó parejo.

## Pantallas

- **Inicio**: resumen de la última corrida y accesos rápidos.
- **Reglas base**: todas las reglas del GDD con sliders e interruptores.
- **Variantes**: crear, duplicar, renombrar y borrar; activás "Cambiar" solo en lo que difiere de la base.
- **Bots**: mezcla de perfiles en la mesa y cómo juega cada uno.
- **Ejecutar**: elegís variantes, jugadores y partidas, con progreso en vivo.
- **Resultados y KPIs**: objetivos editables, semáforo por variante y escala, comparación, detalle y tabla.
- **Jugar**: partida real en la compu con las reglas del motor. Jugadores humanos (se pasan la compu) e IA (5 perfiles), turno a turno: trato, acciones, reacciones, «¡Amigo!» y cierre. Opción de ver todas las manos para depurar.
- **Configuraciones**: guardar la configuración activa como *set de reglas* con nombre, cargar/borrar sets, exportar a un `.json` (reglas, variantes, bots, cartas y Conquistas) e importarlo en otra compu (aplicar ya o guardar como set; antes se guarda un respaldo en `simulador-python/config/respaldo/`).
- **Partida narrada**: una partida jugada a jugada (repetible con semilla).
- **Cartas del GDD**: referencia de cartas y Conquistas.

## Estructura

- `src/app/core/`: API, estado (signals), metadatos de reglas (`campos.ts`) y KPIs.
- `src/app/shared/`: gráfico (Chart.js) y control de regla reutilizable.
- `src/app/paginas/`: una pantalla por archivo (rutas con carga diferida).
- `proxy.conf.json`: redirige `/api` al servidor de Python.

Para sumar una regla nueva al formulario, agregala en `src/app/core/campos.ts` (y en el motor de Python).

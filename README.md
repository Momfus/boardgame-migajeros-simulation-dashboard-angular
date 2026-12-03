# Dashboard Migajeros (Angular 22 + Tailwind 4 + Chart.js 4)

Tablero para editar reglas y variantes, correr simulaciones del motor de Python y ver KPIs y gráficas.

## Levantarlo paso a paso

1. Requisitos: Node.js 22.22+, 24.15+ o 26+ (`node -v`) y Python 3.9+ (`python3 --version`).
2. Entrá a la carpeta que tienes: `cd ~/boardgame-migajeros-simulation-dashboard-angular`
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
- **Jugar**: partida real en la compu con las reglas del motor. Jugadores humanos (se pasan la compu) e IA (5 perfiles), turno a turno: trato, acciones, reacciones, «¡Date Cuenta!» y cierre. Opción de ver todas las manos para depurar.
- **Configuraciones**: guardar la configuración activa como *set de reglas* con nombre, cargar/borrar sets, exportar a un `.json` (reglas, variantes, bots, cartas y Conquistas) e importarlo en otra compu (aplicar ya o guardar como set; antes se guarda un respaldo en `simulador-python/config/respaldo/`).
- **Partida narrada**: una partida jugada a jugada (repetible con semilla).
- **Cartas del GDD**: referencia de cartas y Conquistas.

## Estructura

- `src/app/core/`: API, estado (signals), metadatos de reglas (`campos.ts`) y KPIs.
- `src/app/shared/`: gráfico (Chart.js) y control de regla reutilizable.
- `src/app/paginas/`: una pantalla por archivo (rutas con carga diferida).
- `proxy.conf.json`: redirige `/api` al servidor de Python.

Para sumar una regla nueva al formulario, agregala en `src/app/core/campos.ts` (y en el motor de Python).

# Proyecto Migajeros (Estructura general)

| Carpeta / archivo | Qué es |
|---|---|
| `imprimibles/` | **Planchas A4 en PDF**: 72 cartas, 8 Conquistas, 6 tarjetas de referencia y fichas de Migajas (`python3 generar_planchas.py`) |
| `simulador-python/` | **Motor de simulación y datos** (Python 3.9+, sin dependencias) |
| `dashboard-angular/` | **Tablero de control y visualización** (Angular 22, Tailwind 4, Chart.js 4) |

## Requisitos (una sola vez)

| Herramienta | Versión | Cómo verificar | Dónde conseguirla |
|---|---|---|---|
| Python | 3.9 o más nuevo | `python3 --version` | Viene con macOS · https://www.python.org/downloads/ |
| Node.js | 22.22+, 24.15+ o 26+ (lo pide Angular 22) | `node -v` | https://nodejs.org (versión LTS) |
| Git | cualquiera | `git --version` | macOS lo instala con `xcode-select --install` |

## Paso a paso: motor de Python (simulador)

1. Abrí la Terminal y entrá a la carpeta del simulador:
   ```bash
   cd ~/simulador-python
   ```
2. Chequeá que el mazo y las reglas estén bien (tiene que decir "Todo OK"):
   ```bash
   python3 simular.py --validar
   ```
3. Corré una simulación rápida y abrí el reporte:
   ```bash
   python3 simular.py --partidas 50 --variantes v1_6_oficial --abrir
   ```
4. (Opcional) Mirá una partida narrada jugada a jugada:
   ```bash
   python3 simular.py --narrar --jugadores 4 --variantes v1_6_oficial
   ```
5. Para usarlo desde el tablero, dejá corriendo el servidor (no se cierra hasta Ctrl+C):
   ```bash
   python3 servidor.py
   ```
   Tiene que mostrar `Servidor de Migajeros en http://localhost:8765`.

No hay que instalar paquetes de Python.

## Paso a paso: tablero de Angular

1. En otra Terminal, entrá a la carpeta del tablero:
   ```bash
   cd ~/dashboard-angular
   ```
2. Instalá las dependencias (solo la primera vez, o después de clonar el repo):
   ```bash
   npm install
   ```
3. Levantá todo con un solo comando (arranca también el servidor de Python y abre el navegador):
   ```bash
   npm start
   ```
   Si ya tenés `python3 servidor.py` corriendo en otra terminal, usá `npm run web` en su lugar.
4. Entrá a http://localhost:4200. En la barra lateral, abajo, tiene que decir **Motor Python conectado** en verde.
5. Para cortar, apretá Ctrl+C en la terminal.

Problemas comunes:
- **"Motor Python desconectado"**: el servidor no está corriendo. Hacé el paso 5 de Python.
- **`Address already in use`**: ya hay un servidor abierto en ese puerto. Cerralo, o usá el que ya está.
- **Error de versión de Node al hacer `npm install`**: actualizá Node a una versión LTS.

## Compartir una configuración

En el tablero, **💾 Configuraciones → Exportar a archivo .json** genera un archivo con todas las reglas, variantes, bots, cartas
y Conquistas. En otra compu, con el programa corriendo: **Configuraciones → Importar archivo** (podés aplicarlo ya o guardarlo como set).
Los sets con nombre se guardan en `simulador-python/sets/` y viajan con el repo de GitHub.


## Cómo se conectan

```
Angular (localhost:4200) ──/api──▶ servidor.py (localhost:8765) ──▶ motor de simulación
        ▲                                   │
        └──────── resumen.json ◀────────────┘   config/variantes.json ◀── lo que editás en el tablero
```

Todo lo que cambiás en el tablero se guarda en `simulador-python/config/variantes.json`
(con una copia del estado anterior en `variantes.backup.json`), así que también sirve para la línea de comandos.


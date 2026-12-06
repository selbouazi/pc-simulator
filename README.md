# PC Simulator · Cómo funciona un PC por dentro

Una web educativa e interactiva que explica, con animaciones paso a paso, qué ocurre dentro de un ordenador. La idea es ver el camino que siguen los datos entre las piezas, en vez de solo leerlo.

La primera animación es **«Qué pasa cuando abres un programa»**: desde el doble clic hasta que la ventana aparece en el monitor.

## Qué incluye

- **Diagrama de la placa base en SVG** con CPU (núcleos y cachés L1, L2 y L3), RAM, SSD NVMe, chipset, ranura PCIe, fuente de alimentación, puertos traseros, ratón y monitor. Cada pieza se puede pulsar para abrir un panel con una explicación corta.
- **Seis pasos animados.** Los datos viajan por los buses:
  1. El doble clic llega por USB al chipset y a la CPU.
  2. El sistema operativo pide el archivo al SSD por el bus NVMe/PCIe.
  3. Los datos se copian del SSD a la RAM.
  4. La CPU lee las instrucciones pasando por la caché (L3 → L2 → L1) y las ejecuta.
  5. Se dibuja la ventana.
  6. La imagen sale por HDMI/DisplayPort al monitor.
- **Dos configuraciones de PC** que se cambian con un selector:
  - **PC A · iGPU:** la gráfica está dentro de la CPU y usa parte de la RAM como memoria de vídeo.
  - **PC B · GPU dedicada:** una tarjeta en la ranura PCIe, con su propia VRAM y su propia alimentación.

  En los pasos 5 y 6 el recorrido cambia según el PC elegido. Lo que cambia se resalta en ámbar.
- **Capa de software** en los pasos 2 y 4. Muestra que son el sistema operativo, el kernel, el driver y el planificador quienes gestionan cada petición, no solo el hardware.
- **Controles:** anterior, siguiente, reproducir y pausar, cambio de velocidad y una barra de progreso para saltar a cualquier paso.
- **Accesibilidad:** se puede usar entero con teclado (atajos ← → para cambiar de paso y espacio para reproducir o pausar) y el foco siempre es visible. Los textos tienen buen contraste y la web respeta `prefers-reduced-motion`: si el sistema pide menos movimiento, el recorrido se muestra completo y sin animación.
- **Modo claro y oscuro** y diseño adaptado a móvil (el diagrama se desliza hacia los lados).

## Tecnologías

- [React](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/)
- [Vite](https://vite.dev/) para desarrollo y build
- SVG + CSS para el diagrama y las animaciones, sin librerías de animación
- [Oxlint](https://oxc.rs/) como linter, con las reglas de React y de accesibilidad (`jsx-a11y`)

No hay backend: es una web estática.

## Ejecutar en local

Necesitas Node.js 20 o superior.

```bash
git clone https://github.com/selbouazi/pc-simulator.git
cd pc-simulator
npm install
npm run dev
```

Abre la dirección que muestra la terminal (por defecto `http://localhost:5173`).

Otros comandos:

| Comando             | Qué hace                                        |
| ------------------- | ----------------------------------------------- |
| `npm run build`     | Comprueba los tipos y genera la web en `dist/`  |
| `npm run preview`   | Sirve en local la versión generada en `dist/`   |
| `npm run lint`      | Pasa el linter                                  |
| `npm run typecheck` | Solo comprueba los tipos                        |

## Desplegar en Vercel

1. Sube el repositorio a GitHub.
2. En [Vercel](https://vercel.com/new), importa el repositorio.
3. Vercel detecta que es un proyecto de Vite y no hace falta configurar nada. Para comprobarlo:
   - Build command: `npm run build`
   - Output directory: `dist`
4. Pulsa **Deploy**. Cada push a la rama principal publica una versión nueva.

También se puede desplegar desde la terminal con la CLI de Vercel:

```bash
npx vercel        # despliegue de prueba
npx vercel --prod # despliegue a producción
```

## Estructura del proyecto

```
src/
├── data/                  # Todo el contenido, separado de los componentes
│   ├── parts.ts           # Textos de cada pieza
│   ├── buses.ts           # Nombre y descripción de cada bus
│   ├── pcConfigs.ts       # PC A y PC B: qué piezas y buses tiene cada uno
│   └── animations/
│       ├── index.ts       # Registro de animaciones
│       └── openProgram.ts # Los pasos de «Qué pasa cuando abres un programa»
├── types/                 # Tipos compartidos (piezas, buses, pasos…)
├── lib/timeline.ts        # Cálculo del progreso de cada paso y de cada bus
├── hooks/                 # Reproductor, tema y movimiento reducido
├── components/
│   ├── board/             # Diagrama SVG: placa, piezas, buses y paquete de datos
│   ├── player/            # Controles, barra de pasos, texto y capa de software
│   ├── panels/            # Panel con la explicación de cada pieza
│   ├── layout/            # Cabecera, selector de PC y leyenda
│   └── AnimationView.tsx  # Junta todo para una animación
└── styles/global.css      # Estilos y colores de los dos temas
```

### Cómo se modela una animación

Cada animación es un archivo de datos con una lista de pasos. Cada paso tiene una variante para cada PC (`A` y `B`) con:

- `text` y `why`: qué ocurre y por qué.
- `route`: los buses que recorren los datos, en orden, y el nombre de lo que viaja (`clic`, `datos`, `instrucciones`…).
- `highlight`: las piezas que participan.
- `diff` (opcional): lo que cambia respecto al otro PC, con las piezas y buses que se resaltan.

Opcionalmente, el paso puede tener una capa de `software` con las capas que gestionan la petición.

Si un paso es igual en los dos PCs, se usa el mismo objeto para ambas variantes (`both(...)`).

### Añadir una animación nueva

1. Crea un archivo en `src/data/animations/` (por ejemplo `keyPress.ts`) con sus pasos.
2. Si necesitas piezas o buses nuevos, añádelos a `types`, `data/parts.ts`, `data/buses.ts` y a la geometría de `components/board/geometry.ts`.
3. Regístrala en `src/data/animations/index.ts`.

Ideas para las siguientes: «qué pasa al pulsar una tecla» y «el arranque del PC».

## Nota

Los diagramas están simplificados a propósito. Por ejemplo, en una CPU real la iGPU accede a la RAM a través del mismo controlador de memoria que los núcleos. El objetivo es que se entienda la idea general, no representar un modelo concreto de hardware.

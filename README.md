# PC Simulator · Cómo funciona un PC por dentro

Una web de scroll cinematográfico en 3D: bajas por un PC real, desde la torre entera hasta un transistor, y ves cómo viaja la información por dentro.

Se pueden comparar dos PCs:
- **PC A:** con gráfica integrada en la CPU (iGPU).
- **PC B:** con una gráfica dedicada, que tiene su propia VRAM.

La idea es que todo sea un único objeto 3D que nunca se corta: la cámara se acerca, las piezas se abren y cada escena nace de la anterior.

> **Estado:** fase 2 de 8 (PC y despiece). Ya están el PC modelado pieza a pieza, la portada, la vista general con etiquetas, el despiece con la analogía de la cocina y el cambio animado entre el PC A y el PC B. Las escenas 3 a 14 tienen texto y plano de cámara, pero todavía no sus animaciones propias.

## Qué hay ahora mismo

- **Escena 3D** con React Three Fiber:
  - estudio oscuro con reflejos generados en local, sombras de contacto y bloom;
  - un PC completo modelado por código con medidas reales: caja ATX media con cristal templado, placa base con zócalo LGA, VRM, ranuras y conectores, CPU, disipador de torre con tubos de calor, dos módulos DDR5, SSD M.2, fuente, ventiladores y cables;
  - en el PC B, además, tarjeta gráfica de doble ranura con tres ventiladores y su cable de 8 pines, y dos ventiladores frontales.
- **Escena 0 (portada):** la torre se balancea despacio en una sala oscura, con polvo flotando en un haz de luz. Al bajar, el cristal se aclara y la cámara entra.
- **Escena 1 (vista general):** las etiquetas aparecen una a una. Al pasar el ratón por una pieza se resalta y sale una tarjeta con su nombre, qué hace y un dato curioso; al pulsarla, la web salta a su escena.
- **Escena 2 (despiece):** las piezas se separan agrupadas por función, unidas a la placa con líneas finas, y se iluminan por turnos con su papel en la cocina (la CPU es el cocinero, la RAM la encimera…). Al seguir bajando vuelven a su sitio con un pequeño rebote.
- **Cambio PC A / PC B** en cualquier escena: la gráfica entra deslizándose, crecen los ventiladores frontales y cambian las etiquetas de la RAM (8 / 16 GB) y de la fuente (350 / 650 W).
- **Scroll como control principal.** El scroll de la página mueve una línea de tiempo global y cada escena ocupa un tramo:
  - la primera parte del tramo es un plano fijo para leer;
  - el resto es la transición de cámara hacia la escena siguiente.
- **Barra lateral con 15 puntos** para saltar a cualquier escena.
- **Panel de información** con título, texto (nivel simple o técnico), diferencias entre PC A y PC B y un botón «Saber más». En móvil es una tarjeta inferior que se despliega.
- **Controles siempre visibles:** PC A/B, nivel simple/técnico, velocidad lento/normal/real, pausa, sonido y calidad automática/alta/baja.
- **Calidad automática:** la escala de píxeles baja sola si caen los fps. En calidad baja se desactiva el postprocesado.
- **Accesibilidad:**
  - flechas ← → para pasar de escena;
  - foco visible;
  - texto sobre fondo opaco;
  - si el sistema pide reducir el movimiento, la cámara salta de plano con un fundido en vez de volar.
- **Sin WebGL2:** aparece un aviso claro y los textos siguen disponibles.

## Catálogo de piezas y compatibilidad

El siguiente paso del proyecto es que cada visitante monte su propio PC. La base ya está hecha, sin 3D:

- **Catálogo** (`src/catalog/data/`): 10 CPUs, 12 placas base, 10 kits de RAM, 10 gráficas, 6 SSD, 10 fuentes, 10 disipadores, 5 ventiladores y 10 cajas, con modelos reales y cifras orientativas.
- **Reglas de compatibilidad** (`src/catalog/compat.ts`), comprobadas en tres etapas: primero si las piezas entran, luego si el PC arranca y por último cuánto rinde. Cada problema tiene una gravedad: *no se monta*, *no arranca*, *funciona con límites* o *aviso*.
- **Cálculos de la simulación** (`src/catalog/stats.ts`): consumo y consumo de la pared, velocidad y ancho de banda de la RAM, enlace PCIe de la gráfica y del SSD, calor frente a capacidad del disipador y flujo de aire de la caja. Son modelos simples y educativos, no predicen valores reales.
- **Montajes de ejemplo** (`src/catalog/presets.ts`): el *Ejemplo A* usa la gráfica integrada y el *Ejemplo B* añade una tarjeta dedicada.
- **Panel «Monta tu PC»** (botón de la barra superior): el catálogo por categorías, con cada pieza marcada según cómo quedaría el montaje si la eligieras, los interruptores de XMP/EXPO y BIOS, los ventiladores de la caja y el informe de compatibilidad con los datos de la simulación, todo en directo. La escena 3D muestra por ahora la variante con o sin gráfica dedicada; los modelos ajustados a cada pieza llegan después.

Para verlo en la consola:

```bash
npm run comprobar   # informe de los ejemplos y de varios montajes con fallos
npm test            # pruebas de las reglas
```

Las pruebas usan el ejecutor de tests que trae Node.js (versión 22.18 o superior), sin dependencias extra.

## Tecnologías

| Parte | Elección |
| --- | --- |
| Base | Vite + React + TypeScript |
| 3D | three.js, React Three Fiber y drei |
| Scroll | GSAP ScrollTrigger sobre el scroll nativo de la página |
| Estado | Zustand |
| Efectos | postprocessing (bloom, viñeta y contorno de la pieza señalada) |
| Interfaz | Tailwind CSS |
| Tipografía | Inter y JetBrains Mono (incluidas en el proyecto, sin CDN) |
| Linter | Oxlint con reglas de React y accesibilidad |

El scroll usa ScrollTrigger sobre el scroll real del documento, y no un scroll simulado dentro del lienzo. Así funcionan el teclado, la inercia táctil del móvil y los saltos con `scrollTo`.

## Ejecutar en local

Necesitas Node.js 22.18 o superior.

```bash
git clone https://github.com/selbouazi/pc-simulator.git
cd pc-simulator
npm install
npm run dev
```

Abre la dirección que muestra la terminal (por defecto `http://localhost:5173`).

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Comprueba tipos y genera la web en `dist/` |
| `npm run preview` | Sirve la versión generada |
| `npm run lint` | Pasa el linter |
| `npm test` | Pruebas del catálogo y de las reglas de compatibilidad |
| `npm run comprobar` | Informe de compatibilidad de varios montajes |

## Desplegar en Vercel

1. Importa el repositorio en [vercel.com/new](https://vercel.com/new).
2. Vercel detecta Vite solo. Build command: `npm run build`, carpeta de salida: `dist`.
3. Pulsa **Deploy**. Cada push a la rama principal publica una versión nueva.

## Estructura

```
src/
├── catalog/
│   ├── data/          # Fichas de las piezas (CPUs, placas, RAM, gráficas, SSD, fuentes, disipadores, ventiladores, cajas)
│   ├── types.ts       # Tipos de las fichas y de un PC montado
│   ├── compat.ts      # Reglas de compatibilidad por etapas
│   ├── stats.ts       # Consumo, memoria, PCIe, calor y flujo de aire
│   └── presets.ts     # Montajes de ejemplo A y B
├── data/
│   ├── scenes.ts      # Las 15 escenas: textos, plano de cámara, piezas y animaciones
│   ├── parts.ts       # Piezas: nombre, función, dato curioso, analogía y escena a la que llevan
│   ├── pcs.ts         # Ficha del PC A y del PC B
│   └── visual.ts      # Código de colores de lo que viaja (datos, instrucciones, energía…)
├── store/
│   └── useAppStore.ts # Estado global: progreso, escena, PC, nivel, velocidad, calidad…
├── timeline/
│   ├── timeline.ts        # Matemática de la línea de tiempo y mezcla de planos de cámara
│   └── scrollTimeline.ts  # Une el scroll de la página con la línea de tiempo
├── three/
│   ├── Experience.tsx       # Lienzo 3D, calidad automática y postprocesado
│   ├── CameraRig.tsx        # Cámara guiada por el scroll y giro limitado al arrastrar
│   ├── Studio.tsx           # Luces, entorno y suelo
│   ├── simClock.ts          # Reloj de la simulación (pausa y velocidad)
│   └── pc/
│       ├── PcModel.tsx      # El PC entero: piezas interactivas, despiece y cambio A/B
│       ├── choreography.ts  # Qué pasa en cada punto del scroll (despiece, cristal, etiquetas…)
│       ├── layout.ts        # Hacia dónde sale cada pieza y dónde va su etiqueta
│       ├── dims.ts          # Medidas reales y posiciones sobre la placa
│       ├── materials.ts     # Materiales PBR compartidos
│       ├── textures.ts      # Texturas pintadas en canvas (pistas de la placa, rejillas, pegatinas)
│       ├── PartLabels.tsx   # Etiquetas y tarjeta flotante (HTML encima del lienzo)
│       ├── IntroAtmosphere.tsx # Haz de luz y polvo de la portada
│       └── Case, Motherboard, Cpu, Cooler, Ram, Ssd, Gpu, Psu, CaseFans, Cables (.tsx)
├── ui/                # Interfaz 2D sobre el lienzo: barra superior, escenas, panel…
│   └── builder/       # Panel «Monta tu PC»: catálogo, ventiladores e informe
├── hooks/             # Teclado y movimiento reducido
├── types/             # Tipos compartidos
├── App.tsx
└── main.tsx
```

### Cómo se define una escena

Cada escena es un objeto en `src/data/scenes.ts`:

```ts
{
  id: 'energia',
  shortTitle: 'Energía',
  title: 'De la pared a los componentes',
  text: { simple: '…', tecnico: '…' },
  more: '…',                                   // «Saber más»
  pcDiff: { A: '…', B: '…' },                  // qué cambia entre PCs (opcional)
  camera: { position: [32, 10, 4], target: [-2, 6, -14], fov: 40 },
  components: ['fuente', 'placa', 'gpu'],      // piezas que se muestran
  animations: ['pulsos-energia', 'corte-fuente'],
  actions: [{ id: 'carga-baja', label: 'Carga baja' }], // botones de simulación (opcional)
}
```

Para añadir o reordenar escenas basta con tocar ese archivo. El motor calcula solo los tramos de scroll, los planos de cámara y la barra lateral.

Las coordenadas 3D están en centímetros. La torre está centrada en el origen, con el cristal lateral hacia +X y los puertos hacia -Z.

## Hoja de ruta

1. ~~Esqueleto~~
2. ~~PC y despiece (escenas 0, 1 y 2, cambio A/B animado)~~
   - ~~2b. Catálogo de piezas y reglas de compatibilidad~~
   - 2c. Montador: elegir piezas y modelos 3D que se ajustan a sus medidas
3. Energía y arranque (escenas 3, 4 y 5)
4. Programas y CPU (escenas 6, 7 y 8)
5. Memoria y almacenamiento (escenas 9 y 10)
6. Gráfica (escena 11)
7. Calor y transistor (escenas 12, 13 y 14)
8. Pulido: rendimiento, móvil, accesibilidad, sonido, créditos y pantalla de carga

## Modelos 3D

Todas las piezas están modeladas con código, sin descargar nada. Si en algún momento se quieren cambiar por modelos glTF con licencia libre, en [`public/models/README.md`](public/models/README.md) está qué buscar, dónde y cómo dejarlos para que encajen.

## Nota sobre la exactitud

Los datos técnicos están contrastados. Cuando algo se simplifica para que se entienda, como el pipeline de la CPU o la física del transistor, el texto de la escena lo indica como esquema.

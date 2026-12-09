# PC Simulator · Cómo funciona un PC por dentro

**Aquí se puede ver:** [pc-simulator.selbouazi.workers.dev](https://pc-simulator.selbouazi.workers.dev/)

Una web de scroll cinematográfico en 3D: bajas por un PC real, desde la torre entera hasta un transistor, y ves cómo viaja la información por dentro.

Se pueden comparar dos PCs:
- **PC A:** con gráfica integrada en la CPU (iGPU).
- **PC B:** con una gráfica dedicada, que tiene su propia VRAM.

La idea es que todo sea un único objeto 3D que nunca se corta: la cámara se acerca, las piezas se abren y cada escena nace de la anterior.

> **Estado:** las 8 fases del plan están terminadas. Cada visitante puede montar su propio PC con piezas reales, que se ven en 3D con su aspecto y medidas, y el recorrido ya enseña la energía, el encendido, el arranque, cómo se abre un programa y el interior de la CPU con sus núcleos e hilos, y una lupa dentro de la RAM (celdas que pierden carga y se refrescan) y del SSD (el controlador reparte los datos entre chips NAND y gana a un disco duro), cómo la gráfica construye un fotograma por etapas mientras la CPU y la GPU compiten por dibujarlo, el calor (se elige la carga y suben las temperaturas, aceleran los ventiladores y el aire entra frío y sale caliente) y un transistor por dentro con las puertas lógicas y un sumador de 1 bit. Tiene pantalla de carga, sonido opcional sintetizado en el navegador, créditos al final del recorrido y lupas que se recolocan en el móvil.

## Qué hay ahora mismo

- **Escena 3D** con React Three Fiber:
  - estudio oscuro con reflejos generados en local, sombras de contacto y bloom;
  - un PC completo modelado por código con medidas reales: caja con cristal templado, placa base con zócalo, VRM, ranuras y conectores, CPU, disipador, RAM, SSD, gráfica, fuente, ventiladores y cables;
  - cada pieza del catálogo tiene su propio aspecto: logos, colores, conectores y forma de su modelo real (placas de cada marca, gráficas con sus ventiladores, disipadores de torre y líquidos, SSD con su pegatina…);
  - cada caja coloca la fuente donde la pone la real (abajo, arriba, de pie delante o en la cámara de atrás), con su frontal, su techo y su cubierta de fuente solo si la tiene;
  - monitor, teclado y ratón junto a la torre desde la escena de la energía.
- **Escena 0 (portada):** la torre se balancea despacio en una sala oscura, con polvo flotando en un haz de luz. Al bajar, el cristal se aclara y la cámara entra.
- **Escena 1 (vista general):** las etiquetas aparecen una a una. Al pasar el ratón por una pieza se resalta y sale una tarjeta con su nombre, qué hace y un dato curioso; al pulsarla, la web salta a su escena.
- **Escena 2 (despiece):** las piezas se separan agrupadas por función, unidas a la placa con líneas finas, y se iluminan por turnos con su papel en la cocina (la CPU es el cocinero, la RAM la encimera…). Al seguir bajando vuelven a su sitio con un pequeño rebote.
- **Cambio PC A / PC B** en cualquier escena: la gráfica entra deslizándose, crecen los ventiladores frontales y cambian las etiquetas de la RAM y de la fuente.
- **Monitor que acompaña al recorrido:** la pantalla enseña lo que pasa en cada escena (apagado, POST de la UEFI, arranque, escritorio, un programa que se abre, un juego) y los fallos del montaje: sin señal, apagones, calor y tirones. Desde el panel se pueden simular fallos típicos (sin gráfica, BIOS sin actualizar, fuente corta, disipador pequeño, gráfica integrada).
- **Dentro de la CPU:** la tapa metálica se aparta y se ve un esquema del chip según la CPU elegida: núcleos P y E con sus hilos, la caché L3, la gráfica integrada y el controlador de memoria; las losetas de las Core Ultra y los chiplets de los Ryzen, con la 3D V-Cache en los X3D.
- **Ciclo de instrucción:** en la escena del núcleo, las instrucciones bajan por las 5 etapas del pipeline al ritmo del reloj, con uno o dos hilos compartiendo la cadena según la CPU.
- **Energía (escena 3):** la alterna entra en zigzag por el cable de la pared y la continua sale de la fuente por los cables y las pistas con el color de cada tensión: 12 V a la CPU y a la gráfica, 5 V a la RAM y 3,3 V al SSD.
- **Encendido (escena 4):** el botón avisa a la placa, la fuente se enciende, la CPU lee la BIOS y comprueba la RAM, el SSD y la gráfica, que se encienden en verde al responder. El monitor da cada «OK» a la vez.
- **Arranque y abrir un programa (escenas 5 y 6):** el sistema se copia del SSD a la RAM; al abrir un programa, la orden baja por las capas de software hasta el SSD, el programa sube a la RAM, la CPU ejecuta sus instrucciones y la imagen llega al monitor por su cable. El botón de la escena repite la secuencia.
- **Cámaras que siguen a su pieza** y se adaptan al tamaño de la caja; el disipador se aparta cuando tapa la CPU o el SSD.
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

## Montador, catálogo y compatibilidad

Cada visitante puede montar su propio PC y verlo en 3D:

- **Catálogo** (`src/catalog/data/`): 30 CPUs, 36 placas base, 30 kits de RAM, 30 gráficas, 18 SSD, 30 fuentes, 30 disipadores, 28 ventiladores y 30 cajas, con modelos reales y cifras orientativas. Hay Intel de 12.ª a 14.ª generación y Core Ultra, Ryzen 5000, 7000 y 9000, gráficas NVIDIA, AMD e Intel Arc, y cajas desde mini-ITX hasta torres grandes.
- **Reglas de compatibilidad** (`src/catalog/compat.ts`), comprobadas en tres etapas: primero si las piezas entran, luego si el PC arranca y por último cuánto rinde. Cada problema tiene una gravedad: *no se monta*, *no arranca*, *funciona con límites* o *aviso*.
- **Cálculos de la simulación** (`src/catalog/stats.ts`): consumo y consumo de la pared, velocidad y ancho de banda de la RAM, enlace PCIe de la gráfica y del SSD, calor frente a capacidad del disipador y flujo de aire de la caja. Son modelos simples y educativos, no predicen valores reales.
- **Montajes de ejemplo** (`src/catalog/presets.ts`): el *Ejemplo A* usa la gráfica integrada y el *Ejemplo B* añade una tarjeta dedicada.
- **PC aleatorio** (`src/catalog/random.ts`): elige cada pieza entre las que encajan con las anteriores (zócalo, memoria, alimentación de la placa, potencia y conectores de la fuente, medidas de la caja, ventiladores que meten y sacan aire) y lo comprueba con las mismas reglas del montador. Nunca sale un PC que no se monte, no arranque o funcione con límites.
- **Núcleos e hilos** (`src/catalog/topology.ts`): a partir de la ficha de cada CPU deduce sus núcleos P y E, los hilos de cada uno y si es un solo chip, chiplets o losetas.
- **Montador «Monta tu PC»** (botón de la barra superior): a pantalla completa y por pasos, con un semáforo por paso. A la derecha, el catálogo del paso con barras para comparar y cada pieza marcada según cómo quedaría el montaje; en el centro, el PC en 3D que se monta pieza a pieza (cada una encaja con un clic y la cámara mira la del paso); abajo, el veredicto y las cifras. Tiene los interruptores de XMP/EXPO y BIOS, el editor de ventiladores, los ejemplos A y B y el botón **🎲 PC aleatorio**.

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
| `npm test` | Pruebas del catálogo, las reglas, el PC aleatorio, los fallos y los núcleos e hilos |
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
│   ├── presets.ts     # Montajes de ejemplo A y B
│   ├── random.ts      # PC aleatorio siempre compatible
│   └── topology.ts    # Núcleos P/E, hilos y chiplets de cada CPU
├── data/
│   ├── scenes.ts      # Las 15 escenas: textos, plano de cámara, piezas y animaciones
│   ├── parts.ts       # Piezas: nombre, función, dato curioso, analogía y escena a la que llevan
│   ├── faults.ts      # Fallos que se ven en el monitor y fallos que se pueden simular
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
│       ├── rig.ts           # Posición y forma de cada pieza según el montaje elegido
│       ├── looks.ts         # Aspecto de cada modelo del catálogo (colores, logos, estilo)
│       ├── cases/           # Cajas con modelo propio y chasis genérico detallado
│       ├── Desk.tsx         # Monitor, teclado y ratón; lo que enseña la pantalla
│       ├── cpuDiagram.ts    # Esquema del chip y ciclo de instrucción, dibujados en canvas
│       ├── Flows.tsx        # Lo que viaja por cables y pistas: energía, señales y datos
│       ├── SceneLens.tsx    # Lupa de la RAM, el SSD, la gráfica, el calor y el transistor, pegada a la cámara
│       ├── memoryDiagram.ts # Lupa de la memoria: celdas, refresco, chips NAND y carrera con un disco duro
│       ├── gpuDiagram.ts    # Lupa de la gráfica: CPU contra GPU y camino de los datos
│       ├── frameSequence.ts # Guion de un fotograma, compartido por la torre, el monitor y la lupa
│       ├── frameScreen.ts   # El monitor construye el fotograma etapa a etapa
│       ├── thermal.ts       # Modelo térmico: carga, temperaturas, potencia y ventiladores
│       ├── Heat.tsx         # Mapa térmico sobre las piezas que más calientan
│       ├── heatDiagram.ts   # Lupa del calor: termómetros, ventiladores y potencia
│       ├── transistorDiagram.ts # Lupa del transistor: MOSFET, puertas lógicas y sumador de 1 bit
│       ├── bootSequence.ts  # Guion del encendido, compartido por la torre y el monitor
│       ├── programSequence.ts # Guion de abrir un programa y sus capas de software
│       ├── PartLabels.tsx   # Etiquetas y tarjeta flotante (HTML encima del lienzo)
│       ├── IntroAtmosphere.tsx # Haz de luz y polvo de la portada
│       └── Case, Motherboard, Cpu, Cooler, Ram, Ssd, Gpu, Psu, CaseFans, Cables (.tsx)
├── ui/                # Interfaz 2D sobre el lienzo: barra superior, escenas, panel, pantalla de carga y créditos…
├── audio/             # Sonidos sintetizados con Web Audio, al compás de cada escena
│   └── builder/       # Montador «Monta tu PC»: pasos, catálogo, ventiladores e informe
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
   - ~~2c. Montador: elegir piezas y modelos 3D que se ajustan a sus medidas~~
   - ~~2d. Piezas con su aspecto real, catálogo ampliado y PC aleatorio~~
3. ~~Energía y arranque (escenas 3, 4 y 5)~~
4. ~~Programas y CPU (escenas 6, 7 y 8)~~
5. ~~Memoria y almacenamiento (escenas 9 y 10)~~
6. ~~Gráfica (escena 11)~~
7. ~~Calor y transistor (escenas 12, 13 y 14)~~
8. ~~Pulido: rendimiento, móvil, accesibilidad, sonido, créditos y pantalla de carga~~

## Modelos 3D

Todas las piezas están modeladas con código, sin descargar nada. Si en algún momento se quieren cambiar por modelos glTF con licencia libre, en [`public/models/README.md`](public/models/README.md) está qué buscar, dónde y cómo dejarlos para que encajen.

## Nota sobre la exactitud

Los datos técnicos están contrastados. Cuando algo se simplifica para que se entienda, como el pipeline de la CPU o la física del transistor, el texto de la escena lo indica como esquema.

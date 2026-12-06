# PC Simulator · Cómo funciona un PC por dentro

Una web de scroll cinematográfico en 3D: bajas por un PC real, desde la torre entera hasta un transistor, y ves cómo viaja la información por dentro.

Se pueden comparar dos PCs:
- **PC A:** con gráfica integrada en la CPU (iGPU).
- **PC B:** con una gráfica dedicada, que tiene su propia VRAM.

La idea es que todo sea un único objeto 3D que nunca se corta: la cámara se acerca, las piezas se abren y cada escena nace de la anterior.

> **Estado:** fase 1 de 8 (esqueleto). Ya funcionan la línea de tiempo ligada al scroll, las 15 escenas definidas como datos, la cámara, el panel de texto y los controles. La torre es todavía un modelo provisional: los modelos detallados llegan en la fase 2.

## Qué hay ahora mismo

- **Escena 3D** con React Three Fiber:
  - estudio oscuro con reflejos generados en local, sombras de contacto y bloom;
  - una torre provisional con las medidas de una caja ATX media.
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

## Tecnologías

| Parte | Elección |
| --- | --- |
| Base | Vite + React + TypeScript |
| 3D | three.js, React Three Fiber y drei |
| Scroll | GSAP ScrollTrigger sobre el scroll nativo de la página |
| Estado | Zustand |
| Efectos | postprocessing (bloom y viñeta) |
| Interfaz | Tailwind CSS |
| Tipografía | Inter y JetBrains Mono (incluidas en el proyecto, sin CDN) |
| Linter | Oxlint con reglas de React y accesibilidad |

El scroll usa ScrollTrigger sobre el scroll real del documento, y no un scroll simulado dentro del lienzo. Así funcionan el teclado, la inercia táctil del móvil y los saltos con `scrollTo`.

## Ejecutar en local

Necesitas Node.js 20 o superior.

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

## Desplegar en Vercel

1. Importa el repositorio en [vercel.com/new](https://vercel.com/new).
2. Vercel detecta Vite solo. Build command: `npm run build`, carpeta de salida: `dist`.
3. Pulsa **Deploy**. Cada push a la rama principal publica una versión nueva.

## Estructura

```
src/
├── data/
│   ├── scenes.ts      # Las 15 escenas: textos, plano de cámara, piezas y animaciones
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
│   ├── PlaceholderTower.tsx # Torre provisional (se sustituye en la fase 2)
│   └── simClock.ts          # Reloj de la simulación (pausa y velocidad)
├── ui/                # Interfaz 2D sobre el lienzo: barra superior, escenas, panel…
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
2. PC y despiece (escenas 0, 1 y 2, cambio A/B animado)
3. Energía y arranque (escenas 3, 4 y 5)
4. Programas y CPU (escenas 6, 7 y 8)
5. Memoria y almacenamiento (escenas 9 y 10)
6. Gráfica (escena 11)
7. Calor y transistor (escenas 12, 13 y 14)
8. Pulido: rendimiento, móvil, accesibilidad, sonido, créditos y pantalla de carga

## Nota sobre la exactitud

Los datos técnicos están contrastados. Cuando algo se simplifica para que se entienda, como el pipeline de la CPU o la física del transistor, el texto de la escena lo indica como esquema.

import type { SceneDef } from '../types'

/**
 * Las 15 escenas del recorrido, en orden de scroll.
 * Coordenadas en centímetros: la torre está centrada en el origen, apoyada en el suelo (y = 0),
 * con el cristal lateral hacia +X y la parte trasera (puertos) hacia -Z.
 * La placa base está atornillada al lateral izquierdo (x ≈ -9,5) con los componentes mirando a +X.
 * Los planos de las escenas 3 a 14 se afinarán cuando cada escena tenga su animación.
 */
export const scenes: SceneDef[] = [
  {
    id: 'portada',
    shortTitle: 'Portada',
    title: 'Cómo funciona un PC por dentro',
    text: {
      simple: 'Vamos a entrar en un ordenador de verdad y a seguir el camino de la información, desde la torre hasta un solo transistor.',
      tecnico: 'Un recorrido continuo por el hardware y el software de un PC de sobremesa, de la fuente de alimentación al transistor MOSFET.',
    },
    more: 'Desplázate hacia abajo para avanzar. En cualquier momento puedes cambiar entre un PC con gráfica integrada (PC A) y otro con gráfica dedicada (PC B).',
    camera: { position: [74, 36, 84], target: [0, 23, 0], fov: 30, focus: 'torre' },
    components: ['torre'],
    animations: ['torre-gira', 'polvo', 'leds-reposo'],
  },
  {
    id: 'vista-general',
    shortTitle: 'Vista general',
    title: 'Las piezas de un PC',
    text: {
      simple: 'Un PC es un conjunto de piezas especializadas que se pasan datos sin parar. Pasa el ratón por encima de cada una para saber qué hace.',
      tecnico: 'La placa base interconecta CPU, memoria, almacenamiento y periféricos mediante buses: PCIe, el bus de memoria y el enlace con el chipset. La fuente alimenta todo el conjunto.',
    },
    more: 'Todas las piezas se comunican a través de la placa base. Cada conexión tiene su propio «idioma» y su propia velocidad.',
    pcDiff: {
      A: 'En el PC A no hay tarjeta gráfica: la imagen la genera la propia CPU.',
      B: 'En el PC B destaca una pieza más: la tarjeta gráfica, en la ranura PCIe x16.',
    },
    camera: { position: [76, 27, -6], target: [-3, 24, -9], fov: 38, focus: 'torre' },
    components: ['torre', 'placa', 'cpu', 'disipador', 'ram', 'ssd', 'fuente', 'gpu', 'ventiladores'],
    animations: ['cristal-transparente', 'ventiladores-lentos', 'etiquetas'],
  },
  {
    id: 'despiece',
    shortTitle: 'Despiece',
    title: 'Cada pieza, su papel',
    text: {
      simple: 'Piensa en una cocina: la CPU es el cocinero, la RAM la encimera, el SSD la despensa, la fuente el gas y la electricidad, y la GPU el especialista en emplatar.',
      tecnico: 'Procesamiento general (CPU), memoria de trabajo volátil (RAM), almacenamiento persistente (SSD), conversión de energía (fuente), disipación de calor y procesamiento gráfico en paralelo (GPU).',
    },
    more: 'Ninguna pieza funciona sola: el cocinero no puede trabajar sin encimera, y la encimera se llena con lo que hay en la despensa.',
    camera: { position: [138, 40, 14], target: [12, 25, -12], fov: 38, focus: 'torre' },
    components: ['placa', 'cpu', 'disipador', 'ram', 'ssd', 'fuente', 'gpu', 'ventiladores'],
    animations: ['despiece', 'resaltar-rol'],
  },
  {
    id: 'energia',
    shortTitle: 'Energía',
    title: 'De la pared a los componentes',
    text: {
      simple: 'La fuente convierte la corriente alterna del enchufe (amarilla, en zigzag) en corriente continua y la reparte por los cables: rojo para 12 V, naranja para 5 V y morado para 3,3 V. Cada pieza recibe la tensión que necesita.',
      tecnico: 'La fuente rectifica los 230 V de alterna y, con un convertidor conmutado, entrega 12 V, 5 V y 3,3 V de continua. CPU y GPU toman casi toda su energía de los 12 V, que los reguladores de la placa (VRM) bajan a alrededor de 1 V.',
    },
    more: 'Dentro de la fuente hay un transformador, condensadores y reguladores. En los cables de verdad, los amarillos llevan 12 V, los rojos 5 V y los naranjas 3,3 V; aquí los colores son los de toda la web. La CPU recibe 12 V por su cable de 8 pines y el VRM de la placa los baja a alrededor de 1 V.',
    pcDiff: {
      A: 'Fuente pequeña (unos 350 W): alimenta la placa, la CPU y el SSD.',
      B: 'Fuente mayor (unos 650 W) con un cable PCIe de 8 pines solo para la tarjeta gráfica.',
    },
    camera: { position: [98, 30, 22], target: [0, 22, -3], fov: 38, focus: 'torre' },
    components: ['fuente', 'placa', 'gpu'],
    animations: ['pulsos-energia', 'corte-fuente'],
  },
  {
    id: 'post',
    shortTitle: 'Encendido',
    title: 'Pulsar el botón: el POST',
    text: {
      simple: 'Al pulsar el botón (destello blanco), la placa pide energía a la fuente y despierta a la CPU. La CPU lee el firmware del chip de la BIOS (naranja) y comprueba una a una la RAM, el SSD y la gráfica: cada pieza que responde se enciende en verde.',
      tecnico: 'Cuando la fuente estabiliza las tensiones (señal Power Good), la CPU sale de reset y ejecuta el firmware UEFI guardado en un chip flash SPI. El POST inicializa la RAM, enumera los dispositivos PCIe y busca el gestor de arranque.',
    },
    more: 'POST significa Power-On Self-Test: autocomprobación al encender. Si falta algo importante, como la RAM, el PC lo avisa con pitidos o con LEDs de diagnóstico.',
    camera: { position: [146, 54, 40], target: [0, 22, 14], fov: 40, focus: 'torre' },
    components: ['placa', 'bios', 'cpu', 'ram', 'gpu'],
    animations: ['senal-boton', 'bios-despierta', 'checks-post'],
  },
  {
    id: 'arranque',
    shortTitle: 'Arranque',
    title: 'Arranca el sistema operativo',
    text: {
      simple: 'El sistema operativo no vive en la CPU: se copia del SSD a la RAM (los puntos azules), porque la RAM es muchísimo más rápida.',
      tecnico: 'El gestor de arranque carga el kernel y los drivers en la RAM a través del bus PCIe/NVMe. Después el kernel inicia los servicios del sistema y, por último, el escritorio.',
    },
    more: 'La RAM se va llenando por capas: primero el kernel, luego los drivers, después los servicios y al final el escritorio que ves en pantalla.',
    camera: { position: [128, 40, 52], target: [0, 25, 10], fov: 40, focus: 'torre' },
    components: ['ssd', 'ram', 'cpu', 'monitor'],
    animations: ['bloques-ssd-ram', 'capas-ram', 'monitor-arranque'],
  },
  {
    id: 'abrir-programa',
    shortTitle: 'Abrir un programa',
    title: 'Abrir un programa',
    text: {
      simple: 'Al hacer doble clic (destello blanco), la orden baja por capas de software hasta el hardware: la CPU pide el programa al SSD (amarillo). Los datos suben a la RAM (azul), la CPU ejecuta sus instrucciones (naranja) y la imagen viaja por el cable hasta el monitor. El botón de abajo lo repite desde el principio.',
      tecnico: 'La aplicación hace una llamada al sistema; el kernel localiza el ejecutable en el sistema de archivos, el driver NVMe lo lee del SSD y el kernel lo carga en memoria y crea un proceso.',
    },
    more: 'El software son capas de traducción: cada una convierte lo que quieres hacer en algo que la capa de debajo entiende.',
    pcDiff: {
      A: 'La ventana la dibuja la iGPU, dentro de la CPU, usando la RAM compartida.',
      B: 'La ventana la dibuja la GPU dedicada en su propia VRAM, tras recibir los datos por PCIe.',
    },
    camera: { position: [146, 54, 40], target: [0, 22, 14], fov: 40, focus: 'torre' },
    components: ['monitor', 'cpu', 'ram', 'ssd', 'gpu'],
    animations: ['capas-software', 'orden-baja', 'datos-suben'],
    actions: [{ id: 'abrir-programa', label: 'Abrir un programa' }],
  },
  {
    id: 'cpu',
    shortTitle: 'Dentro de la CPU',
    title: 'Dentro de la CPU',
    text: {
      simple: 'Bajo el disipador y la tapa metálica hay un chip de silicio con varios núcleos. Cada núcleo lleva uno o dos hilos: dos tareas que puede ir alternando a la vez. Los carriles de colores son esos hilos, y las cápsulas naranjas son instrucciones que llegan de la RAM y suben por la caché L3 hasta los núcleos.',
      tecnico: 'El die contiene los núcleos, la caché (L1 y L2 por núcleo, L3 compartida), el controlador de memoria y las líneas PCIe. Con Hyper-Threading (Intel) o SMT (AMD) cada núcleo ejecuta 2 hilos. Las Intel híbridas mezclan núcleos P (rápidos, 2 hilos) y E (pequeños, 1 hilo); las Ryzen reparten los núcleos en chiplets de 8 junto a un chip de E/S.',
    },
    more: 'La caché existe porque ir a la RAM es lento para la CPU: leer de la L1 cuesta unos pocos ciclos; ir a la RAM, cientos. El esquema cambia con la CPU elegida en el montador: prueba una con núcleos E, una Core Ultra (sin Hyper-Threading) o un Ryzen X3D con su caché apilada.',
    pcDiff: {
      A: 'En el PC A el die incluye la iGPU, que comparte la caché L3 y el controlador de memoria con los núcleos.',
      B: 'En el PC B la iGPU no se usa: la imagen la genera la tarjeta gráfica.',
    },
    camera: { position: [0.8, 36.9, -11.4], target: [-9.6, 34.9, -13.75], fov: 34, focus: 'cpu' },
    components: ['disipador', 'cpu'],
    animations: ['abrir-disipador', 'abrir-ihs', 'capsulas-instrucciones', 'caches'],
  },
  {
    id: 'nucleo',
    shortTitle: 'Un núcleo',
    title: 'Dentro de un núcleo',
    text: {
      simple: 'Cada instrucción pasa por una cadena de etapas, como en una fábrica: un paso por cada tic del reloj. Mientras una se ejecuta, la siguiente ya se está leyendo. Si el núcleo tiene dos hilos, cuando uno espera, el otro aprovecha el hueco.',
      tecnico: 'Pipeline (esquema simplificado): Fetch, Decode, Execute (ALU para enteros, FPU para coma flotante), Memory y Write-back. A 4 GHz, el reloj marca 4.000 millones de ciclos por segundo. Con SMT/Hyper-Threading, dos hilos comparten la misma cadena y rellenan las burbujas que deja el otro al esperar a la memoria.',
    },
    more: 'Esquema simplificado: los núcleos actuales tienen pipelines de más de 10 etapas, ejecutan varias instrucciones a la vez y pueden reordenarlas. Aquí se muestra el modelo clásico de 5 etapas.',
    camera: { position: [-0.4, 35.3, -13.1], target: [-9.6, 34.85, -13.7], fov: 34, focus: 'cpu' },
    components: ['nucleo'],
    animations: ['pipeline', 'metronomo'],
  },
  {
    id: 'ram',
    shortTitle: 'La RAM',
    title: 'La RAM',
    text: {
      simple: 'La RAM es la memoria de trabajo: muy rápida, pero se borra al apagar el PC.',
      tecnico: 'Cada bit de DRAM es un condensador con un transistor. El condensador pierde carga, así que cada fila se refresca, como máximo, cada 64 ms. Un módulo DDR5-5600 transfiere unos 45 GB/s.',
    },
    more: 'La RAM es unas diez veces más rápida que un buen SSD en transferencia, y su tiempo de acceso es cientos de veces menor.',
    pcDiff: {
      A: '2 × 8 GB, y una parte se reserva como memoria de vídeo para la gráfica integrada.',
      B: '2 × 16 GB, toda para el sistema: la gráfica tiene su propia VRAM.',
    },
    camera: { position: [17, 42, 10], target: [-8, 34, -3.6], fov: 36, focus: 'ram' },
    components: ['ram'],
    animations: ['zoom-modulo', 'celdas', 'refresco'],
  },
  {
    id: 'ssd',
    shortTitle: 'El SSD',
    title: 'El SSD',
    text: {
      simple: 'El SSD guarda los datos aunque no haya corriente, a cambio de ser más lento que la RAM.',
      tecnico: 'Un SSD NVMe usa memoria flash NAND apilada en cientos de capas. Por PCIe 4.0 x4 alcanza unos 7 GB/s en lectura secuencial; un disco duro mecánico ronda los 200 MB/s.',
    },
    more: 'El controlador del SSD reparte los datos entre varios chips NAND a la vez, como varias cajas registradoras abiertas en paralelo.',
    camera: { position: [18, 27.4, -3], target: [-9.6, 27, -15.4], fov: 28, focus: 'ssd' },
    components: ['ssd'],
    animations: ['controlador-reparte', 'celdas-flash', 'comparar-hdd'],
  },
  {
    id: 'grafica',
    shortTitle: 'La gráfica',
    title: 'La gráfica y un fotograma',
    text: {
      simple: 'La GPU hace muchas cosas sencillas a la vez; la CPU, pocas cosas complejas. Por eso la GPU es tan buena dibujando píxeles.',
      tecnico: 'Un fotograma se construye en etapas: geometría, vértices, rasterizado, texturas y píxeles. Una GPU dedicada tiene miles de núcleos de shader y VRAM GDDR con cientos de GB/s de ancho de banda.',
    },
    more: 'La imagen terminada sale por el cable HDMI o DisplayPort hacia el monitor, decenas de veces por segundo.',
    pcDiff: {
      A: 'La iGPU lee las texturas de la RAM compartida y compite con la CPU por el mismo bus de memoria.',
      B: 'Los datos viajan por PCIe x16 hasta la tarjeta, se guardan en la VRAM y la GPU los procesa allí.',
    },
    camera: { position: [156, 22, 76], target: [0, 18, 37], fov: 38, focus: 'torre' },
    components: ['cpu', 'ram', 'gpu', 'monitor'],
    animations: ['fotograma-etapas', 'ruta-grafica', 'salida-monitor'],
  },
  {
    id: 'calor',
    shortTitle: 'Calor',
    title: 'Calor y ventilación',
    text: {
      simple: 'Casi toda la energía que consume un PC acaba convertida en calor. Si no se evacua, los chips bajan su velocidad para protegerse.',
      tecnico: 'Al llegar a su temperatura límite (en torno a 100 °C en muchas CPU actuales), el chip reduce frecuencia y tensión: es el thermal throttling. El aire frío entra por el frontal y sale por detrás y por arriba.',
    },
    more: 'Prueba a subir la carga: verás cómo sube la temperatura y cómo los ventiladores aceleran para compensarlo.',
    pcDiff: {
      A: 'Consumo bajo: basta con el disipador de la CPU y un ventilador de caja.',
      B: 'La tarjeta gráfica puede consumir más de 200 W ella sola: hacen falta más ventiladores.',
    },
    camera: { position: [150, 36, 36], target: [0, 17, 12], fov: 38, focus: 'torre' },
    components: ['torre', 'cpu', 'gpu', 'fuente', 'ventiladores'],
    animations: ['mapa-termico', 'flujo-aire'],
    actions: [
      { id: 'carga-baja', label: 'Carga baja' },
      { id: 'carga-media', label: 'Carga media' },
      { id: 'carga-maxima', label: 'Carga máxima' },
    ],
  },
  {
    id: 'transistor',
    shortTitle: 'El transistor',
    title: 'El transistor',
    text: {
      simple: 'Todo se reduce a interruptores diminutos: si llega tensión a la puerta, pasa corriente (1); si no, no pasa (0).',
      tecnico: 'Un MOSFET tiene fuente, drenador y puerta. La tensión en la puerta crea un canal conductor entre fuente y drenador. Combinando transistores se forman puertas lógicas (NOT, AND, OR) y, con ellas, un sumador de 1 bit.',
    },
    more: 'Esquema simplificado: los transistores actuales son FinFET o de puerta envolvente (GAA), con el canal rodeado en 3D. Una CPU moderna tiene decenas de miles de millones.',
    camera: { position: [-8.6, 36.05, -12.45], target: [-9, 36, -12.5], fov: 25, focus: 'cpu' },
    components: ['transistor'],
    animations: ['canal-transistor', 'puertas-logicas', 'sumador'],
    actions: [{ id: 'aplicar-tension', label: 'Aplicar tensión' }],
  },
  {
    id: 'cierre',
    shortTitle: 'Cierre',
    title: 'Del enchufe al transistor',
    text: {
      simple: 'Miles de millones de interruptores trabajando juntos para que aparezca una ventana en tu pantalla.',
      tecnico: 'Energía, firmware, sistema operativo, caché, memoria, almacenamiento y gráfica: todo se reduce a 0 y 1 moviéndose entre piezas especializadas.',
    },
    more: 'Puedes volver a empezar o repetir el recorrido con el otro PC para comparar.',
    camera: { position: [165, 62, 46], target: [0, 23, 34], fov: 36, focus: 'torre' },
    components: ['torre'],
    animations: ['resumen'],
    actions: [
      { id: 'volver-a-empezar', label: 'Volver a empezar' },
      { id: 'cambiar-pc', label: 'Cambiar de PC' },
      { id: 'creditos', label: 'Créditos' },
    ],
  },
]

export const SCENE_COUNT = scenes.length

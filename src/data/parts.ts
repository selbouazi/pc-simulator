import type { PartId, PartInfo } from '../types'

export const parts: Record<PartId, PartInfo> = {
  mouse: {
    name: 'Ratón',
    summary:
      'Dispositivo de entrada. Cada clic o movimiento se convierte en un pequeño mensaje digital que viaja por el cable USB.',
    details: [
      'El ratón no "sabe" qué hay en pantalla: solo informa de botones pulsados y desplazamientos.',
      'Es el sistema operativo quien interpreta esos datos y decide qué significa un doble clic.',
    ],
    fact: 'Un ratón USB típico informa de su estado entre 125 y 1000 veces por segundo.',
  },
  ports: {
    name: 'Puertos traseros (panel de E/S)',
    summary:
      'Conectores de la placa base hacia el exterior: USB para periféricos y una salida de vídeo HDMI/DisplayPort.',
    details: [
      'Los puertos USB están gestionados por el chipset o directamente por la CPU.',
      'La salida de vídeo de la placa solo funciona si la CPU tiene gráfica integrada (iGPU).',
      'Con una GPU dedicada, el monitor se conecta a los puertos de la propia tarjeta gráfica.',
    ],
  },
  chipset: {
    name: 'Chipset',
    summary:
      'Chip de la placa base que hace de centralita para los periféricos más lentos: USB, SATA, red y audio.',
    details: [
      'Se comunica con la CPU por un enlace dedicado de alta velocidad.',
      'Agrupa muchas conexiones para no gastar las líneas PCIe directas de la CPU.',
    ],
    fact: 'Antes existían dos chips (puente norte y puente sur). Hoy casi todo el puente norte vive dentro de la CPU.',
  },
  cpu: {
    name: 'CPU (procesador)',
    summary:
      'El cerebro de propósito general: ejecuta las instrucciones de los programas y coordina al resto de piezas.',
    details: [
      'Contiene varios núcleos, varios niveles de memoria caché y el controlador de memoria que habla con la RAM.',
      'También tiene líneas PCIe propias para conectar el SSD NVMe y la tarjeta gráfica.',
      'Algunas CPU incluyen una gráfica integrada (iGPU) en el mismo chip.',
    ],
  },
  cores: {
    name: 'Núcleos',
    summary:
      'Unidades que ejecutan instrucciones de forma independiente. Con varios núcleos se pueden ejecutar varias tareas a la vez.',
    details: [
      'Cada núcleo lee una instrucción, la decodifica, la ejecuta y guarda el resultado, miles de millones de veces por segundo.',
      'El planificador del sistema operativo decide qué programa corre en cada núcleo en cada momento.',
    ],
  },
  cacheL1: {
    name: 'Caché L1',
    summary:
      'La memoria más rápida y más pequeña. Cada núcleo tiene la suya, pegada a sus unidades de ejecución.',
    details: [
      'Suele estar dividida en una parte para instrucciones y otra para datos.',
      'Responde en unos pocos ciclos de reloj, pero solo guarda decenas de kilobytes.',
    ],
  },
  cacheL2: {
    name: 'Caché L2',
    summary: 'Segundo nivel de caché: más grande que la L1 y algo más lenta. Normalmente hay una por núcleo.',
    details: [
      'Guarda lo que no cabe en la L1 pero se ha usado hace poco.',
      'Su tamaño suele medirse en cientos de kilobytes o pocos megabytes.',
    ],
  },
  cacheL3: {
    name: 'Caché L3',
    summary:
      'Último nivel de caché, compartido por todos los núcleos. Hace de intermediario entre los núcleos y la RAM.',
    details: [
      'Si un dato está en la L3, la CPU se ahorra el viaje a la RAM, que es mucho más lento.',
      'Al ser compartida, también sirve para que los núcleos se pasen datos entre ellos.',
    ],
    fact: 'Ir a la RAM puede costar más de 100 veces lo que cuesta leer de la L1.',
  },
  igpu: {
    name: 'iGPU (gráfica integrada)',
    summary:
      'Procesador gráfico que vive dentro del mismo chip que la CPU. No tiene memoria propia: usa parte de la RAM del sistema.',
    details: [
      'Es eficiente y barata: no necesita tarjeta, ni ranura, ni alimentación extra.',
      'Comparte con la CPU el controlador de memoria y el ancho de banda de la RAM, lo que limita su rendimiento.',
      'Saca la imagen por los puertos de vídeo de la placa base.',
    ],
  },
  ram: {
    name: 'RAM (memoria principal)',
    summary:
      'Memoria de trabajo donde se cargan los programas y sus datos mientras se usan. Es rápida pero volátil: se borra al apagar.',
    details: [
      'Es mucho más rápida que el SSD, pero mucho más lenta que la caché de la CPU.',
      'Con una iGPU, una parte de la RAM se reserva como memoria de vídeo compartida.',
    ],
  },
  ssd: {
    name: 'SSD NVMe (M.2)',
    summary:
      'Almacenamiento permanente donde viven los programas y archivos cuando el PC está apagado.',
    details: [
      'Se conecta por PCIe usando el protocolo NVMe, normalmente con líneas directas a la CPU.',
      'Es rápido para ser almacenamiento, pero sigue siendo mucho más lento que la RAM.',
      'Por eso los programas se copian a la RAM antes de ejecutarse.',
    ],
  },
  pcie: {
    name: 'Ranura PCIe x16',
    summary:
      'Ranura de expansión con 16 líneas PCIe conectadas a la CPU. Es el sitio natural para una tarjeta gráfica dedicada.',
    details: [
      'Cada "línea" es un par de conexiones de ida y vuelta; con 16 se consigue un ancho de banda muy alto.',
      'Si no hay gráfica dedicada, la ranura queda libre.',
    ],
  },
  gpu: {
    name: 'GPU dedicada',
    summary:
      'Tarjeta gráfica independiente con su propio procesador, su propia memoria (VRAM) y su propia alimentación.',
    details: [
      'Está diseñada para hacer miles de cálculos sencillos en paralelo, ideal para dibujar píxeles.',
      'Recibe órdenes y datos de la CPU por el bus PCIe.',
      'Saca la imagen por sus propios puertos, no por los de la placa base.',
    ],
  },
  vram: {
    name: 'VRAM (memoria de vídeo)',
    summary:
      'Memoria propia de la GPU dedicada. Guarda texturas, geometría y los fotogramas que se van a mostrar.',
    details: [
      'Está soldada junto al chip gráfico y tiene un ancho de banda muy superior al de la RAM del sistema.',
      'Al ser exclusiva, la GPU no compite con la CPU por ella.',
    ],
  },
  psu: {
    name: 'Fuente de alimentación',
    summary:
      'Convierte la corriente del enchufe en las tensiones continuas que necesitan las piezas del PC.',
    details: [
      'Alimenta la placa base (conector de 24 pines) y la CPU (conector de 8 pines).',
      'Una GPU dedicada potente necesita además cables de alimentación propios.',
    ],
  },
  monitor: {
    name: 'Monitor',
    summary: 'Recibe la imagen ya terminada por HDMI o DisplayPort y la muestra en pantalla.',
    details: [
      'El monitor no calcula nada de la imagen: solo muestra los píxeles que le llegan.',
      'Recibe un fotograma completo muchas veces por segundo (60, 144…).',
    ],
  },
}

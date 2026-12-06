import type { Animation, PcId, StepVariant } from '../../types'

/** El paso es idéntico en los dos PCs. */
const both = (variant: StepVariant): Record<PcId, StepVariant> => ({ A: variant, B: variant })

export const openProgram: Animation = {
  id: 'abrir-programa',
  title: 'Qué pasa cuando abres un programa',
  description:
    'Desde el doble clic hasta que la ventana aparece en pantalla: el viaje de los datos por dentro del PC, paso a paso.',
  steps: [
    {
      id: 'doble-clic',
      shortTitle: 'Doble clic',
      title: 'Haces doble clic en el icono',
      variants: both({
        text: 'El ratón envía el doble clic por el cable USB. El puerto lo entrega al chipset, que lo reenvía a la CPU por su enlace dedicado.',
        why: 'El ratón solo informa de "botón pulsado dos veces". La CPU, a través del sistema operativo, es quien entiende que has pedido abrir un programa.',
        route: [
          { bus: 'mouseUsb', label: 'clic' },
          { bus: 'usbChipset', label: 'clic' },
          { bus: 'chipsetCpu', label: 'clic' },
        ],
        highlight: ['mouse', 'ports', 'chipset', 'cpu'],
        screen: 'desktop',
      }),
    },
    {
      id: 'pedir-archivo',
      shortTitle: 'Pedir el archivo',
      title: 'El sistema operativo pide el programa al SSD',
      software: {
        title: 'Quién gestiona la petición',
        layers: [
          { label: 'Escritorio', detail: 'Recibe el doble clic y pide abrir el programa.' },
          { label: 'Sistema operativo', detail: 'Busca el archivo ejecutable en el sistema de archivos.' },
          { label: 'Kernel', detail: 'Traduce "este archivo" a "estos bloques del disco".' },
          { label: 'Driver NVMe', detail: 'Escribe la orden de lectura en la cola del SSD.' },
        ],
      },
      variants: both({
        text: 'La CPU, ejecutando el sistema operativo, envía una orden de lectura al SSD por el bus NVMe (líneas PCIe directas a la CPU).',
        why: 'Los programas viven en el SSD porque es permanente. Pero el hardware no decide nada por sí solo: es el software (sistema operativo, kernel y driver) quien sabe dónde está el archivo y cómo pedirlo.',
        route: [{ bus: 'nvme', label: 'petición' }],
        highlight: ['cpu', 'ssd'],
        screen: 'desktop',
      }),
    },
    {
      id: 'ssd-a-ram',
      shortTitle: 'SSD → RAM',
      title: 'Los datos se copian del SSD a la RAM',
      variants: both({
        text: 'El SSD lee los bloques del programa y los envía por el bus NVMe. El controlador de memoria de la CPU los escribe directamente en la RAM.',
        why: 'La RAM es decenas de veces más rápida que el SSD. La CPU no puede trabajar al ritmo del almacenamiento, así que primero se copia lo necesario a la memoria de trabajo.',
        route: [
          { bus: 'nvme', reverse: true, label: 'datos' },
          { bus: 'memory', label: 'datos' },
        ],
        highlight: ['ssd', 'cpu', 'ram'],
        screen: 'desktop',
      }),
    },
    {
      id: 'ejecutar',
      shortTitle: 'Ejecutar',
      title: 'La CPU lee las instrucciones y las ejecuta',
      software: {
        title: 'Quién organiza la ejecución',
        layers: [
          { label: 'Kernel', detail: 'Crea el proceso y le reserva memoria.' },
          { label: 'Planificador', detail: 'Elige en qué núcleo se ejecuta y durante cuánto tiempo.' },
          { label: 'Programa', detail: 'Sus instrucciones empiezan a ejecutarse en el núcleo.' },
        ],
      },
      variants: both({
        text: 'Las instrucciones suben de la RAM a la caché L3, luego a la L2 y a la L1, y por fin llegan al núcleo, que las ejecuta.',
        why: 'Cada nivel de caché es más pequeño pero más rápido que el anterior. Si la siguiente instrucción ya está en la L1, el núcleo no tiene que esperar a la RAM.',
        route: [
          { bus: 'memory', reverse: true, label: 'instrucciones' },
          { bus: 'l3l2', label: 'instrucciones' },
          { bus: 'l2l1', label: 'instrucciones' },
          { bus: 'l1core', label: 'instrucciones' },
        ],
        highlight: ['ram', 'cacheL3', 'cacheL2', 'cacheL1', 'cores'],
        screen: 'desktop',
      }),
    },
    {
      id: 'dibujar',
      shortTitle: 'Dibujar',
      title: 'Se dibuja la ventana del programa',
      variants: {
        A: {
          text: 'La CPU pasa las órdenes de dibujo a la iGPU, que está dentro del mismo chip. La iGPU dibuja la ventana usando como memoria de vídeo una parte de la RAM del sistema.',
          why: 'Sin tarjeta gráfica, la iGPU no tiene memoria propia: comparte la RAM y su ancho de banda con la CPU. Es eficiente y barato, pero tiene menos potencia.',
          route: [
            { bus: 'cpuIgpu', label: 'órdenes de dibujo' },
            { bus: 'igpuRam', label: 'fotograma' },
            { bus: 'igpuRam', reverse: true, label: 'fotograma' },
          ],
          highlight: ['cpu', 'igpu', 'ram'],
          diff: {
            text: 'En el PC A todo ocurre dentro de la CPU y la RAM: no se usa el bus PCIe y la memoria de vídeo es una parte de la RAM compartida.',
            parts: ['igpu', 'ram'],
            buses: ['cpuIgpu', 'igpuRam'],
          },
          screen: 'desktop',
        },
        B: {
          text: 'La CPU envía las órdenes de dibujo y los datos por el bus PCIe a la GPU dedicada. La GPU dibuja la ventana usando su propia VRAM.',
          why: 'La GPU dedicada tiene miles de núcleos sencillos y una memoria muy rápida solo para ella. Por eso rinde mucho más, a cambio de consumir más energía y ocupar una ranura.',
          route: [
            { bus: 'pcie', label: 'órdenes de dibujo' },
            { bus: 'gpuVram', label: 'fotograma' },
            { bus: 'gpuVram', reverse: true, label: 'fotograma' },
          ],
          highlight: ['cpu', 'pcie', 'gpu', 'vram'],
          diff: {
            text: 'En el PC B los datos salen de la CPU por el bus PCIe hacia otra pieza: la GPU dedicada, con su propia VRAM y su propia alimentación. La RAM del sistema queda libre.',
            parts: ['pcie', 'gpu', 'vram', 'psu'],
            buses: ['pcie', 'gpuVram'],
          },
          screen: 'desktop',
        },
      },
    },
    {
      id: 'al-monitor',
      shortTitle: 'Al monitor',
      title: 'La imagen sale al monitor',
      variants: {
        A: {
          text: 'La iGPU envía el fotograma terminado al puerto HDMI/DisplayPort de la placa base, y de ahí, por el cable, al monitor.',
          why: 'Con gráfica integrada, el monitor se conecta a la placa base. Esos puertos solo funcionan porque la CPU tiene iGPU.',
          route: [
            { bus: 'igpuOut', label: 'imagen' },
            { bus: 'cableA', label: 'imagen' },
          ],
          highlight: ['igpu', 'ports', 'monitor'],
          diff: {
            text: 'En el PC A la imagen sale por los puertos de la placa base.',
            parts: ['ports'],
            buses: ['igpuOut', 'cableA'],
          },
          screen: 'window',
        },
        B: {
          text: 'La GPU dedicada envía el fotograma terminado a sus propios puertos HDMI/DisplayPort, y de ahí, por el cable, al monitor.',
          why: 'Con gráfica dedicada, el monitor debe ir conectado a la tarjeta. Si lo conectas a la placa base, no verás la imagen que dibuja la GPU.',
          route: [
            { bus: 'gpuOut', label: 'imagen' },
            { bus: 'cableB', label: 'imagen' },
          ],
          highlight: ['gpu', 'monitor'],
          diff: {
            text: 'En el PC B la imagen sale por los puertos de la propia GPU dedicada, no por los de la placa.',
            parts: ['gpu'],
            buses: ['gpuOut', 'cableB'],
          },
          screen: 'window',
        },
      },
    },
  ],
}

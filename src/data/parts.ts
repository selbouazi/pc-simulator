import type { PcId } from '../types'

/** Piezas que se pueden señalar, pulsar y separar en el despiece. */
export type PartId = 'placa' | 'cpu' | 'disipador' | 'ram' | 'ssd' | 'fuente' | 'gpu' | 'ventiladores'

export interface PartInfo {
  name: string
  /** Qué hace, en una frase. */
  role: string
  fact: string
  /** Papel en la analogía de la cocina (escena 2). */
  analogy: string
  /** Escena a la que salta la cámara al pulsar la pieza. */
  scene: string
  /** Dato distinto en cada PC, si lo hay. */
  perPc?: Record<PcId, string>
}

export const parts: Record<PartId, PartInfo> = {
  placa: {
    name: 'Placa base',
    role: 'Conecta todas las piezas entre sí y reparte energía y datos por sus pistas de cobre.',
    fact: 'Una placa ATX mide 30,5 × 24,4 cm y suele tener entre 4 y 8 capas de pistas de cobre apiladas.',
    analogy: 'los pasillos y enchufes de la cocina',
    scene: 'post',
  },
  cpu: {
    name: 'CPU (procesador)',
    role: 'Ejecuta las instrucciones de los programas y coordina al resto de piezas.',
    fact: 'Un núcleo a 5 GHz completa 5.000 millones de ciclos de reloj cada segundo.',
    analogy: 'el cocinero',
    scene: 'cpu',
    perPc: {
      A: 'Lleva dentro la gráfica integrada (iGPU), que también dibuja la imagen.',
      B: 'Su gráfica integrada no se usa: de la imagen se encarga la tarjeta.',
    },
  },
  disipador: {
    name: 'Disipador de la CPU',
    role: 'Saca el calor del procesador con tubos de cobre y aletas de aluminio, ayudado por un ventilador.',
    fact: 'Los tubos de calor llevan dentro un líquido que se evapora en la base y se condensa en las aletas.',
    analogy: 'la campana extractora',
    scene: 'calor',
  },
  ram: {
    name: 'Memoria RAM',
    role: 'Guarda los programas y datos que se están usando ahora mismo. Se borra al apagar.',
    fact: 'Un módulo DDR5-5600 transfiere unos 45 GB por segundo.',
    analogy: 'la encimera',
    scene: 'ram',
    perPc: { A: '2 × 8 GB, con una parte reservada para la gráfica.', B: '2 × 16 GB, toda para el sistema.' },
  },
  ssd: {
    name: 'SSD NVMe M.2',
    role: 'Almacena el sistema operativo, los programas y tus archivos, aunque el PC esté apagado.',
    fact: 'Mide 22 × 80 mm (formato 2280) y se conecta directamente por PCIe.',
    analogy: 'la despensa',
    scene: 'ssd',
  },
  fuente: {
    name: 'Fuente de alimentación',
    role: 'Convierte la corriente alterna del enchufe en las tensiones continuas que usan las piezas.',
    fact: 'Una fuente con certificado 80 PLUS Gold aprovecha alrededor del 90 % de la energía a media carga.',
    analogy: 'el gas y la electricidad',
    scene: 'energia',
    perPc: { A: 'Unos 350 W.', B: 'Unos 650 W, con un cable PCIe de 8 pines para la gráfica.' },
  },
  gpu: {
    name: 'Tarjeta gráfica (GPU dedicada)',
    role: 'Dibuja la imagen con miles de núcleos sencillos trabajando en paralelo y su propia memoria VRAM.',
    fact: 'Puede tomar hasta 75 W de la ranura PCIe y hasta 150 W más por cada conector de 8 pines.',
    analogy: 'el especialista en emplatar',
    scene: 'grafica',
  },
  ventiladores: {
    name: 'Ventiladores de la caja',
    role: 'Meten aire frío por el frontal y sacan el caliente por detrás.',
    fact: 'Un ventilador de 120 mm suele girar entre 500 y 2.000 revoluciones por minuto.',
    analogy: 'las ventanas abiertas',
    scene: 'calor',
    perPc: { A: 'Un ventilador trasero.', B: 'Tres: dos delanteros y uno trasero.' },
  },
}

/** Orden en que se presentan las piezas en la vista general y en el despiece. */
export const partOrder: PartId[] = ['placa', 'cpu', 'disipador', 'ram', 'ssd', 'gpu', 'fuente', 'ventiladores']

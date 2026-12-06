# Modelos 3D

Ahora mismo la web **no usa ningún archivo de esta carpeta**: todas las piezas están modeladas con código en `src/three/pc/`. Así la web pesa poco, carga rápido y no depende de licencias de terceros.

Si más adelante se quiere más realismo en alguna pieza, se puede sustituir por un modelo glTF. Esta es la lista de qué buscar.

## Qué licencias valen

- **CC0** (dominio público): se puede usar sin pedir permiso ni citar a nadie.
- **CC-BY**: se puede usar, pero hay que citar al autor (nombre, enlace al modelo y licencia) en los créditos de la web.
- No valen: CC-BY-NC (no comercial), CC-BY-ND (sin modificaciones) ni modelos «editoriales» o de pago sin licencia de uso en web.

Antes de añadir un modelo, comprueba la licencia en su propia página y apúntala en la tabla de créditos de abajo.

## Dónde buscar

| Sitio | Qué tiene | Cómo filtrar |
| --- | --- | --- |
| [Poly Haven](https://polyhaven.com/models) | Modelos, texturas y HDRI, todo CC0 | Todo vale tal cual |
| [Sketchfab](https://sketchfab.com/search?features=downloadable&type=models) | Muchísimos componentes de PC | Marca «Downloadable» y filtra por licencia CC0 o CC Attribution |
| [ambientCG](https://ambientcg.com/) | Texturas PBR CC0 (metal cepillado, aluminio, PCB) | Todo CC0 |
| [Kenney](https://kenney.nl/assets) | Modelos sencillos CC0 | Estilo low-poly, solo para piezas secundarias |

## Qué buscar para cada pieza

| Archivo | Pieza | Búsqueda sugerida | Notas |
| --- | --- | --- | --- |
| `case.glb` | Caja ATX media con cristal | `atx mid tower case glass` | El cristal debe ser una malla aparte para poder hacerlo transparente y retirarlo |
| `motherboard.glb` | Placa base ATX | `atx motherboard` | Mejor si la CPU, la RAM y el SSD no vienen pegados |
| `cpu.glb` | Procesador LGA | `lga1700 cpu` o `intel cpu` | Basta con el difusor de calor y el sustrato |
| `cooler.glb` | Disipador de torre | `cpu tower cooler` | Con el ventilador separado para poder girarlo |
| `ram.glb` | Módulo DDR5 | `ddr5 ram stick` | Un solo módulo; la web lo duplica |
| `ssd.glb` | SSD M.2 2280 | `m.2 nvme ssd` | |
| `gpu.glb` | Tarjeta gráfica de doble ranura | `graphics card` o `gpu` | Ventiladores separados; evitar logotipos de marcas reales |
| `psu.glb` | Fuente ATX | `atx power supply` | |
| `fan120.glb` | Ventilador de 120 mm | `120mm case fan` | Rotor separado del marco |

## Cómo dejarlos para que encajen

- Formato **`.glb`** (glTF binario), comprimido con Draco o Meshopt si pesa más de 2 MB.
- **Unidades en centímetros**, o anotar la escala para corregirla al cargar.
- Origen (pivote) en el centro de la pieza y con la misma orientación que el modelo actual de `src/three/pc/` (cada archivo indica sus ejes).
- Materiales PBR (metalness/roughness) y texturas como máximo de 2048 px.
- Sin logotipos ni nombres de marcas reales visibles.

## Créditos

| Archivo | Autor | Enlace | Licencia |
| --- | --- | --- | --- |
| — | — | — | — |

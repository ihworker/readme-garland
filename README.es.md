<!-- readme-garland:top (added for the holiday, goes away by itself; write outside these marks) -->
<p align="center"><a href="https://github.com/ihworker/readme-garland"><picture><source media="(max-width: 640px) and (prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset=".github/readme-garland/christmas-top-es-narrow-dark-calm.svg"><source media="(max-width: 640px) and (prefers-reduced-motion: reduce)" srcset=".github/readme-garland/christmas-top-es-narrow-light-calm.svg"><source media="(max-width: 640px) and (prefers-color-scheme: dark)" srcset=".github/readme-garland/christmas-top-es-narrow-dark.svg"><source media="(max-width: 640px)" srcset=".github/readme-garland/christmas-top-es-narrow-light.svg"><source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset=".github/readme-garland/christmas-top-es-dark-calm.svg"><source media="(prefers-reduced-motion: reduce)" srcset=".github/readme-garland/christmas-top-es-light-calm.svg"><source media="(prefers-color-scheme: dark)" srcset=".github/readme-garland/christmas-top-es-dark.svg"><img src=".github/readme-garland/christmas-top-es-light.svg" width="100%" alt="Feliz Navidad"></picture></a></p>
<!-- readme-garland:/top -->

# README garland

Adorna tu README en las fiestas y después lo deja todo como estaba, byte por byte.

[English](README.md) [Deutsch](README.de.md) Español [Français](README.fr.md) [Português](README.pt-BR.md) [Türkçe](README.tr.md) [Русский](README.ru.md) [العربية](README.ar.md) [简体中文](README.zh-CN.md) [繁體中文](README.zh-TW.md) [日本語](README.ja.md) [한국어](README.ko.md)

Funciona con cualquier README, también con uno que solo tenga texto. Una franja va encima y otra debajo. No cambia ni una palabra tuya. Añades un solo archivo, una sola vez.

## Elige un estilo

Hay tres. Elige uno y escribe su nombre en el archivo de la sección siguiente. Las páginas claras y oscuras, los móviles y quienes prefieren no ver movimiento reciben cada uno su versión.

Estas imágenes están quietas. Haz clic en una para verla moverse. En tu página todo se mueve medio minuto como mucho y luego descansa, para que nada vaya lento.

### Evergreen

<a href="docs/previews/evergreen-christmas-top-light.svg?raw=true"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/previews/evergreen-christmas-top-dark-calm.svg"><img src="docs/previews/evergreen-christmas-top-light-calm.svg" width="100%" alt="Merry Christmas"></picture></a>
<a href="docs/previews/evergreen-christmas-bottom-light.svg?raw=true"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/previews/evergreen-christmas-bottom-dark-calm.svg"><img src="docs/previews/evergreen-christmas-bottom-light-calm.svg" width="100%" alt=""></picture></a>

```yaml
look: evergreen
```

Es el que tendrás si no eliges nada.

### Paper

<a href="docs/previews/paper-christmas-top-light.svg?raw=true"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/previews/paper-christmas-top-dark-calm.svg"><img src="docs/previews/paper-christmas-top-light-calm.svg" width="100%" alt="Merry Christmas"></picture></a>
<a href="docs/previews/paper-christmas-bottom-light.svg?raw=true"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/previews/paper-christmas-bottom-dark-calm.svg"><img src="docs/previews/paper-christmas-bottom-light-calm.svg" width="100%" alt=""></picture></a>

```yaml
look: paper
```

Con el tema claro es un día de invierno; con el oscuro, el mismo pueblo de noche.

### Knit

<a href="docs/previews/knit-christmas-top-light.svg?raw=true"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/previews/knit-christmas-top-dark-calm.svg"><img src="docs/previews/knit-christmas-top-light-calm.svg" width="100%" alt="Merry Christmas"></picture></a>
<a href="docs/previews/knit-christmas-bottom-light.svg?raw=true"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/previews/knit-christmas-bottom-dark-calm.svg"><img src="docs/previews/knit-christmas-bottom-light-calm.svg" width="100%" alt=""></picture></a>

```yaml
look: knit
```

Cada letra y cada reno están contados punto por punto.

El 27 de diciembre cada estilo pasa por sí solo a su versión de Año Nuevo:

<a href="docs/previews/evergreen-new-year-top-light.svg?raw=true"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/previews/evergreen-new-year-top-dark-calm.svg"><img src="docs/previews/evergreen-new-year-top-light-calm.svg" width="32%" alt="Happy New Year"></picture></a> <a href="docs/previews/paper-new-year-top-light.svg?raw=true"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/previews/paper-new-year-top-dark-calm.svg"><img src="docs/previews/paper-new-year-top-light-calm.svg" width="32%" alt="Happy New Year"></picture></a> <a href="docs/previews/knit-new-year-top-light.svg?raw=true"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/previews/knit-new-year-top-dark-calm.svg"><img src="docs/previews/knit-new-year-top-light-calm.svg" width="32%" alt="Happy New Year"></picture></a>

## Añádelo a tu repositorio

Crea el archivo `.github/workflows/garland.yml` con este contenido:

```yaml
name: README garland

on:
  schedule:
    - cron: "23 4 * * *"
  workflow_dispatch:
    inputs:
      date:
        description: "Pretend it is this day, for example 2026-12-25"

permissions:
  contents: write

jobs:
  garland:
    runs-on: ubuntu-latest
    steps:
      - uses: ihworker/readme-garland@v1
        with:
          look: evergreen
          date: ${{ inputs.date }}
```

Eso es todo. Mira el calendario una vez al día y solo hace un commit cuando una fiesta empieza o termina.

Para verlo ahora mismo, abre **Actions**, elige **README garland**, pulsa **Run workflow** y escribe una fecha como `2026-12-25`. Ejecútalo otra vez sin fecha y volverá al día de hoy.

## O adorna tu propia cabecera

Si tu README empieza con una imagen grande, la guirnalda puede ir alrededor de esa imagen. Escribe `mode: header`.

<a href="docs/previews/evergreen-header-light.svg"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/previews/evergreen-header-dark-calm.svg"><img src="docs/previews/evergreen-header-light-calm.svg" width="100%" alt=""></picture></a>

Tu imagen se ve entera: solo le cae nieve por encima. Después de la fiesta, la original vuelve a su sitio. Un README sin imagen se queda como está, y la ejecución lo avisa. Las copias adornadas llevan tu imagen dentro y quedan en el historial del repositorio: cuenta con unas cinco veces su tamaño por cada fiesta. Las imágenes de más de 1 MB no se tocan.

## Fiestas

Navidad y Año Nuevo vienen activadas. Las demás las decides tú.

| Fiesta | Cuándo se ve | Cómo activarla |
| --- | --- | --- |
| Navidad | del 15 al 26 de diciembre, o del 4 al 8 de enero donde la Navidad es el 7 de enero | ya activada |
| Año Nuevo | del 27 de diciembre al 6 de enero, con el número del año | ya activada |
| Año Nuevo Lunar | desde cinco días antes hasta cinco después, cada año en otra fecha | `lunar-new-year` |
| San Valentín | del 10 al 14 de febrero, en Brasil del 8 al 12 de junio | `valentines` |
| Pascua | la semana anterior y el lunes de Pascua, cada año en otra fecha | `easter` |
| Halloween | del 22 de octubre al 1 de noviembre | `halloween` |

```yaml
holidays: christmas, new-year, halloween
```

O `holidays: all`. Estas cuatro tienen un estilo cada una:

<a href="docs/previews/lanterns-lunar-new-year-top-light.svg?raw=true"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/previews/lanterns-lunar-new-year-top-dark-calm.svg"><img src="docs/previews/lanterns-lunar-new-year-top-light-calm.svg" width="100%" alt="Año Nuevo Lunar"></picture></a>
<a href="docs/previews/thread-valentines-top-light.svg?raw=true"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/previews/thread-valentines-top-dark-calm.svg"><img src="docs/previews/thread-valentines-top-light-calm.svg" width="100%" alt="San Valentín"></picture></a>
<a href="docs/previews/eggs-easter-top-light.svg?raw=true"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/previews/eggs-easter-top-dark-calm.svg"><img src="docs/previews/eggs-easter-top-light-calm.svg" width="100%" alt="Pascua"></picture></a>
<a href="docs/previews/linocut-halloween-top-light.svg?raw=true"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/previews/linocut-halloween-top-dark-calm.svg"><img src="docs/previews/linocut-halloween-top-light-calm.svg" width="100%" alt="Halloween"></picture></a>

## Idiomas

Cada traducción recibe su propia felicitación. El idioma sale del nombre del archivo: `README.ar.md`, `README.ja.md` y `README.ru.md` en un mismo repositorio se ven así:

<a href="docs/previews/language-ar-light.svg?raw=true"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/previews/language-ar-dark-calm.svg"><img src="docs/previews/language-ar-light-calm.svg" width="32%" alt="العربية"></picture></a> <a href="docs/previews/language-ja-light.svg?raw=true"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/previews/language-ja-dark-calm.svg"><img src="docs/previews/language-ja-light-calm.svg" width="32%" alt="日本語"></picture></a> <a href="docs/previews/language-ru-light.svg?raw=true"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/previews/language-ru-dark-calm.svg"><img src="docs/previews/language-ru-light-calm.svg" width="32%" alt="Русский"></picture></a>

Inglés, alemán, español, francés, portugués, turco, ruso, árabe, chino simplificado y tradicional, japonés y coreano. Un README en ruso celebra la Navidad el 7 de enero; con `calendar: western` lo cambias.

## Lo que promete

Después de la fiesta tu archivo es exactamente el que habría sido sin nosotros. Lo que escribas mientras tanto se queda.

Si un archivo no se puede adornar con seguridad, no se toca, y la ejecución te dice por qué. Antes de cada commit se le pregunta al propio GitHub si el resto de la página sigue viéndose igual.

Se probó con [141 README de 52 proyectos conocidos](docs/checked-readmes.md). 138 se adornaron y volvieron byte por byte. Tres se dejaron en paz: dos son enlaces a otro archivo y uno no es Markdown.

Las imágenes están en `.github/readme-garland` mientras dura la fiesta y se van con ella. No tiene dependencias y no carga nada de otros servidores. Si también publicas el README en otro sitio, por ejemplo en npm, quita antes los adornos: las imágenes no viajan con él.

## Una sola línea, para repositorios tranquilos o protegidos

En los repositorios públicos GitHub pausa los workflows programados tras 60 días sin actividad. Entre enero y diciembre nuestro calendario calla 343 días, así que un repositorio dormido todo el año necesita que pulses una vez **Enable workflow** antes de las fiestas. Si en el tuyo hay algún push de vez en cuando, no tienes que hacer nada.

Si prefieres no pensar en ello, o tu rama principal no acepta commits de Actions, pega una línea al principio del README y otra al final. No hace falta ningún workflow. Las imágenes cambian solas y fuera de las fiestas están vacías.

```html
<picture><source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="https://ihworker.github.io/readme-garland/evergreen/en/top-dark-calm.svg"><source media="(prefers-reduced-motion: reduce)" srcset="https://ihworker.github.io/readme-garland/evergreen/en/top-calm.svg"><source media="(max-width: 640px) and (prefers-color-scheme: dark)" srcset="https://ihworker.github.io/readme-garland/evergreen/en/top-narrow-dark.svg"><source media="(max-width: 640px)" srcset="https://ihworker.github.io/readme-garland/evergreen/en/top-narrow.svg"><source media="(prefers-color-scheme: dark)" srcset="https://ihworker.github.io/readme-garland/evergreen/en/top-dark.svg"><img src="https://ihworker.github.io/readme-garland/evergreen/en/top.svg" width="100%" alt=""></picture>
```

```html
<picture><source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="https://ihworker.github.io/readme-garland/evergreen/en/bottom-dark-calm.svg"><source media="(prefers-reduced-motion: reduce)" srcset="https://ihworker.github.io/readme-garland/evergreen/en/bottom-calm.svg"><source media="(max-width: 640px) and (prefers-color-scheme: dark)" srcset="https://ihworker.github.io/readme-garland/evergreen/en/bottom-narrow-dark.svg"><source media="(max-width: 640px)" srcset="https://ihworker.github.io/readme-garland/evergreen/en/bottom-narrow.svg"><source media="(prefers-color-scheme: dark)" srcset="https://ihworker.github.io/readme-garland/evergreen/en/bottom-dark.svg"><img src="https://ihworker.github.io/readme-garland/evergreen/en/bottom.svg" width="100%" alt=""></picture>
```

Cambia `evergreen` por `paper` o `knit`, y `en` por tu idioma. Para todas las fiestas, pon `all/` delante: `readme-garland/all/paper/es`.

## Todos los ajustes

| | Por defecto | Qué hace |
| --- | --- | --- |
| `look` | `evergreen` | `evergreen`, `paper` o `knit` |
| `holidays` | `christmas, new-year` | nombres de la tabla de arriba, o `all` |
| `mode` | `strips` | `strips` alrededor del README, o `header` alrededor de tu imagen |
| `timezone` | `UTC` | por ejemplo `Europe/Madrid`; decide qué día es. La hora de inicio la marca la línea `cron`, en UTC |
| `language` | `auto` | el idioma de un README cuyo nombre no lo indica, por ejemplo `es`; `auto` significa inglés |
| `calendar` | `auto` | `auto` sigue al idioma; `western` u `orthodox` vale para todos los archivos |
| `motion` | `auto` | `off` deja quietas todas las imágenes para todo el mundo |
| `link` | `true` | `false` si un clic en la franja no debe llevar a esta página |
| `files` |  | solo estos archivos; si no, el README principal y sus traducciones |
| `date` |  | hacer como si fuera este día |
| `take-down` | `false` | `true` quita todos los adornos ahora, por ejemplo antes de borrar el workflow |

## Tu propio estilo o idioma

Un estilo es una carpeta de dibujos, un idioma es un archivo pequeño. No hay que cambiar código: [cómo añadir uno](CONTRIBUTING.md) (en inglés).

## Licencia

MIT. Todos los dibujos se hicieron para este proyecto. Las felicitaciones están dibujadas con [fuentes de licencia abierta](art/fonts.json).

<!-- readme-garland:bottom pad=1 eol=1 (added for the holiday, goes away by itself; write outside these marks) -->
<p align="center"><a href="https://github.com/ihworker/readme-garland"><picture><source media="(max-width: 640px) and (prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset=".github/readme-garland/christmas-bottom-narrow-dark-calm.svg"><source media="(max-width: 640px) and (prefers-reduced-motion: reduce)" srcset=".github/readme-garland/christmas-bottom-narrow-light-calm.svg"><source media="(max-width: 640px) and (prefers-color-scheme: dark)" srcset=".github/readme-garland/christmas-bottom-narrow-dark.svg"><source media="(max-width: 640px)" srcset=".github/readme-garland/christmas-bottom-narrow-light.svg"><source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset=".github/readme-garland/christmas-bottom-dark-calm.svg"><source media="(prefers-reduced-motion: reduce)" srcset=".github/readme-garland/christmas-bottom-light-calm.svg"><source media="(prefers-color-scheme: dark)" srcset=".github/readme-garland/christmas-bottom-dark.svg"><img src=".github/readme-garland/christmas-bottom-light.svg" width="100%" alt="README garland"></picture></a></p>
<!-- readme-garland:/bottom -->

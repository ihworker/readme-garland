# Contributing

New looks and new languages need no code. Everything is found by its folder or file name.

## A new language

Copy `locales/de.json`, name it after the language (`it.json`, `pt-PT.json`) and translate the greetings:

```json
{
  "name": "Italiano",
  "aliases": ["it-it"],
  "greetings": {
    "christmas": "Buon Natale",
    "new-year": "Buon anno",
    "lunar-new-year": "Buon Capodanno lunare",
    "valentines": "Buon San Valentino",
    "easter": "Buona Pasqua",
    "halloween": "Buon Halloween"
  }
}
```

- `aliases` are other ways people write the language in file names, in lower case and with a hyphen.
- `"calendar": "orthodox"` if Christmas is on January 7.
- `"holidays"` moves a holiday for one country, see `pt-BR.json`.
- A zero-width space (`\u200b`) marks a good place for a line break in languages without spaces.

Then run `npm install && npm run build`. The words are turned into outlines, so every reader sees the same letters. If a look has no font with all the letters you need, the build says which one. Add an open-licensed font to `art/fonts.json` and to the look's `theme.json`.

## A new look

A look is a folder in `themes/`:

```text
themes/my-look/
  theme.json
  christmas/
    top-light.svg      top-dark.svg      top-narrow-light.svg      top-narrow-dark.svg
    bottom-light.svg   bottom-dark.svg   bottom-narrow-light.svg   bottom-narrow-dark.svg
    header-light.svg   header-dark.svg   header-narrow-light.svg   header-narrow-dark.svg
```

Any drawing program will do. The scripts in `art/` are only how the built-in looks were made.

| Picture | Width of the drawing | Where it goes |
| --- | --- | --- |
| `top`, `bottom` | 880 | above and below the README |
| `top-narrow`, `bottom-narrow` | 360 | the same on phones |
| `header`, `header-narrow` | 880 and 440 | around the owner's own picture |

Placeholders are filled in when a README is dressed:

- `{{greeting}}` in the top strips: the outline of the greeting, for the `d` of a `<path>`.
- `{{digit1}}` to `{{digit4}}`: the digits of the year, if `theme.json` asks for them.
- In headers, `{{picture}}` is the owner's picture, `{{height}}` its height in the units of the drawing, `{{foot}}` the line where it ends and `{{total}}` the height of the whole drawing.

`theme.json` names the holidays the look covers, the room a header needs above and below the picture, and where the greeting sits. Copy one from an existing look and change the numbers.

A few rules keep the promise to the people who use it:

- A browser repaints the whole picture for every change in it, so motion has to be slow and has to end. Use `steps()` or `step-end`, keep every duration and delay on one clock of at most ten ticks a second, and let it stop in the resting position after about twenty seconds. The tests check this.
- Put all motion into `<style id="motion">`. The still version is the same file without that element, so it has to look finished on its own.
- Nothing solid may cover the owner's picture. Falling snow or petals are fine.
- Leave the background transparent, or make it work on both white and near-black pages.
- No fonts, no scripts, no links to other files. GitHub does not load them.
- Keep a strip below about 15 KB after gzip.
- Draw it yourself, or have the right to share it under the MIT license.
- Do not draw the year into the picture, use the digit placeholders.

Run `npm run previews` to see it in `docs/previews`, or dress a folder on your disk:

```bash
node src/cli.mjs path/to/some/repository --date 2026-12-25 --look my-look
```

## A new holiday

One file in `holidays/`: a fixed `date`, a list of `dates`, or `easter` with an `offset`, and how many days `before` and `after` it is shown. Then a greeting in every language and at least one look with `"my-holiday": "home"`.

## Changing the code

`npm test` runs in a few seconds and needs nothing installed. The rule behind all of it: whatever goes into a README has to come out again byte for byte. `npm run check-readmes` tries that on real projects without sending anything to them.

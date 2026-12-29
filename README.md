# Portfolio

Static site, no build step: open `index.html` (dark ending) or `light.html` (light ending), or serve the folder with any web server.

- `index.html`: page content.
- `light.html`: a variation of the page whose scroll scene stays on white and ends on the light frame. It shares `styles.css` and `idea.js`.
- `styles.css`: layout and styles, matched to the 1440px Figma frame.
- `idea.js`: the "possibilities → turned into products" scroll scene. Timing, depth and speed are in `CONFIG` at the top. The scroll length is `.idea.is-live { height }` in `styles.css`.
- `story.js`: the "4+ years" and clients section: letter reveal, "scalable" resize, ribbon and pan. Timing is in `CONFIG` at the top.
- `assets/product-*`: the circles, core and glow of the end frames (`product-light-*` for the light one). The two big circles are 2x renders because Figma's progressive blur has no SVG equivalent.
- `assets/idea-texture.webp`: 4x render of the bulb illustration, cut into the flying frames. Re-export it if the illustration changes.

Fonts: Goga Test and Figma Hand are used if installed; DM Sans and Caveat (both OFL) are the bundled fallbacks.

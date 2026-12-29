# Portfolio

Static site, no build step: open `index.html`, or serve the folder with any web server.

- `index.html`: page content. To add the product image, replace the `.idea__placeholder` div with an `<img>`.
- `styles.css`: layout and styles, matched to the 1440px Figma frame.
- `idea.js`: the "possibilities → turned into product" scroll scene. Timing, depth and speed are in `CONFIG` at the top. The scroll length is `.idea.is-live { height }` in `styles.css`.
- `assets/idea-texture.webp`: 4x render of the bulb illustration, cut into the flying frames. Re-export it if the illustration changes.

Fonts: Goga Test and Figma Hand are used if installed; DM Sans and Caveat (both OFL) are the bundled fallbacks.

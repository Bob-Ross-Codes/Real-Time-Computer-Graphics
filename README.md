# Computer Graphics — Visual Notebook

A responsive, buildless course portfolio inspired by the supplied presentation and contents references. Eight exercise sections cover Exercises 2–9 from the supplied 2026 catalogue, retaining their original numbering. Exercise 1 is omitted from the portfolio. Exercise 2 presents the supplied scan and Gaussian splat, and Exercise 3 presents the lighting setup and Blender/Unity HDRP render comparison; other sample visuals are labeled as mockups.

## Preview

Install the LTS version of [Node.js](https://nodejs.org/en/download) if it is not already installed. No npm packages or build step are needed.

On Windows, double-click `START-WEBSITE.cmd` in this folder. Alternatively, on Windows, macOS or Linux, open a terminal in this folder and run:

```sh
node server.mjs
```

Open http://127.0.0.1:4173 in a current browser. Keep the terminal open while viewing; press Ctrl+C to stop the server. If port 4173 is already in use, close the previous preview server first.

Do not open `index.html` directly: the interactive models need an HTTP server because browsers restrict module and model loading from local file URLs.

## Sending the assignment to another computer

Zip and send the entire `Website` folder, preserving the `assets` and `vendor` subfolders. The recipient must extract the ZIP first and follow the preview steps above. `START-WEBSITE.cmd` is the Windows launcher; `node server.mjs` works across platforms.

- A current browser with WebGL2 and hardware acceleration is needed for the interactive 3D views. Every interactive visual has a still-image fallback: hero lamp, reconstructed scan, Gaussian splat, HDR panorama, mesh quality heatmap, and voxelisation.
- Unity and Blender are not required to view the website. Include their projects separately only if submitting those source files as well.
- The website's images, models, fonts and rendering libraries are bundled locally. Internet access is needed for the embedded YouTube video and external reference links. Install Node.js before viewing offline.
- Include this README with the submission. The GitHub Pages link is also useful as a browser-only alternative that requires no local setup.

## GitHub Pages

All fallback images are included in `assets/images/` and are visible before JavaScript runs. Successful rendering hides them; loading failures leave them visible. The scan and splat offer retry buttons, while the analysis panels advise reloading. The saved analysis views show triangle area and the reconstructed 40³ voxel grid; disabled controls and labels reflect those saved states. The scan, splat and analysis requests have 45-second loading limits. Screenshot assets are `hero-lamp.png`, `scan-model-preview.jpg`, `gaussian-splat-preview.jpg`, `hdri-panorama-preview.jpg`, `mesh-quality-preview.jpg`, and `voxel-preview.jpg`.

Copy the contents of `Website` into the root of your GitHub repository. In repository Settings → Pages, choose **Deploy from a branch**, select your branch and **/(root)**, then save. All asset links are relative, so repository subpaths work. Keep `.nojekyll` alongside `index.html`. Alternatively, place these files in a `docs` folder and choose **/docs** as the Pages source.

The published site is https://bob-ross-codes.github.io/Real-Time-Computer-Graphics/. This local folder is not connected to its Git repository, so local changes must be uploaded to the Pages source before they appear online.

For the Gaussian splat fix, upload the revised `index.html`, `scan-preview.js`, `scan-preview.css`, and `splat-preview.js`, plus **both** `assets/models/gaussian-splat.spz` and `assets/images/gaussian-splat-preview.jpg`. The published `assets/models/Gaussiansplat.ply` URL returned 404 during diagnosis. The viewer now loads the 5.6 MB SPZ instead, which fits GitHub's 25 MiB browser-upload limit. Keep the exact lowercase filename. The 71 MB PLY is retained locally as the source but is no longer needed by the website.

## Exercise 5: pixelization shader

Exercise 5 presents the actual Unity HDRP renders at 8 × 8 and 16 × 16 pixels, followed by the complete Shader Graph screenshot. A short process note explains the Floor node. All three images link to their full-size files in `assets/images/`, and the comparison stacks vertically on mobile.

## Exercise 6: animated flag

`assets/images/burning-flag.gif` captures one second of the current EXC6 flag at 25 fps (600 × 750, 1.44 MB). Only unused side background is cropped. The figure uses `burning-flag-poster.png` when paused or when reduced motion is requested, and starts the GIF only while visible. Its pause/play control and full GIF link appear beneath the image.

## Exercise 7: Real Time Graphics Optimizations

The section starts with a combined before/after comparison. The user identified `Baked shadows.png` as the final capture with LOD groups, static objects, GPU instancing and baked lightmaps all enabled. Its baseline is `without LOD + STATIC .png`, identified as the scene without optimisation.

| Metric | No optimisation | All optimisations | Change |
| --- | --- | --- | --- |
| Vertices | 12.9M | 838.5K | 93.5% fewer |
| Frame rate | 15.7 FPS | 39.2 FPS | 149.7% higher |
| CPU render-thread time | 5.6 ms | 4.6 ms | 17.9% lower |

The main chart cards open these two source screenshots. Beneath them, two native disclosure sections, **LOD Group** and **Baked lighting**, are collapsed initially and can be opened by mouse or keyboard. They retain the interactive LOD presentation, shadow-quality images, and intermediate performance comparisons described below.

### LOD comparison

The comparison uses source images `LOD 1.png`, `LOD 4.png`, and `LOD 8.png`, relabelled **LOD0**, **LOD1**, and **LOD2**. The website copies (`lod0.png`–`lod2.png`) have identical 480 × 720 canvases. Each complete object is uniformly scaled to 640 pixels tall, centred horizontally, and aligned 40 pixels from the top. Original source images are unchanged.

An interactive distance slider switches between LOD0 below 10 m, LOD1 from 10 m, and LOD2 from 20 m, over an illustrative 0–30 m range. These are demonstration values, not the Unity scene's measured thresholds. The distance label follows the handle; keyboard controls and Near/Middle/Far buttons select the same states. The changing LOD heading sits above the process text and slider, with the same-scale preview on the left. The initial LOD0 image is also available without JavaScript.

### Optimisation results

Below the LOD presentation, three paired bar charts compare the two supplied Unity statistics captures (stored by the user in `Images/Excersice 8`, presented here under Exercise 7 as requested). Clicking a chart card opens both source screenshots in a dialog, with keyboard access, Escape/backdrop dismissal, and focus returned to the trigger. The screenshots are shown only in the popup.

| Metric | Without optimisation | With LOD + Static | Change |
| --- | --- | --- | --- |
| Vertices | 12.9M | 1.9M | 85.3% fewer |
| Frame rate | 15.7 FPS | 25.3 FPS | 61.1% higher |
| CPU render-thread time | 5.6 ms | 4.9 ms | 12.5% lower |

All charts start at zero and use a shared scale for the two values within each metric. These are two 1920 × 1080 Game-view snapshots, not averaged benchmarks. GPU utilisation is not present in the screenshots; CPU render-thread time was selected by the user instead. The DSP load shown in the source is an audio statistic.

### Baked shadows

After the LOD results, the realtime and baked shadow-quality captures appear side by side, with their original framing preserved. Each opens a larger comparison dialog. The two captures differ slightly in viewpoint and overall lighting, so they are not presented as an aligned image wipe.

Three paired charts compare the supplied `Realtime shadows.png` and `Baked shadows.png` statistics from `Images/Excersice 8`. Clicking any card opens these source screenshots in a separate dialog.

| Metric | Realtime shadows | Baked shadows | Change |
| --- | --- | --- | --- |
| Vertices | 1.9M | 838.5K | 55.9% fewer |
| Frame rate | 21.6 FPS | 39.2 FPS | 81.5% higher |
| CPU render-thread time | 6.2 ms | 4.6 ms | 25.8% lower |

The snapshots also report 202 → 0 shadow casters and 369 → 151 batches. Percentage changes use the rounded displayed values; these are individual captures, not averaged benchmarks. Assets are copied unchanged to `assets/images/shadows-*.png`.

## Exercise 8: Image-based lighting

The supplied `Images/Excersice 9/HDRI.png` is presented as the Unity result for Exercise 8. The original `aarfontein_dirt_road_2k.hdr` is copied unchanged to the website and offered as a download. The asset is [Aarfontein Dirt Road by Dario Barresi / Poly Haven](https://polyhaven.com/a/aarfontein_dirt_road), licensed CC0.

`hdri-preview.js` lazily loads the actual 2048 × 1024 Radiance HDR file with the official Three.js r180 `HDRLoader` (MIT, see `vendor/three-LICENSE.txt`). A 1024 × 512 Canvas preview applies exposure in linear space, per-channel Reinhard tone mapping and sRGB display encoding. The −4 to +4 EV control affects only this preview. `hdri-panorama-preview.jpg` is the 0 EV fallback generated from the same HDR data; it stays available without JavaScript or if HDR loading fails. No Unity settings are inferred from the preview exposure.

## Exercise 9: mesh quality and surface voxelisation

Both viewers use the actual `assets/models/3Dscanmodel.glb`, including its three transformed mesh parts (72,370 scanned triangles plus 1,036 repaired-part triangles). The original GLB is unchanged. `generate-analysis.mjs` produces the unindexed display geometry, per-face metric arrays, metadata with source SHA-256, and five voxel datasets in `assets/models/analysis/`.

- Area: half the cross-product magnitude, in squared source model units after node transforms. Real-world scale is not verified.
- Aspect ratio: √3 × longest edge² / (4 × area), equivalent to the normalised longest-edge/shortest-altitude ratio. Equilateral = 1; degenerate = infinity.
- Minimum angle: the smallest interior angle, calculated with atan2 of cross-product magnitude and edge dot products, in degrees. Degenerate = 0.
- Heatmaps use an area log scale between the 1st/99th percentiles, aspect ratio 1–10, and angle 60–0°. Display colours clamp outliers.
- Inspection flags: area outside the 1st/99th percentiles, ratio >5, or minimum angle <10°. These are heuristics, not proof of defects. Metric switching, dimming, mouse/touch orbit and keyboard camera controls are provided. Individual triangle selection, measurement readouts and focus/navigation buttons have been removed.

Surface voxelisation uses Three.js `Box3.intersectsTriangle` for cells overlapping each triangle's bounding box. It deliberately does not infer a solid interior. Longest-axis grid resolutions and occupied cells are 16:161, 24:371, 40:1,119, 64:2,993 and 96:7,277. Cubes render at 90% of cell width. Instanced rendering uses deterministic per-cell GPU explosion offsets; reconstructing returns them exactly to their source positions. Animation runs only on request, stops off-screen or in a hidden tab, and respects reduced motion.

Regenerate after changing the scan: `node Website/generate-analysis.mjs` from the workspace root. Validate with `node Website/mesh-metrics.test.mjs` and `node Website/analysis-data.test.mjs`. Checks cover known triangle shapes, degeneracy, scale invariance, source identity, geometry/metric consistency, unique bounded voxel cells and coverage of every source vertex at all five resolutions.

## Sources

The final section, after the exercises, consolidates Unity HDRP custom-post-processing documentation, Ronja's vertex-displacement and dissolve tutorials (recorded in the Exercise 6 project notes), Adrian Miasik's shader collection, the Poly Haven HDRI credit, and the mesh-analysis library references. Tools used in the workflow are listed separately, including COLMAP as an interchange format. An expandable Website credits group covers model-viewer, Spark, Three.js and Karvest. The main navigation links to this section.

## Replace the samples

- `index.html`: navigation, contents index, assignment sections, labels, and about text.
- `script.js`: exercise-indicator metadata and interaction controls.
- `styles.css`: colors, responsive layouts, typography, and animation.
- `course.css`: project layouts that fill at least one viewport (`100svh`) and grow naturally with their content. There is no viewport-height cap. Section footers retain a small Contents link and exercise number; next-project buttons have been removed.
- `assets/`: local font, icon, and original procedural SVG illustrations. Replace illustrations with assignment renders and update their alt text.
- `generate-assets.mjs`: optional source script for regenerating the three SVG illustrations with Node.

The hero sphere animates on canvas and can be paused. Animation respects reduced-motion preferences and stops while outside the viewport or in an inactive tab. Project notes use a native modal dialog with keyboard support.

## Exercise 2: interactive captures

Exercise 2 opens the portfolio and displays the supplied scan in separate viewers for 3D reconstruction and Gaussian splatting, using the existing cream/navy palette, muted green stage, and editorial layout. The GLB contains the full exported scene, including the revised single scan. Original source files in `../3D models/` are unchanged; web assets are shipped in `assets/models/` so the `Website` folder remains self-contained.

- `assets/models/3Dscanmodel.glb` (10.0 MB): loads when the viewer approaches the viewport.
- `assets/models/gaussian-splat.spz` (5.6 MB, 301,599 splats): a compressed web export of the full capture, including its surroundings. Generated with the bundled Spark `transcodeSpz`, preserving all splats and up to degree-3 spherical harmonics with 12 fractional position bits. It loads when its dedicated viewer approaches the viewport, below the mesh cleanup comparison.
- `assets/images/gaussian-splat-preview.jpg` (59 KB): a still captured from the actual Gaussian renderer. It appears immediately, remains during loading, and stays visible if the model, JavaScript module, or WebGL viewer fails, or if loading takes more than 45 seconds. It also works without JavaScript.
- `scan-preview.js` / `scan-preview.css`: independent lazy loading and retry states, downloads, responsive layout, and separate zoom/reset controls for each viewer.
- `splat-preview.js`: real Gaussian rendering with locally bundled [Spark 2.4.0](https://sparkjs.dev/docs/) and [Three.js 0.180.0](https://threejs.org/), with MIT licenses in `vendor/`. The SPZ URL resolves relative to the module for repository-subpath hosting. Successful loading replaces the still with the interactive Gaussian splat.

Drag to orbit and scroll/pinch to zoom. The splat also supports right-drag/two-finger pan. Inside either viewer, arrow keys rotate. The splat additionally supports +/− zoom and Home to reset. Splat rendering pauses when its viewer is offscreen or the browser tab is inactive. No automatic rotation is applied.

WebGL2 is required for the interactive splat. If loading fails, the still image, retry button and SPZ download link remain available. A timeout aborts the download, and failed/abandoned viewers are disposed before retry. Serve over HTTP using the preview command above or a static host; no build, CDN, account, or cross-origin isolation headers are needed.

The process text describes the 265-image capture in RealityScan mask mode, consistent aperture and lighting, Blender smoothing and manual remodelling, and the unmasked RealityScan → COLMAP → Brush workflow. Capture notes sit beside the viewer, cleanup notes above the comparison images, and Gaussian splat notes beside a dedicated splat viewer below the cleanup section.

### Before and after cleanup

Below the 3D reconstruction viewer, Exercise 2 presents the supplied before/after screenshots in two equal columns, stacking on mobile. The original compositions remain uncropped, with labels and links to the full-size images. This additional content makes the section taller than one viewport.

- `assets/images/scan-before-cleanup.png`: unchanged copy of `../Images/Excercise 2/BeforeCleaning.png`.
- `assets/images/scan-after-cleanup.png`: unchanged copy of `../Images/Excercise 2/Aftercleaning.png`.
- Styling: `scan-cleanup-*` classes in `scan-preview.css`.

## Exercise 3: lighting setup and render comparison

Exercise 3 starts with the supplied Blender lighting setup screenshot and process notes describing two area lights: an edge light and a fill light. The same arrangement was used for both rendering methods. The results follow in equal columns on desktop and stack on mobile, with each complete image preserved without cropping and linked at full size.

- Setup: assets/images/lighting-setup-blender.png (607 × 535), copied unchanged from Images/Excersice 3/Lighting setup in blender.png.
- Blender ray tracing: assets/images/blender-raytraced-render.png (822 × 1057).
- Unity HDRP rasterization: assets/images/unity-hdrp-rasterized-render.png (610 × 630), copied unchanged from Images/Excersice 3/Unity HDRP resterized lighting setup.png.
- Layout: light-render-*, light-setup-figure, and render-comparison/render-result classes in course.css.

## Exercise 4: camera and post-processing

Exercise 4 presents the supplied post-processed scene alongside the student's process notes: film grain, fog, depth of field, lens distortion, and a physically based camera with an f/1 aperture for a blurred background. The image remains uncropped, links to the full-size PNG, and stacks below the text on mobile.

- Source: Images/Excersice 4/Postprocess.png (735 × 645), unchanged.
- Website copy: assets/images/camera-postprocessing.png.
- Layout: camera-render-* and camera-process-copy classes in course.css.

## Course material

The cover leads directly into the contents index. Each project ends with a compact Contents link and exercise number. All exercise-brief buttons, the brief dialog and catalogue links have been removed from the website, along with the final exercise's analysed-scan download. The supplied catalogue PDF remains in the assets folder for reference.

The catalogue contains ten dated sessions and nine distinct exercises. The 22 October advanced shader session continues the 15 October exercise and explicitly requires no new pictorial exercise, so both sessions share one portfolio section. Dates are session dates, not submission deadlines. The engine choice remains Unity/Unreal until the student specifies their choice.

The course briefs are real; illustrations and CSS demos outside Exercises 2–4 are placeholders. No grades, performance measurements, university, credits, or assessment deadlines have been invented. Exercises 2–4 include the student’s process notes; add process and reflections for the remaining exercises as they become available.

The supplied Karvest trial font is included for this personal course mockup. Its original personal-use license and readme are preserved in `assets/font-license/`. Review the font license before broader or commercial use; the site falls back to system fonts.

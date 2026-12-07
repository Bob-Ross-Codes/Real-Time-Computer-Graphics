# Computer Graphics — Visual Notebook

Eight exercise sections cover Exercises 2–9 from the supplied 2026 catalogue, retaining their original numbering. Exercise 1 is omitted from the portfolio.


Recipient must extract the ZIP first and follow the preview steps above. `START-WEBSITE.cmd` is the Windows launcher; `node server.mjs` works across platforms.

- A current browser with WebGL2 and hardware acceleration is needed for the interactive 3D views. Every interactive visual has a still-image fallback: hero lamp, reconstructed scan, Gaussian splat, HDR panorama, mesh quality heatmap, and voxelisation.
- Unity and Blender are not required to view the website. Include their projects separately only if submitting those source files as well.

## GitHub Pages

All fallback images are included in `assets/images/` and are visible before JavaScript runs. Successful rendering hides them; loading failures leave them visible. 

## Preview

Install the LTS version of [Node.js](https://nodejs.org/en/download) if it is not already installed. No npm packages or build step are needed.

On Windows, double-click `START-WEBSITE.cmd` in this folder. Alternatively, on Windows, macOS or Linux, open a terminal in this folder and run:

```sh
node server.mjs
```

Open http://127.0.0.1:4173 in a current browser. Keep the terminal open while viewing; press Ctrl+C to stop the server. If port 4173 is already in use, close the previous preview server first.

Do not open `index.html` directly: the interactive models need an HTTP server because browsers restrict module and model loading from local file URLs.





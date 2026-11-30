# Home AR Visualizer

A small, deployable web experience for previewing full-scale, roofless 3D home
plans in AR. It includes a starter modern courtyard home measuring 12 × 9 m.

## Add or replace home models

All home data lives in [`ceramic-textures.js`](./ceramic-textures.js). For every
entry in `HOME_MODELS`, set:

- `thumbnail` to a plan image (JPG, PNG, WebP, or SVG).
- `glb` to the Android/web 3D model.
- `usdz` to the iPhone/iPad AR model.

Keep both 3D formats in metres and make the ground/floor sit at `Y = 0`. The
viewer starts at the model's intended size, while visitors can resize it in AR.

## Add a home or plan option

One **collection** represents a house design; it can contain plan or finish
variants. Add its placement settings in `HOME_COLLECTION_SETTINGS`:

```js
'family-home': {
  name: 'Family Home',
  arPlacement: 'floor',
},
```

Then add the design to `HOME_MODELS`:

```js
{
  id: 'family-home-plan-a',
  collectionId: 'family-home',
  name: 'Family Home — Plan A',
  thumbnail: './assets/thumbnails/family-home-plan-a.webp',
  glb: './assets/models/family-home-plan-a.glb',
  usdz: './assets/models/family-home-plan-a.usdz',
},
```

Share a specific model with:

```text
https://your-site.com/index.html?collection=family-home&texture=family-home-plan-a
```

## Asset folders

```
assets/
  models/       # GLB and USDZ models
  thumbnails/   # plan and listing images
```

## Rebuild the included starter plan

The source generator is [`tools/generate-home-plan-models.mjs`](./tools/generate-home-plan-models.mjs).
Run this after changing its metre-based plan dimensions:

```powershell
node .\tools\generate-home-plan-models.mjs
```

## Local preview

Because AR models and browser modules need an HTTP server, run one from this folder, for example:

```powershell
npx serve .
```

For device AR testing, deploy the folder to any HTTPS host. iOS opens USDZ in Apple Quick Look and compatible Android devices open GLB in Google Scene Viewer. Desktop and unsupported devices retain the interactive 3D view.

## Desktop QR handoff

On a laptop, the AR buttons display a QR code instead of attempting to launch AR. The code opens the selected product page on the phone; the visitor then taps **View in your room** to start AR. This preserves the browser user gesture required for Android AR and lets compatible devices use WebXR first. This needs a URL the phone can reach: use a public HTTPS deployment for normal use. A `localhost` URL on a laptop cannot be reached by a phone.

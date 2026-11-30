// Set AR placement once per home collection. Keep homes on the floor so they
// retain their true 1:1 scale when opened in AR.
export const HOME_COLLECTION_SETTINGS = {
  'modern-courtyard-home': {
    name: 'Modern Courtyard Home',
    arPlacement: 'floor',
  },
};
// Add one entry for every home design or variant. `glb` powers the web and
// Android experience; `usdz` powers AR Quick Look on iPhone and iPad.
export const HOME_MODELS = [
  {
    id: 'modern-courtyard-home',
    collectionId: 'modern-courtyard-home',
    name: 'Modern Courtyard Home',
    description: 'A roofless, top-view 3D home plan designed for 1:1 AR placement.',
    thumbnail: './assets/thumbnails/modern-courtyard-home.svg',
    glb: './assets/models/modern-courtyard-home.glb',
    usdz: './assets/models/modern-courtyard-home.usdz',
  },
];

export const HOME_COLLECTIONS = Object.values(
  HOME_MODELS.reduce((collections, model) => {
    const { collectionId } = model;
    if (!collections[collectionId]) {
      const settings = HOME_COLLECTION_SETTINGS[collectionId] || {};
      collections[collectionId] = {
        id: collectionId,
        name: settings.name || collectionId,
        arPlacement: settings.arPlacement === 'wall' ? 'wall' : 'floor',
        textures: [],
      };
    }
    collections[collectionId].textures.push(model);
    return collections;
  }, {}),
);

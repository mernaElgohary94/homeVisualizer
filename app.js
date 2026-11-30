import { attachArPlacementGuide } from './ar-placement-guide.js';
import { HOME_COLLECTIONS, HOME_MODELS } from './ceramic-textures.js';

const viewer = document.querySelector('#rug-viewer');
const placementGuideCopy = viewer.querySelector('.ar-placement-copy');
const options = document.querySelector('#texture-options');
const selectedLabel = document.querySelector('#selected-texture-label');
const collectionLabel = document.querySelector('#collection-label');
const productName = document.querySelector('#product-name');
const productDescription = document.querySelector('#product-description');
const placementNote = document.querySelector('#placement-note');
const launchButton = document.querySelector('#launch-ar');
const modelArTrigger = document.querySelector('#model-ar-trigger');
const qrDialog = document.querySelector('#qr-dialog');
const qrImage = document.querySelector('#qr-image');
const qrSize = document.querySelector('#qr-size');
const params = new URLSearchParams(window.location.search);
const requestedCollection = HOME_COLLECTIONS.find((collection) => collection.id === params.get('collection'));
const linkedTexture = HOME_MODELS.find((texture) => texture.id === params.get('texture'));
const activeCollection = requestedCollection
  || HOME_COLLECTIONS.find((collection) => collection.textures.some((texture) => texture.id === linkedTexture?.id))
  || HOME_COLLECTIONS[0];
let activeTexture = activeCollection.textures[0];
let modelReady = false;

attachArPlacementGuide(viewer);

const isMobileDevice = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

function productUrl(texture) {
  const url = new URL(window.location.href);
  url.pathname = url.pathname.replace(/[^/]*$/, 'index.html');
  url.searchParams.set('collection', activeCollection.id);
  url.searchParams.set('texture', texture.id);
  return url.href;
}

function setArControlsReady(isReady) {
  modelReady = isReady;
  launchButton.disabled = !isReady;
  modelArTrigger.disabled = !isReady;
  modelArTrigger.textContent = isReady ? 'View home plan in AR' : 'Loading home plan…';
  launchButton.textContent = isReady
    ? `View ${activeTexture.name} in AR`
    : `Loading ${activeTexture.name}…`;
}

function openArOrQr() {
  if (!modelReady || !viewer.loaded) {
    return;
  }

  if (isMobileDevice) {
    viewer.activateAR();
    return;
  }

  // The QR code opens the product page on the phone so its AR action is
  // initiated by a real user tap. Chrome may block automatic Android intents.
  const url = productUrl(activeTexture);
  qrImage.src = `https://api.qrserver.com/v1/create-qr-code/?size=500x500&format=svg&data=${encodeURIComponent(url)}`;
  qrImage.alt = `QR code to open the ${activeTexture.name} home plan on mobile`;
  qrSize.textContent = `${activeTexture.name} selected`;
  qrDialog.showModal();
}

function selectTexture(texture) {
  activeTexture = texture;
  const isCurrentLoadedModel = viewer.loaded && viewer.getAttribute('src') === texture.glb;
  setArControlsReady(isCurrentLoadedModel);
  viewer.setAttribute('ios-src', texture.usdz);
  if (!isCurrentLoadedModel) {
    viewer.setAttribute('src', texture.glb);
  }
  viewer.setAttribute('ar-placement', activeCollection.arPlacement);
  viewer.alt = `${texture.name} home plan in AR`;
  productName.textContent = texture.name;
  productDescription.textContent = texture.description;
  collectionLabel.textContent = activeCollection.name;
  placementNote.textContent = `Place on ${activeCollection.arPlacement} · AR preview`;
  placementGuideCopy.textContent = `Move your phone slowly to find the ${activeCollection.arPlacement}`;
  selectedLabel.textContent = texture.name;
  window.history.replaceState({}, '', productUrl(texture));
}

viewer.addEventListener('load', () => {
  if (viewer.getAttribute('src') === activeTexture.glb) {
    setArControlsReady(true);
  }
});

viewer.addEventListener('error', () => {
  setArControlsReady(false);
  launchButton.textContent = `Could not load ${activeTexture.name}`;
  modelArTrigger.textContent = 'Model failed to load';
});

const initialTexture = activeCollection.textures.find((texture) => texture.id === linkedTexture?.id) || activeTexture;

activeCollection.textures.forEach((texture) => {
  const label = document.createElement('label');
  label.className = 'texture-option';
  label.innerHTML = `
    <input type="radio" name="home-model" value="${texture.id}" ${texture.id === initialTexture.id ? 'checked' : ''}>
    <img src="${texture.thumbnail}" alt="${texture.name} home-plan thumbnail">
    <span>${texture.name}</span>`;
  label.querySelector('input').addEventListener('change', () => selectTexture(texture));
  options.append(label);
});

selectTexture(initialTexture);
launchButton.addEventListener('click', openArOrQr);
qrDialog.querySelector('.dialog-close').addEventListener('click', () => qrDialog.close());

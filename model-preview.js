(() => {
  const viewer = document.querySelector('#project-model');
  const stage = document.querySelector('.model-preview');
  const status = document.querySelector('#model-status');
  const buttons = [...stage.querySelectorAll('.model-controls button')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  function showError() {
    stage.classList.add('model-unavailable');
    status.textContent = 'The 3D preview could not load. You can still download the sample model.';
    buttons.forEach(button => button.disabled = true);
  }
  function showReady() {
    stage.classList.remove('model-unavailable');
    stage.classList.add('model-ready');
    status.textContent = 'Drag to rotate. Scroll or pinch to zoom.';
    buttons.forEach(button => button.disabled = false);
    viewer.interpolationDecay = reducedMotion.matches ? 0 : 50;
  }
  viewer.addEventListener('load', showReady);
  viewer.addEventListener('error', showError);
  document.querySelector('#model-viewer-library').addEventListener('error', showError);
  // The library may have loaded before this deferred script.
  if (viewer.loaded) showReady();
  document.querySelector('#model-reset').addEventListener('click', () => {
    viewer.cameraOrbit = '35deg 65deg 105%';
    viewer.cameraTarget = 'auto auto auto';
    viewer.fieldOfView = '30deg';
    viewer.jumpCameraToGoal();
  });
  document.querySelector('#model-zoom-in').addEventListener('click', () => viewer.zoom(1));
  document.querySelector('#model-zoom-out').addEventListener('click', () => viewer.zoom(-1));
  reducedMotion.addEventListener('change', () => {
    if (stage.classList.contains('model-ready')) viewer.interpolationDecay = reducedMotion.matches ? 0 : 50;
  });
  // Catch a blocked module as well as a model/network error without hiding the download.
  setTimeout(() => { if (!customElements.get('model-viewer')) showError(); }, 15000);
})();

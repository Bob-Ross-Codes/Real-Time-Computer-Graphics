(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('[data-capture]').forEach(workbench => {
    const isMesh = workbench.dataset.capture === 'mesh';
    const mesh = workbench.querySelector('model-viewer');
    const panel = workbench.querySelector('.scan-panel');
    const status = workbench.querySelector('[role="status"]');
    const overlay = workbench.querySelector('.scan-loading');
    const message = overlay.querySelector('span');
    const retry = overlay.querySelector('button');
    const controls = [...workbench.querySelectorAll('.model-controls button')];
    let state = 'idle';
    let viewer;
    let visible = false;
    let progress = '';

    function refresh() {
      const ready = state === 'ready';
      overlay.hidden = ready;
      retry.hidden = state !== 'error';
      controls.forEach(button => button.disabled = !ready);
      panel.setAttribute('aria-busy', String(state === 'loading'));
      message.textContent = state === 'error' ? 'The preview could not load.' : isMesh ? 'Loading the 3D scan…' : (progress || 'Loading the Gaussian splat…');
      status.textContent = ready
        ? (isMesh ? 'Drag to rotate. Scroll or pinch to zoom.' : 'Drag to orbit. Scroll to zoom. Right-drag to pan.')
        : state === 'error' ? 'Try again, or download the original model below.'
        : isMesh ? 'Loading your scanned model…' : 'Loading the splat. Larger captures can take a moment.';
      viewer?.setActive(ready && visible && !document.hidden);
    }

    async function load() {
      if (state === 'ready' || state === 'loading') return;
      state = 'loading';
      progress = '';
      refresh();
      if (isMesh) {
        mesh.src = 'assets/models/3Dscanmodel.glb?v=f74ed912b523';
        setTimeout(() => {
          if (!customElements.get('model-viewer')) { state = 'error'; refresh(); }
        }, 15000);
        return;
      }
      try {
        viewer?.dispose();
        viewer = undefined;
        const { createSplatViewer } = await import('./splat-preview.js');
        viewer = await createSplatViewer(workbench.querySelector('.scan-canvas'), value => {
          progress = value;
          message.textContent = value;
        }, () => { state = 'error'; refresh(); });
        state = 'ready';
      } catch (error) {
        console.error('Gaussian splat preview:', error);
        state = 'error';
      }
      refresh();
    }

    if (isMesh) {
      mesh.addEventListener('load', () => { state = 'ready'; mesh.interpolationDecay = motion.matches ? 0 : 50; refresh(); });
      mesh.addEventListener('error', () => { state = 'error'; refresh(); });
      document.querySelector('#model-viewer-library').addEventListener('error', () => { state = 'error'; refresh(); });
      motion.addEventListener('change', () => { mesh.interpolationDecay = motion.matches ? 0 : 50; });
    }
    retry.addEventListener('click', () => {
      if (isMesh) mesh.removeAttribute('src');
      load();
    });
    controls[0].addEventListener('click', () => isMesh ? mesh.zoom(-1) : viewer.zoom(1.25));
    controls[1].addEventListener('click', () => isMesh ? mesh.zoom(1) : viewer.zoom(0.8));
    controls[2].addEventListener('click', () => {
      if (!isMesh) return viewer.reset();
      mesh.cameraOrbit = '15deg 80deg 105%';
      mesh.cameraTarget = 'auto auto auto';
      mesh.fieldOfView = '30deg';
      mesh.jumpCameraToGoal();
    });
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && state === 'idle') load();
      refresh();
    }, { rootMargin: '100px' }).observe(workbench);
    document.addEventListener('visibilitychange', refresh);
    refresh();
  });
})();

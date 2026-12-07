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
    let attempt = 0;
    let controller;
    let meshTimeout;

    function refresh() {
      const ready = state === 'ready';
      workbench.dataset.state = state;
      overlay.hidden = ready;
      retry.hidden = state !== 'error';
      controls.forEach(button => button.disabled = !ready);
      panel.setAttribute('aria-busy', String(state === 'loading'));
      message.textContent = state === 'error' ? (isMesh ? 'Showing a still image of the reconstructed model.' : 'Showing a still image of the Gaussian splat.') : isMesh ? 'Loading the interactive 3D scan…' : (progress || 'Loading the interactive Gaussian splat…');
      status.textContent = ready
        ? (isMesh ? 'Drag to rotate. Scroll or pinch to zoom.' : 'Drag to orbit. Scroll to zoom. Right-drag to pan.')
        : state === 'error' ? (isMesh ? 'The interactive view is unavailable. You can retry or download the model.' : 'The interactive view is unavailable. You can retry or download the splat.')
        : 'Showing a still image while the interactive view loads.';
      viewer?.setActive(ready && visible && !document.hidden);
    }

    async function load() {
      if (state === 'ready' || state === 'loading') return;
      state = 'loading';
      progress = '';
      refresh();
      if (isMesh) {
        clearTimeout(meshTimeout);
        meshTimeout = setTimeout(() => {
          if (state !== 'loading') return;
          state = 'error'; mesh.removeAttribute('src'); refresh();
        }, 45000);
        mesh.src = 'assets/models/3Dscanmodel.glb?v=f74ed912b523';
        return;
      }
      const currentAttempt = ++attempt;
      controller?.abort();
      controller = new AbortController();
      const signal = controller.signal;
      const fail = () => {
        if (currentAttempt !== attempt) return;
        state = 'error';
        controller.abort();
        viewer?.dispose();
        viewer = undefined;
        refresh();
      };
      const timeout = setTimeout(fail, 45000);
      try {
        viewer?.dispose();
        viewer = undefined;
        const { createSplatViewer } = await import('./splat-preview.js');
        signal.throwIfAborted();
        const loaded = await createSplatViewer(workbench.querySelector('.scan-canvas'), value => {
          if (currentAttempt !== attempt || signal.aborted) return;
          progress = value;
          message.textContent = value;
        }, fail, signal);
        if (signal.aborted || currentAttempt !== attempt) { loaded.dispose(); return; }
        viewer = loaded;
        state = 'ready';
      } catch (error) {
        if (currentAttempt !== attempt) return;
        console.warn('Gaussian splat preview:', error);
        fail();
      } finally {
        clearTimeout(timeout);
      }
      refresh();
    }

    if (isMesh) {
      mesh.addEventListener('load', () => { if (state !== 'loading') return; clearTimeout(meshTimeout); state = 'ready'; mesh.interpolationDecay = motion.matches ? 0 : 50; refresh(); });
      const meshFailed = () => { clearTimeout(meshTimeout); state = 'error'; refresh(); };
      mesh.addEventListener('error', meshFailed);
      document.querySelector('#model-viewer-library').addEventListener('error', meshFailed);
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

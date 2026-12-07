import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { SparkRenderer, SplatMesh } from './vendor/spark.module.js';

export async function createSplatViewer(container, onProgress, onError) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.setClearColor(0x000000, 0);
  const canvas = renderer.domElement;
  canvas.tabIndex = 0;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Interactive Gaussian splat. Drag to orbit, pinch or scroll to zoom. Arrow keys rotate; plus and minus zoom; Home resets the view.');
  container.replaceChildren(canvas);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.01, 2000);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = false;
  controls.enablePan = true;
  controls.minDistance = 0.08;
  controls.maxDistance = 4;
  const target = new THREE.Vector3(0, 0.32, 0);
  const home = new THREE.Vector3(0.55, 0.38, 0.12);
  const spark = new SparkRenderer({ renderer });
  scene.add(spark);
  const splats = new SplatMesh({
    url: 'assets/models/Gaussiansplat.ply',
    lod: false,
    onProgress: event => onProgress(event.lengthComputable ? `Loading Gaussian splat · ${Math.round(event.loaded / event.total * 100)}%` : 'Loading Gaussian splat…'),
  });
  // This capture's vertical axis is Y, with the floor toward positive Y.
  // Flip it for Three.js's Y-up camera; the source PLY remains unchanged.
  splats.scale.setScalar(0.01);
  splats.rotation.x = Math.PI;
  scene.add(splats);
  let active = false;
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    renderer.setAnimationLoop(null);
    active = false;
    onError();
  });
  function resize() {
    const { width, height } = container.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  function reset() {
    camera.position.copy(home);
    controls.target.copy(target);
    controls.update();
  }
  function zoom(factor) {
    const offset = camera.position.clone().sub(controls.target);
    offset.setLength(THREE.MathUtils.clamp(offset.length() * factor, controls.minDistance, controls.maxDistance));
    camera.position.copy(controls.target).add(offset);
    controls.update();
  }
  canvas.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-', 'Home'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'Home') return reset();
    if (['+', '=', '-'].includes(event.key)) return zoom(event.key === '-' ? 1.25 : 0.8);
    const orbit = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    orbit.theta += event.key === 'ArrowLeft' ? 0.12 : event.key === 'ArrowRight' ? -0.12 : 0;
    orbit.phi += event.key === 'ArrowUp' ? -0.12 : event.key === 'ArrowDown' ? 0.12 : 0;
    orbit.makeSafe();
    camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(orbit));
    controls.update();
  });
  function dispose() {
    renderer.setAnimationLoop(null);
    observer.disconnect();
    controls.dispose();
    splats.dispose();
    spark.dispose();
    renderer.dispose();
    canvas.remove();
  }
  try {
    await splats.initialized;
    resize();
    reset();
    return {
      zoom, reset, dispose,
      setActive(value) {
        if (active === value) return;
        active = value;
        resize();
        renderer.setAnimationLoop(value ? () => renderer.render(scene, camera) : null);
      },
    };
  } catch (error) {
    dispose();
    throw error;
  }
}

import * as THREE from 'three';
import { GLTFLoader } from './vendor/GLTFLoader.js';

const hero = document.querySelector('#top');
const host = hero.querySelector('.hero-lamp');
const canvas = host.querySelector('canvas');
const toggle = document.querySelector('#motion-toggle');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

async function init() {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  const scene = new THREE.Scene();
  // Frame the head and upper arm; the rest of the rig continues below the hero.
  const viewHalfHeight = .58;
  const camera = new THREE.OrthographicCamera(-1, 1, viewHalfHeight, -viewHalfHeight, .1, 30);
  camera.position.set(0, 1.53, 6);
  camera.lookAt(0, 1.53, 0);
  scene.add(new THREE.HemisphereLight(0xe9f2ff, 0x8292ae, 3));
  const key = new THREE.DirectionalLight(0xffefd7, 4.5);
  key.position.set(-3, 5, 4); scene.add(key);
  const fill = new THREE.DirectionalLight(0xd7e9ff, 2.5);
  fill.position.set(3, 2, 4); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xdce9ff, 5);
  rim.position.set(1, 4, -3); scene.add(rim);

  const { scene: lamp } = await new GLTFLoader().loadAsync('assets/models/lamp-rigged.glb');
  const head = lamp.getObjectByName('Head');
  if (!head?.isBone) throw new Error('The lamp model is missing its head bone.');
  const rest = head.quaternion.clone();
  const bounds = new THREE.Box3().setFromObject(lamp);
  lamp.scale.setScalar(2 / bounds.getSize(new THREE.Vector3()).y);
  lamp.rotation.y = Math.PI - .18;
  scene.add(lamp);
  lamp.updateMatrixWorld(true);
  bounds.setFromObject(lamp);
  const centre = bounds.getCenter(new THREE.Vector3());
  lamp.position.set(-centre.x, -bounds.min.y, -centre.z);
  lamp.traverse(object => {
    if (!object.isMesh) return;
    // Skin deformation can move the head outside the original mesh bounds.
    object.frustumCulled = false;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.forEach(material => {
      if (material.map) material.map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    });
  });

  let paused = reducedMotion.matches, visible = true, frame = 0, lastTime = 0;
  let yaw = 0, pitch = 0, targetYaw = 0, targetPitch = 0;
  let pointer = null;
  const parentRotation = new THREE.Quaternion();
  const delta = new THREE.Quaternion();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const headPosition = new THREE.Vector3();

  function draw() {
    // Apply the look offset in world space, then convert it to the Blender bone's
    // parent space. This preserves the exported bind pose and its skin weights.
    head.parent.getWorldQuaternion(parentRotation);
    delta.setFromEuler(euler.set(pitch, yaw, 0, 'YXZ'));
    head.quaternion.copy(parentRotation).invert().multiply(delta).multiply(parentRotation).multiply(rest);
    renderer.render(scene, camera);
  }
  function updateTarget() {
    if (!pointer) { targetYaw = targetPitch = 0; return; }
    const rect = canvas.getBoundingClientRect();
    head.getWorldPosition(headPosition).project(camera);
    const x = (pointer.x - rect.left) / rect.width * 2 - 1;
    const y = 1 - (pointer.y - rect.top) / rect.height * 2;
    // Aim relative to the head, not the middle of the page, with natural limits.
    targetYaw = THREE.MathUtils.clamp(Math.atan2((x - headPosition.x) * (camera.right - camera.left) / 2, 2.4), -.65, .65);
    targetPitch = THREE.MathUtils.clamp(-Math.atan2((y - headPosition.y) * viewHalfHeight, 2.4), -.42, .42);
  }
  function stop() { cancelAnimationFrame(frame); frame = 0; lastTime = 0; }
  function tick(time) {
    frame = 0;
    if (paused || !visible || document.hidden) { lastTime = 0; return; }
    const dt = lastTime ? Math.min((time - lastTime) / 1000, .05) : 1 / 60;
    lastTime = time;
    const blend = 1 - Math.exp(-9 * dt);
    yaw += (targetYaw - yaw) * blend;
    pitch += (targetPitch - pitch) * blend;
    const settled = Math.abs(yaw - targetYaw) + Math.abs(pitch - targetPitch) < .0001;
    if (settled) { yaw = targetYaw; pitch = targetPitch; }
    draw();
    if (!settled) frame = requestAnimationFrame(tick);
    else lastTime = 0;
  }
  function animate() {
    if (!frame && !paused && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function syncToggle() {
    toggle.hidden = false;
    toggle.innerHTML = paused ? 'Play motion <span aria-hidden="true">▷</span>' : 'Pause motion <span aria-hidden="true">Ⅱ</span>';
    toggle.setAttribute('aria-pressed', String(paused));
  }
  function resize() {
    const width = host.clientWidth, height = host.clientHeight;
    if (!width || !height) return;
    camera.left = -viewHalfHeight * width / height;
    camera.right = -camera.left;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    updateTarget(); draw(); animate();
  }
  hero.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch' || paused) return;
    pointer = { x: event.clientX, y: event.clientY };
    updateTarget(); animate();
  }, { passive: true });
  hero.addEventListener('pointerleave', () => { pointer = null; updateTarget(); animate(); });
  toggle.addEventListener('click', () => {
    paused = !paused; syncToggle();
    if (paused) stop(); else { updateTarget(); animate(); }
  });
  reducedMotion.addEventListener('change', () => {
    paused = reducedMotion.matches; pointer = null; targetYaw = targetPitch = 0;
    stop(); yaw = pitch = 0; draw(); syncToggle();
  });
  document.addEventListener('visibilitychange', () => document.hidden ? stop() : animate());
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) animate(); else { stop(); pointer = null; targetYaw = targetPitch = 0; }
  }).observe(hero);
  new ResizeObserver(resize).observe(host);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault(); stop(); host.dataset.lampState = 'unavailable'; toggle.hidden = true;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    host.dataset.lampState = 'ready'; resize(); syncToggle();
  });
  resize(); syncToggle(); host.dataset.lampState = 'ready';
}

init().catch(error => {
  host.dataset.lampState = 'unavailable';
  toggle.hidden = true;
  console.warn('Lamp preview unavailable:', error);
});

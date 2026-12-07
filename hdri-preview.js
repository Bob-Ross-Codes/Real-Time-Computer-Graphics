import { FloatType } from 'three';
import { HDRLoader } from './vendor/HDRLoader.js';

const preview = document.querySelector('[data-hdri-preview]');
const canvas = preview.querySelector('canvas');
const fallback = preview.querySelector('img');
const slider = preview.querySelector('input');
const output = preview.querySelector('output');
const status = preview.querySelector('[data-hdri-status]');

async function loadPreview() {
  try {
    const response = await fetch(preview.dataset.hdriPreview);
    if (!response.ok) throw new Error('HDR file unavailable');
    const source = new HDRLoader().setDataType(FloatType).parse(await response.arrayBuffer());
    // Sample the original linear HDR pixels at preview resolution, retaining
    // floating-point brightness until exposure and display tone mapping.
    canvas.width = Math.min(source.width, 1024);
    canvas.height = Math.round(canvas.width * source.height / source.width);
    const pixels = new Float32Array(canvas.width * canvas.height * 3);
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        const from = (Math.floor(y * source.height / canvas.height) * source.width + Math.floor(x * source.width / canvas.width)) * 4;
        const to = (y * canvas.width + x) * 3;
        pixels.set(source.data.subarray(from, from + 3), to);
      }
    }
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas unavailable');
    const frame = context.createImageData(canvas.width, canvas.height);
    function render() {
      const ev = Number(slider.value);
      const exposure = 2 ** ev;
      output.value = `${ev > 0 ? '+' : ''}${ev.toFixed(1)} EV`;
      slider.setAttribute('aria-valuetext', output.value);
      for (let i = 0, j = 0; i < pixels.length; i += 3, j += 4) {
        for (let channel = 0; channel < 3; channel++) {
          const linear = pixels[i + channel] * exposure;
          const mapped = linear / (1 + linear);
          const srgb = mapped <= 0.0031308 ? mapped * 12.92 : 1.055 * mapped ** (1 / 2.4) - 0.055;
          frame.data[j + channel] = Math.round(srgb * 255);
        }
        frame.data[j + 3] = 255;
      }
      context.putImageData(frame, 0, 0);
    }
    let pending = false;
    slider.addEventListener('input', () => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => { pending = false; render(); });
    });
    render();
    canvas.hidden = false;
    fallback.hidden = true;
    slider.disabled = false;
    preview.querySelector('.hdri-exposure').hidden = false;
  } catch (error) {
    status.textContent = 'Panorama preview · Download the original HDR file below.';
    status.hidden = false;
    preview.querySelector('.hdri-exposure').hidden = true;
    console.warn('HDR preview unavailable:', error.message);
  }
}

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    loadPreview();
  }, { rootMargin: '300px' });
  observer.observe(preview);
} else loadPreview();

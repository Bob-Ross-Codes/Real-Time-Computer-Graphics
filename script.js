document.documentElement.classList.add('js');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
  }), { threshold: 0.06 });
  document.querySelectorAll('.reveal').forEach(element => observer.observe(element));
} else document.querySelectorAll('.reveal').forEach(element => element.classList.add('visible'));

const projects = {
  "scanning": [
    "02 / 10 SEP 2026",
    "Image-based modelling & rendering"
  ],
  "light": [
    "03 / 17 SEP 2026",
    "Lighting fundamentals"
  ],
  "camera": [
    "04 / 24 SEP 2026",
    "Camera & post-processing"
  ],
  "shader-graph": [
    "05 / 08 OCT 2026",
    "Raster pipeline & Shader Graph"
  ],
  "shader-code": [
    "06 / 15 + 22 OCT 2026",
    "Shader programming"
  ],
  "optimization": [
    "07 / 29 OCT 2026",
    "Real-time optimization"
  ],
  "environment": [
    "08 / 05 NOV 2026",
    "Image-based lighting"
  ],
  "analysis": [
    "09 / 12 NOV 2026",
    "Analysis of 3D objects"
  ]
};
// Follow the exercise at the reading position, including its nested process sections.
const exerciseIndicator = document.querySelector('#exercise-indicator');
const exerciseNumber = document.querySelector('#exercise-indicator-number');
const exercisePages = [...document.querySelectorAll('.project-page')];
let indicatorFrame = 0;
function updateExerciseIndicator() {
  indicatorFrame = 0;
  const readingPosition = Math.min(window.innerHeight * 0.2, 160);
  const current = exercisePages.find(section => {
    const bounds = section.getBoundingClientRect();
    return bounds.top <= readingPosition && bounds.bottom > readingPosition;
  });
  exerciseIndicator.hidden = !current;
  if (!current) return;
  const [category, title] = projects[current.id];
  const number = category.split(' / ')[0];
  if (exerciseNumber.textContent !== number) {
    exerciseNumber.textContent = number;
    exerciseIndicator.setAttribute('aria-label', `Current exercise: ${number} — ${title}`);
  }
}
function scheduleIndicatorUpdate() {
  if (!indicatorFrame) indicatorFrame = requestAnimationFrame(updateExerciseIndicator);
}
window.addEventListener('scroll', scheduleIndicatorUpdate, { passive: true });
window.addEventListener('resize', scheduleIndicatorUpdate);
window.addEventListener('pageshow', scheduleIndicatorUpdate);
if ('ResizeObserver' in window) new ResizeObserver(scheduleIndicatorUpdate).observe(document.querySelector('main'));
updateExerciseIndicator();
let lastResultsTrigger;
document.querySelectorAll('[data-results-open], #optimization .optimisation-evidence a').forEach(trigger => {
  trigger.setAttribute('aria-haspopup', 'dialog');
  if (trigger.tagName === 'A') trigger.setAttribute('aria-label', 'Open optimisation statistics screenshots');
  trigger.addEventListener('click', event => {
    event.preventDefault();
    lastResultsTrigger = trigger;
    const resultsDialog = document.getElementById(trigger.dataset.resultsOpen || 'results-dialog');
    resultsDialog.showModal();
    document.body.classList.add('modal-open');
  });
});
document.querySelectorAll('.results-dialog').forEach(resultsDialog => {
  resultsDialog.querySelector('[data-results-close]').addEventListener('click', () => resultsDialog.close());
  resultsDialog.addEventListener('click', event => {
    const bounds = resultsDialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) resultsDialog.close();
  });
  resultsDialog.addEventListener('close', () => {
    document.body.classList.remove('modal-open');
    lastResultsTrigger?.focus({ preventScroll: true });
  });
});

// Illustrative distance thresholds, not measurements from the Unity scene.
document.querySelectorAll('[data-lod-demo]').forEach(demo => {
  const slider = demo.querySelector('input[type="range"]');
  const track = demo.querySelector('.lod-slider');
  const image = demo.querySelector('[data-lod-image]');
  const link = demo.querySelector('[data-lod-image-link]');
  const presets = [...demo.querySelectorAll('[data-lod-preset]')];
  const levels = [
    { detail: 'high detail', description: 'Up close, a dense mesh preserves the fine details.' },
    { detail: 'medium detail', description: 'At a medium distance, fewer polygons keep the overall shape.' },
    { detail: 'low detail', description: 'Far away, a coarse mesh keeps the basic silhouette.' }
  ];
  let current = -1;
  const update = () => {
    const distance = Number(slider.value);
    const level = distance < 10 ? 0 : distance < 20 ? 1 : 2;
    demo.querySelector('[data-lod-distance]').value = `${distance.toFixed(1)} m`;
    track.style.setProperty('--distance-position', `${distance / 30 * 100}%`);
    track.style.setProperty('--distance-fraction', String(distance / 30));
    slider.setAttribute('aria-valuetext', `${distance.toFixed(1)} metres, LOD${level}, ${levels[level].detail}`);
    if (level === current) return;
    current = level;
    image.src = `assets/images/lod${level}.png`;
    image.alt = `LOD${level}: ${levels[level].detail} wireframe of the scanned lamp, shown at a consistent scale.`;
    link.href = image.getAttribute('src');
    link.setAttribute('aria-label', `View LOD${level} full size (opens in a new tab)`);
    demo.querySelector('[data-lod-badge]').textContent = `LOD${level}`;
    demo.querySelector('[data-lod-name]').textContent = `LOD${level}`;
    demo.querySelector('[data-lod-description]').textContent = levels[level].description;
    presets.forEach((button, index) => button.setAttribute('aria-pressed', String(index === level)));
  };
  slider.addEventListener('input', update);
  presets.forEach((button, index) => button.addEventListener('click', () => {
    slider.value = String(5 + index * 10);
    update();
  }));
  let preloaded = false;
  const preload = () => {
    if (preloaded) return;
    preloaded = true;
    levels.forEach((_, index) => { const preview = new Image(); preview.src = `assets/images/lod${index}.png`; });
  };
  demo.addEventListener('pointerenter', preload, { once: true });
  demo.addEventListener('focusin', preload, { once: true });
  demo.hidden = false;
  update();
});

// GIF motion is optional and only runs while the figure is visible.
document.querySelectorAll('[data-flag-animation]').forEach(figure => {
  const image = figure.querySelector('img');
  const toggle = figure.querySelector('[data-flag-toggle]');
  const poster = image.getAttribute('src');
  let wantsMotion = !reduceMotion.matches;
  let visible = false;
  const update = () => {
    const playing = wantsMotion && visible;
    const source = playing ? image.dataset.animatedSrc : poster;
    if (image.getAttribute('src') !== source) image.src = source;
    toggle.textContent = playing ? 'Pause animation' : 'Play animation';
    toggle.setAttribute('aria-pressed', String(playing));
  };
  toggle.hidden = false;
  toggle.addEventListener('click', () => { wantsMotion = !wantsMotion; update(); });
  reduceMotion.addEventListener('change', () => { wantsMotion = !reduceMotion.matches; update(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => { visible = entries[0].isIntersecting; update(); }, { threshold: 0.1 }).observe(figure);
  } else { visible = true; update(); }
});


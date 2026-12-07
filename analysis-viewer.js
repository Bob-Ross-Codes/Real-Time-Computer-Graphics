import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';

const root = document.querySelector('#analysis');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const base = 'assets/models/analysis/';
const number = n => Number.isFinite(n) ? (Math.abs(n)<.001 && n!==0 ? n.toExponential(3) : n.toLocaleString('en',{maximumFractionDigits:4})) : '∞';
async function get(name, binary=false) {
  const response=await fetch(base+name,{signal:AbortSignal.timeout(45000)});
  if(!response.ok)throw new Error(`Could not load ${name}`);
  return binary?new Float32Array(await response.arrayBuffer()):response.json();
}
function showSnapshot(panel) {
  panel.querySelector('.analysis-stage').dataset.viewState='error';
  panel.querySelectorAll('button,input').forEach(element=>element.disabled=true);
  if(panel.hasAttribute('data-quality')) {
    panel.querySelectorAll('[data-metric]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.metric==='area')));
    panel.querySelector('[data-highlight]').checked=false;
    panel.querySelector('[data-metric-description]').textContent='The saved view shows triangle area.';
    panel.querySelector('[data-metric-summary]').textContent='';
    panel.querySelector('[data-legend-low]').textContent='Small';panel.querySelector('[data-legend-high]').textContent='Large';
  } else {
    panel.querySelector('input[type=range]').value='2';
    panel.querySelector('input[type=range]').setAttribute('aria-valuetext','Still preview: 40 cells per axis');
    panel.querySelector('output').value='40³ grid';
    panel.querySelector('[data-voxel-state]').textContent='Still preview · Reconstructed';
  }
}
function stage(host) {
  const panel=host.closest('.analysis-study');
  let failed=false,resize;
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.setClearColor(0xd0d5c9);
  const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('role','img');
  canvas.setAttribute('aria-label',host.dataset.label);host.append(canvas);
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(38,1,.001,100);
  const controls=new OrbitControls(camera,canvas);controls.enableDamping=false;controls.minDistance=.015;controls.maxDistance=12;
  const dispose=()=>{
    resize?.disconnect();controls.dispose();
    scene.traverse(object=>{object.geometry?.dispose();const materials=object.material?(Array.isArray(object.material)?object.material:[object.material]):[];materials.forEach(material=>material.dispose());});
    renderer.dispose();canvas.remove();
  };
  const fallback=()=>{
    if(failed)return;failed=true;host.dataset.viewState='error';
    showSnapshot(panel);
    panel.querySelector('[role=status]').textContent=panel.hasAttribute('data-quality')?'Showing a still image of the triangle-area heatmap. Reload to try the interactive view again.':'Showing a still image of the reconstructed 40³ voxel grid. Reload to try the interactive view again.';
    host.dispatchEvent(new Event('viewerfallback'));dispose();
  };
  const render=()=>{if(failed)return;try{renderer.render(scene,camera);}catch(error){console.warn('Analysis rendering unavailable:',error);fallback();}};
  const reset=()=>{camera.position.set(2.5,1.1,3.8);controls.target.set(0,0,0);controls.update();render();};
  controls.addEventListener('change',render);
  resize=new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h||failed)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();render();});resize.observe(host);
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();fallback();});
  canvas.addEventListener('keydown',e=>{
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) {
      e.preventDefault();const offset=camera.position.clone().sub(controls.target), spherical=new THREE.Spherical().setFromVector3(offset);
      spherical.theta+=(e.key==='ArrowLeft'?.12:e.key==='ArrowRight'?-.12:0);
      spherical.phi=THREE.MathUtils.clamp(spherical.phi+(e.key==='ArrowUp'?-.12:e.key==='ArrowDown'?.12:0),.02,Math.PI-.02);
      camera.position.copy(controls.target).add(new THREE.Vector3().setFromSpherical(spherical));controls.update();
    }
    if(['+','=','-','Home'].includes(e.key)){e.preventDefault();if(e.key==='Home')reset();else{camera.position.sub(controls.target).multiplyScalar(e.key==='-'?1.2:.8).add(controls.target);controls.update();}}
  });
  const ready=()=>{if(failed)return false;host.dataset.viewState='ready';return true;};
  reset();return {renderer,scene,camera,controls,canvas,render,reset,ready,fallback};
}

async function quality() {
  const panel=root.querySelector('[data-quality]'),status=panel.querySelector('[role=status]');
  let view;
  status.textContent='Showing a still image while the mesh analysis loads.';
  try {
    const [positions,values,meta]=await Promise.all([get('positions.bin',true),get('metrics.bin',true),get('metadata.json')]);
    view=stage(panel.querySelector('.analysis-stage'));
    const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
    const colors=new Float32Array(positions.length);geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
    geometry.computeBoundingSphere();
    const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));view.scene.add(mesh);
    let metric=0;
    const ramp=[new THREE.Color('#285e75'),new THREE.Color('#f0d483'),new THREE.Color('#c64e36')];
    const instructions=[
      'Area = ½ |(B − A) × (C − A)|. Colours use a logarithmic scale from the 1st to 99th percentile. Both tails are flagged for inspection; size alone is not a defect.',
      'Normalised longest-edge / shortest-altitude ratio. An equilateral triangle is 1; larger values indicate elongated or nearly collapsed triangles. Ratios above 5 are flagged.',
      'The smallest of the triangle’s three interior angles. Angles below 10° are flagged; 60° is equilateral.'
    ];
    const thresholds=[v=>v<=meta.stats[0].p01||v>=meta.stats[0].p99,v=>v>5,v=>v<10];
    function update() {
      const s=meta.stats[metric],only=panel.querySelector('[data-highlight]').checked;
      const color=new THREE.Color();let flagged=0;
      for(let i=0;i<meta.count;i++) {
        const value=values[i*3+metric],flag=thresholds[metric](value);
        if(flag)flagged++;
        let t=metric===0?(Math.log(Math.max(value,1e-30))-Math.log(s.p01))/(Math.log(s.p99)-Math.log(s.p01)):metric===1?(value-1)/9:1-value/60;
        t=THREE.MathUtils.clamp(t,0,1);
        if(only&&!flag)color.set('#aab2ab');else color.copy(t<.5?ramp[0]:ramp[1]).lerp(t<.5?ramp[1]:ramp[2],t<.5?t*2:(t-.5)*2);
        for(let vertex=0;vertex<3;vertex++)color.toArray(colors,i*9+vertex*3);
      }
      geometry.attributes.color.needsUpdate=true;
      panel.querySelector('[data-metric-description]').textContent=instructions[metric];
      panel.querySelector('[data-metric-summary]').textContent=`${meta.count.toLocaleString('en')} triangles · ${flagged.toLocaleString('en')} flagged · Median ${number(s.median)}${metric===0?' units²':metric===2?'°':''}`;
      panel.querySelector('[data-legend-low]').textContent=metric===0?`${number(s.p01)} units²`:metric===1?'1 · equilateral':'60° · equilateral';
      panel.querySelector('[data-legend-high]').textContent=metric===0?`${number(s.p99)} units²`:metric===1?'10+ · elongated':'0° · collapsed';
      view.render();
    }
    panel.querySelectorAll('[data-metric]').forEach((button,index)=>button.addEventListener('click',()=>{metric=index;panel.querySelectorAll('[data-metric]').forEach((b,j)=>b.setAttribute('aria-pressed',String(j===index)));update();}));
    panel.querySelector('[data-highlight]').addEventListener('change',update);
    panel.querySelectorAll('[data-metric], [data-highlight]').forEach(e=>e.disabled=false);
    update();if(view.ready())status.textContent='Drag to orbit · Scroll to zoom';
  } catch(error) {view?.fallback();showSnapshot(panel);status.textContent='Showing a still image of the triangle-area heatmap. Reload to try the interactive view again.';console.warn('Mesh analysis unavailable:',error);}
}

async function voxels() {
  const panel=root.querySelector('[data-voxels]'),status=panel.querySelector('[role=status]');
  let view;
  status.textContent='Showing a still image while the voxel view loads.';
  try {
    const levels=await Promise.all([16,24,40,64,96].map(n=>get(`voxels-${n}.json`)));
    view=stage(panel.querySelector('.analysis-stage'));view.camera.position.set(2.8,1.4,4.4);view.controls.update();
    view.scene.add(new THREE.HemisphereLight(0xffffff,0x647262,2));
    const light=new THREE.DirectionalLight(0xffffff,2.4);light.position.set(3,5,4);view.scene.add(light);
    const uniform={value:0};let mesh,frame=0,amount=0;
    const range=panel.querySelector('input[type=range]');
    function stop(){cancelAnimationFrame(frame);frame=0;}
    panel.querySelector('.analysis-stage').addEventListener('viewerfallback',()=>{stop();panel.querySelector('[data-voxel-state]').textContent='Still preview · Reconstructed';});
    function state(value){amount=value;uniform.value=value;view.render();panel.querySelector('[data-voxel-state]').textContent=value===0?'Reconstructed':value===1?'Exploded':'Animating…';}
    function rebuild() {
      stop();const level=levels[Number(range.value)];
      if(mesh){view.scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();}
      const geometry=new THREE.BoxGeometry(level.cellSize*.9,level.cellSize*.9,level.cellSize*.9);
      const offsets=new Float32Array(level.cells.length*3);
      const material=new THREE.MeshLambertMaterial({color:0xffffff});
      material.onBeforeCompile=shader=>{shader.uniforms.uExplode=uniform;shader.vertexShader='attribute vec3 aScatter; uniform float uExplode;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed += aScatter * uExplode;');};
      mesh=new THREE.InstancedMesh(geometry,material,level.cells.length);mesh.frustumCulled=false;
      const matrix=new THREE.Matrix4(),color=new THREE.Color();
      level.cells.forEach(([x,y,z],i)=>{
        const p=new THREE.Vector3((x+.5)*level.cellSize-1,(y+.5)*level.cellSize-1,(z+.5)*level.cellSize-1);
        matrix.makeTranslation(p.x,p.y,p.z);mesh.setMatrixAt(i,matrix);
        const seed=Math.sin(x*12.9898+y*78.233+z*37.719)*43758.5453,random=seed-Math.floor(seed);
        const direction=p.clone().normalize().multiplyScalar(.65+random*.65);direction.y*=.4;direction.x+=Math.sin(y+z)*.12;direction.z+=Math.cos(x+y)*.12;direction.toArray(offsets,i*3);
        color.set('#365d68').lerp(new THREE.Color('#d7ba78'),(p.y+1)/2);mesh.setColorAt(i,color);
      });
      geometry.setAttribute('aScatter',new THREE.InstancedBufferAttribute(offsets,3));mesh.instanceMatrix.needsUpdate=true;view.scene.add(mesh);
      panel.querySelector('output').value=`${level.resolution}³ grid`;
      range.setAttribute('aria-valuetext',`${level.resolution} cells per axis, ${level.cells.length} occupied surface voxels`);
      state(amount);
    }
    function animate(target,cycle=false) {
      stop();if(motion.matches){state(cycle?0:target);return;}
      const start=performance.now(),from=amount;
      function step(now){const elapsed=now-start;let t;
        if(cycle){if(elapsed<1200){t=elapsed/1200;state(from+(1-from)*(t*t*(3-2*t)));}else if(elapsed<1500)state(1);else{t=Math.min(1,(elapsed-1500)/1200);state(1-t*t*(3-2*t));}if(elapsed<2700)frame=requestAnimationFrame(step);else{frame=0;state(0);}}
        else{t=Math.min(1,elapsed/1200);state(from+(target-from)*(t*t*(3-2*t)));if(t<1)frame=requestAnimationFrame(step);else{frame=0;state(target);}}
      }
      frame=requestAnimationFrame(step);
    }
    range.addEventListener('input',rebuild);
    panel.querySelector('[data-explode]').addEventListener('click',()=>animate(1));
    panel.querySelector('[data-reconstruct]').addEventListener('click',()=>animate(0));
    panel.querySelector('[data-cycle]').addEventListener('click',()=>animate(0,true));
    panel.querySelector('[data-reset-voxels]').addEventListener('click',()=>{stop();state(0);view.reset();});
    const halt=()=>{if(frame){stop();state(amount<.5?0:1);}};
    document.addEventListener('visibilitychange',()=>{if(document.hidden)halt();});
    new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)halt();}).observe(panel);
    motion.addEventListener('change',()=>{if(motion.matches)halt();panel.querySelector('[data-cycle]').disabled=motion.matches||panel.querySelector('.analysis-stage').dataset.viewState!=='ready';});
    panel.querySelectorAll('button,input').forEach(e=>e.disabled=false);panel.querySelector('[data-cycle]').disabled=motion.matches;
    rebuild();if(view.ready())status.textContent='Drag to orbit · Scroll to zoom · Change resolution or explode the surface';
  } catch(error){view?.fallback();showSnapshot(panel);status.textContent='Showing a still image of the reconstructed 40³ voxel grid. Reload to try the interactive view again.';console.warn('Voxel viewer unavailable:',error);}
}

for(const [selector,load] of [['[data-quality]',quality],['[data-voxels]',voxels]]) {
  const panel=root.querySelector(selector);
  const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();load();}},{rootMargin:'200px'});observer.observe(panel);
}

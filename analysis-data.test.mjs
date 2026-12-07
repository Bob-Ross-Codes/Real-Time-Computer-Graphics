import fs from 'node:fs';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { triangleMetrics } from './mesh-metrics.mjs';
const root=new URL('./assets/models/analysis/',import.meta.url);
const meta=JSON.parse(fs.readFileSync(new URL('metadata.json',root)));
const floats=name=>{const b=fs.readFileSync(new URL(name,root));return new Float32Array(b.buffer,b.byteOffset,b.byteLength/4);};
const positions=floats('positions.bin'),metrics=floats('metrics.bin');
assert.equal(positions.length,meta.count*9);assert.equal(metrics.length,meta.count*3);
assert.equal(meta.parts.reduce((sum,p)=>sum+p.count,0),meta.count);
const source=fs.readFileSync(new URL('./assets/models/3Dscanmodel.glb',import.meta.url));
assert.equal(meta.sha256,crypto.createHash('sha256').update(source).digest('hex'));
for(let i=0;i<metrics.length;i+=3){assert(metrics[i]>=0);assert(metrics[i+1]>=.999999);assert(metrics[i+2]>=0&&metrics[i+2]<=60.0001);}
// Recalculate a representative subset from the stored display positions;
// scaling changes area quadratically but does not change shape metrics.
for(let i=0;i<meta.count;i+=997){
  const triangle=[0,1,2].map(j=>Array.from(positions.subarray(i*9+j*3,i*9+j*3+3)));
  const calculated=triangleMetrics(...triangle);calculated[0]/=meta.displayScale**2;
  for(let j=0;j<3;j++)assert(Math.abs(calculated[j]-metrics[i*3+j])<=Math.max(.00001,Math.abs(metrics[i*3+j])*.01));
}
let previous=0;
for(const resolution of [16,24,40,64,96]){
  const grid=JSON.parse(fs.readFileSync(new URL(`voxels-${resolution}.json`,root)));
  const occupied=new Set(grid.cells.map(c=>c.join(',')));
  assert.equal(occupied.size,grid.cells.length);assert(grid.cells.length>previous);previous=grid.cells.length;
  grid.cells.forEach(c=>c.forEach(v=>assert(Number.isInteger(v)&&v>=0&&v<resolution)));
  // Every original surface vertex must fall in an occupied cell, including boundaries.
  for(let i=0;i<positions.length;i+=3){const key=Array.from(positions.subarray(i,i+3),v=>Math.min(resolution-1,Math.max(0,Math.floor((v+1)/grid.cellSize)))).join(',');assert(occupied.has(key),`Uncovered vertex ${i/3} at ${resolution}`);}
}
console.log('PASS: source hash, triangle counts, metric bounds and scale invariance, unique voxels, surface vertex coverage at all five resolutions');

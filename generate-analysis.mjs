import fs from 'node:fs';
import crypto from 'node:crypto';
import assert from 'node:assert/strict';
import { Matrix4, Vector3, Quaternion, Box3, Triangle } from './vendor/three.core.js';
import { triangleMetrics } from './mesh-metrics.mjs';

const root = new URL('./assets/models/analysis/', import.meta.url);
fs.mkdirSync(root, {recursive:true});
const file = fs.readFileSync(new URL('./assets/models/3Dscanmodel.glb', import.meta.url));
assert.equal(file.readUInt32LE(0),0x46546c67);
const jsonLength = file.readUInt32LE(12);
const gltf = JSON.parse(file.subarray(20,20+jsonLength));
const binary = file.subarray(28+jsonLength);
function accessor(index) {
  const a=gltf.accessors[index], view=gltf.bufferViews[a.bufferView];
  assert(!a.sparse && !a.normalized, 'Unsupported accessor');
  const width={SCALAR:1,VEC3:3}[a.type];
  const readers={5126:['readFloatLE',4],5125:['readUInt32LE',4],5123:['readUInt16LE',2],5121:['readUInt8',1]};
  const [read,bytes]=readers[a.componentType];
  const values=[];
  for(let i=0;i<a.count;i++) for(let j=0;j<width;j++) values.push(binary[read]((view.byteOffset||0)+(a.byteOffset||0)+i*(view.byteStride||width*bytes)+j*bytes));
  return values;
}
const positions=[], metrics=[], parts=[];
function visit(index,parent) {
  const node=gltf.nodes[index];
  const local=node.matrix ? new Matrix4().fromArray(node.matrix) : new Matrix4().compose(new Vector3(...(node.translation||[0,0,0])),new Quaternion(...(node.rotation||[0,0,0,1])),new Vector3(...(node.scale||[1,1,1])));
  const matrix=parent.clone().multiply(local);
  if(node.mesh!==undefined) for(const primitive of gltf.meshes[node.mesh].primitives) {
    assert(primitive.mode===undefined||primitive.mode===4,'Triangle mesh required');
    const raw=accessor(primitive.attributes.POSITION);
    const indices=primitive.indices===undefined?Array.from({length:raw.length/3},(_,i)=>i):accessor(primitive.indices);
    const start=metrics.length/3;
    for(let i=0;i<indices.length;i+=3) {
      const vertices=indices.slice(i,i+3).map(n=>new Vector3().fromArray(raw,n*3).applyMatrix4(matrix).toArray());
      positions.push(...vertices.flat()); metrics.push(...triangleMetrics(...vertices));
    }
    parts.push({name:node.name||gltf.meshes[node.mesh].name,start,count:metrics.length/3-start});
  }
  for(const child of node.children||[]) visit(child,matrix);
}
for(const node of gltf.scenes[gltf.scene||0].nodes) visit(node,new Matrix4());
const bounds=new Box3();
for(let i=0;i<positions.length;i+=3) bounds.expandByPoint(new Vector3().fromArray(positions,i));
const centre=bounds.getCenter(new Vector3()), size=bounds.getSize(new Vector3());
const scale=2/Math.max(...size.toArray());
const normalised=new Float32Array(positions.map((v,i)=>(v-centre.getComponent(i%3))*scale));
const count=metrics.length/3;
const stats=[0,1,2].map(channel=>{
  const sorted=metrics.filter((_,i)=>i%3===channel && Number.isFinite(metrics[i])).sort((a,b)=>a-b);
  const q=p=>sorted[Math.floor((sorted.length-1)*p)];
  return {min:q(0),p01:q(.01),p05:q(.05),median:q(.5),p95:q(.95),p99:q(.99),max:q(1)};
});
const metadata={source:'3Dscanmodel.glb',sha256:crypto.createHash('sha256').update(file).digest('hex'),count,parts,sourceBounds:{min:bounds.min.toArray(),max:bounds.max.toArray()},displayScale:scale,stats,degenerate:metrics.filter((v,i)=>i%3===0&&v===0).length};
fs.writeFileSync(new URL('positions.bin',root),Buffer.from(normalised.buffer));
fs.writeFileSync(new URL('metrics.bin',root),Buffer.from(new Float32Array(metrics).buffer));
fs.writeFileSync(new URL('metadata.json',root),JSON.stringify(metadata));
console.log(JSON.stringify({triangles:count,parts,stats,degenerate:metadata.degenerate}));

// Surface voxelisation: a cell is occupied iff its box intersects a triangle.
// No watertightness or solid interior is assumed for the scan.
const triangle=new Triangle(), box=new Box3();
for(const resolution of [16,24,40,64,96]) {
  const cell=2/resolution, occupied=new Set();
  for(let i=0;i<normalised.length;i+=9) {
    triangle.a.fromArray(normalised,i);triangle.b.fromArray(normalised,i+3);triangle.c.fromArray(normalised,i+6);
    const vertices=[triangle.a,triangle.b,triangle.c];
    const low=[0,1,2].map(d=>Math.max(0,Math.floor((Math.min(...vertices.map(v=>v.getComponent(d)))+1)/cell)-1));
    const high=[0,1,2].map(d=>Math.min(resolution-1,Math.floor((Math.max(...vertices.map(v=>v.getComponent(d)))+1)/cell)));
    for(let x=low[0];x<=high[0];x++) for(let y=low[1];y<=high[1];y++) for(let z=low[2];z<=high[2];z++) {
      const key=x+resolution*(y+resolution*z);
      if(occupied.has(key))continue;
      box.min.set(x*cell-1,y*cell-1,z*cell-1);box.max.copy(box.min).addScalar(cell);
      if(box.intersectsTriangle(triangle))occupied.add(key);
    }
  }
  const cells=[...occupied].sort((a,b)=>a-b).map(key=>[key%resolution,Math.floor(key/resolution)%resolution,Math.floor(key/(resolution*resolution))]);
  fs.writeFileSync(new URL(`voxels-${resolution}.json`,root),JSON.stringify({resolution,cellSize:cell,cells}));
  console.log(`Voxel grid ${resolution}: ${cells.length} occupied surface cells`);
}

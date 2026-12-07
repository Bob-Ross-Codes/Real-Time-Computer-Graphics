import { writeFileSync } from 'node:fs';

// Original sample geometry: one indexed cube shared by 27 glTF nodes.
const faces = [
  [[1,0,0], [[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]]],
  [[-1,0,0], [[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]]],
  [[0,1,0], [[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]]],
  [[0,-1,0], [[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]],
  [[0,0,1], [[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]],
  [[0,0,-1], [[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]]]
];
const positions=[], normals=[], indices=[];
faces.forEach(([normal, corners], face) => {
  corners.forEach(corner=>{positions.push(...corner.map(v=>v*.31));normals.push(...normal);});
  indices.push(...[0,1,2,0,2,3].map(i=>face*4+i));
});
const buffers=[new Float32Array(positions),new Float32Array(normals),new Uint16Array(indices)].map(a=>Buffer.from(a.buffer));
const bin=Buffer.concat(buffers);
const nodes=[];
for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++)for(let x=-1;x<=1;x++){
  const mesh=(x===1&&z===1)||(x===-1&&y===0&&z===1)?1:(x===0&&y===1&&z===-1?2:0);
  nodes.push({name:`Cube ${x+2}-${y+2}-${z+2}`,mesh,translation:[x*.76,y*.76,z*.76]});
}
const colors=[[.79,.78,.69,1],[.12,.20,.29,1],[.39,.51,.54,1]];
const gltf={asset:{version:'2.0',generator:'Computer Graphics Visual Notebook — original sample'},scene:0,scenes:[{nodes:nodes.map((_,i)=>i)}],nodes,
  meshes:colors.map((_,i)=>({primitives:[{attributes:{POSITION:0,NORMAL:1},indices:2,material:i}]})),
  materials:colors.map((c,i)=>({name:['Ivory ceramic','Navy ceramic','Slate ceramic'][i],pbrMetallicRoughness:{baseColorFactor:c,metallicFactor:.08,roughnessFactor:.38}})),
  buffers:[{byteLength:bin.length}],
  bufferViews:[{buffer:0,byteOffset:0,byteLength:buffers[0].length,target:34962},{buffer:0,byteOffset:buffers[0].length,byteLength:buffers[1].length,target:34962},{buffer:0,byteOffset:buffers[0].length+buffers[1].length,byteLength:buffers[2].length,target:34963}],
  accessors:[{bufferView:0,componentType:5126,count:24,type:'VEC3',min:[-.31,-.31,-.31],max:[.31,.31,.31]},{bufferView:1,componentType:5126,count:24,type:'VEC3'},{bufferView:2,componentType:5123,count:36,type:'SCALAR',min:[0],max:[23]}]
};
let json=Buffer.from(JSON.stringify(gltf));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
const header=Buffer.alloc(12);header.writeUInt32LE(0x46546c67);header.writeUInt32LE(2,4);header.writeUInt32LE(12+8+json.length+8+bin.length,8);
const chunk=(b,type)=>{const h=Buffer.alloc(8);h.writeUInt32LE(b.length);h.writeUInt32LE(type,4);return Buffer.concat([h,b]);};
writeFileSync(new URL('./assets/models/cube-study.glb',import.meta.url),Buffer.concat([header,chunk(json,0x4e4f534a),chunk(bin,0x004e4942)]));
console.log(`Created cube-study.glb with ${nodes.length} cube nodes.`);

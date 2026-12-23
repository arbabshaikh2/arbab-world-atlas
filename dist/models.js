/* Loader for the locally authored Atlas Blender GLB assets: static, uncompressed glTF 2.0
   triangle geometry, PBR materials, node transforms. No external CDN or requests. */
import * as T from './vendor/three.module.min.js';
const models = new Map();
const names=['car','wheel','lab','library','arena','education','contact','palm','rocks','reactor','console','pedestal'];
const comp={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},size={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
export function decodeModel(buffer){
 const v=new DataView(buffer);if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2)throw Error('Invalid GLB');
 let graph,bin;
 for(let offset=12;offset<buffer.byteLength;){let n=v.getUint32(offset,true),type=v.getUint32(offset+4,true);offset+=8;if(type===0x4e4f534a)graph=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,offset,n)));else if(type===0x004e4942)bin=buffer.slice(offset,offset+n);offset+=n}
 if(!graph||!bin)throw Error('Incomplete GLB data');
 const attr=(i)=>{const a=graph.accessors[i],b=graph.bufferViews[a.bufferView],Ctor=comp[a.componentType],len=size[a.type],offset=(b.byteOffset||0)+(a.byteOffset||0),bytes=Ctor.BYTES_PER_ELEMENT;if(!Ctor||!len||a.sparse)throw Error('Unsupported model attribute');let data;if(b.byteStride&&b.byteStride!==len*bytes){data=new Ctor(a.count*len);for(let j=0;j<a.count;j++)data.set(new Ctor(bin,offset+j*b.byteStride,len),j*len)}else data=new Ctor(bin,offset,a.count*len);return new T.BufferAttribute(data,len,!!a.normalized)};
 const mats=(graph.materials||[]).map(m=>{const p=m.pbrMetallicRoughness||{},c=p.baseColorFactor||[1,1,1,1],e=m.emissiveFactor||[0,0,0];const material=new T.MeshStandardMaterial({name:m.name,color:new T.Color(c[0],c[1],c[2]),metalness:p.metallicFactor??1,roughness:p.roughnessFactor??1,emissive:new T.Color(...e),emissiveIntensity:m.extensions?.KHR_materials_emissive_strength?.emissiveStrength??1,side:m.doubleSided?T.DoubleSide:T.FrontSide,transparent:m.alphaMode==='BLEND',opacity:c[3]});return material});
 const meshDefs=(graph.meshes||[]).map(mesh=>mesh.primitives.map(p=>{if(p.mode!==undefined&&p.mode!==4)throw Error('Nontriangle GLB');let g=new T.BufferGeometry();for(const [sym,key] of Object.entries({POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv',COLOR_0:'color'})){if(p.attributes[sym]!==undefined)g.setAttribute(key,attr(p.attributes[sym]))}if(p.indices!==undefined)g.setIndex(attr(p.indices));if(!g.attributes.normal)g.computeVertexNormals();g.computeBoundingSphere();return {g,m:mats[p.material]||new T.MeshStandardMaterial()}}));
 const nodes=graph.nodes.map(n=>{let o=new T.Group();o.name=n.name||'';if(n.matrix){o.matrix.fromArray(n.matrix);o.matrix.decompose(o.position,o.quaternion,o.scale)}else{if(n.translation)o.position.fromArray(n.translation);if(n.rotation)o.quaternion.fromArray(n.rotation);if(n.scale)o.scale.fromArray(n.scale)}if(n.mesh!==undefined)for(let {g,m} of meshDefs[n.mesh]){let mesh=new T.Mesh(g,m);mesh.castShadow=true;mesh.receiveShadow=true;o.add(mesh)}return o});
 graph.nodes.forEach((n,i)=>{for(let child of n.children||[])nodes[i].add(nodes[child])});const root=new T.Group();for(let i of graph.scenes[graph.scene||0].nodes||[])root.add(nodes[i]);root.updateMatrixWorld(true);return root;
}
export async function loadModels(onProgress=()=>{},load=async name=>{let response=await fetch('./models/'+name+'.glb');if(!response.ok)throw Error('Model download failed: '+name);return response.arrayBuffer()}){
 let count=0;await Promise.all(names.map(async n=>{let model=decodeModel(await load(n));models.set(n,model);onProgress(++count,n)}));return count;
}
export function model(name,parent){let source=models.get(name);if(!source)return null;let clone=source.clone(true);clone.name='Blender GLB: '+name;parent.add(clone);return clone}
export function loadedModels(){return [...models.keys()]}

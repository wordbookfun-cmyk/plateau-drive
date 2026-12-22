import * as T from 'three'
import {GLTFLoader} from '/plateau-drive/three/examples/jsm/loaders/GLTFLoader.js'

// Catalogue is split into source props in Blender. On import, each material
// batch becomes one instanced draw per room, not one draw per item on a shelf.
const compose=new T.Matrix4(),calc=new T.Matrix4(),o=new T.Object3D()
export function hydrateResortAssets(rooms){
 return new GLTFLoader().loadAsync('/plateau-drive/assets/resort-shop.glb').then(({scene})=>{
  scene.updateMatrixWorld(true)
  const byName=new Map(scene.children.map(p=>[p.name,p]))
  let placements=0,instances=0,triangles=0
  for(const room of rooms){
   const byPart=new Map()
   for(const d of room.models){
    const p=byName.get(d.name)
    if(!p)throw Error('Missing authored resort prop '+d.name)
    placements++
    const [x,z]=room.f.at(d.u,d.v)
    o.position.set(x,d.y,z);o.rotation.set(0,room.f.angle+d.turn,0);o.scale.setScalar(d.scale);o.updateMatrix()
    const parentInverse=compose.copy(p.matrixWorld).invert()
    p.traverse(mesh=>{
     if(!mesh.isMesh||Array.isArray(mesh.material))return
     const key=mesh.geometry.id+':'+mesh.material.id
     if(!byPart.has(key))byPart.set(key,{source:mesh,m:[]})
     const relative=calc.multiplyMatrices(parentInverse,mesh.matrixWorld)
     byPart.get(key).m.push(new T.Matrix4().multiplyMatrices(o.matrix,relative))
    })
   }
   for(const {source,m} of byPart.values()){
    const obj=new T.InstancedMesh(source.geometry,source.material,m.length);obj.name='Blender · '+source.name
    m.forEach((x,i)=>obj.setMatrixAt(i,x));obj.computeBoundingSphere()
    // All props are lit by the existing game environment, no additional point lights.
    obj.receiveShadow=true;obj.castShadow=false;room.interior.add(obj)
    instances+=m.length;triangles+=m.length*(source.geometry.index?.count??source.geometry.getAttribute('position').count)/3
   }
  }
  return {placements,instances,triangles,models:byName.size}
 })
}


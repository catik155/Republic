import * as THREE from 'three';

export function countFrustumVisibleMeshes(root,camera){
 if(!root||!camera)return 0;
 root.updateMatrixWorld?.(true);
 camera.updateMatrixWorld?.(true);
 const viewProjection=new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
 const frustum=new THREE.Frustum().setFromProjectionMatrix(viewProjection);
 let count=0;
 root.traverse?.(object=>{
  if(!object.isMesh||!object.geometry?.attributes?.position||object.geometry.attributes.position.count<1)return;
  let parent=object;
  while(parent){if(parent.visible===false)return;parent=parent.parent}
  if(object.layers&&!object.layers.test(camera.layers))return;
  const materials=Array.isArray(object.material)?object.material:[object.material];
  if(!materials.some(material=>material&&material.visible!==false))return;
  // Three.js skips frustum testing when frustumCulled is false.
  if(object.frustumCulled===false){count++;return}
  if(!object.geometry.boundingSphere)object.geometry.computeBoundingSphere();
  if(!object.geometry.boundingSphere)return;
  const sphere=object.geometry.boundingSphere.clone().applyMatrix4(object.matrixWorld);
  if(frustum.intersectsSphere(sphere))count++;
 });
 return count;
}

import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { countFrustumVisibleMeshes } from './map-frustum-visibility.js';

function setup(){
 const scene=new THREE.Scene();
 const camera=new THREE.PerspectiveCamera(50,1,.1,100);
 camera.position.set(0,0,10);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);
 return{scene,camera,geometry:new THREE.BoxGeometry(1,1,1),material:new THREE.MeshBasicMaterial()};
}

test('counts only renderable meshes inside the active camera frustum',()=>{
 const {scene,camera,geometry,material}=setup();
 scene.add(new THREE.Mesh(geometry,material));
 const outside=new THREE.Mesh(geometry,material);outside.position.set(100,0,0);scene.add(outside);
 assert.equal(countFrustumVisibleMeshes(scene,camera),1);
 outside.visible=false;
 assert.equal(countFrustumVisibleMeshes(scene,camera),1);
});

test('hidden ancestor excludes its mesh from the camera-frustum count',()=>{
 const {scene,camera,geometry,material}=setup();
 const group=new THREE.Group();group.visible=false;scene.add(group);
 group.add(new THREE.Mesh(geometry,material));
 assert.equal(countFrustumVisibleMeshes(scene,camera),0);
});

test('camera layers exclude meshes the renderer cannot draw',()=>{
 const {scene,camera,geometry,material}=setup();
 const mesh=new THREE.Mesh(geometry,material);mesh.layers.set(1);scene.add(mesh);
 assert.equal(countFrustumVisibleMeshes(scene,camera),0);
 camera.layers.enable(1);
 assert.equal(countFrustumVisibleMeshes(scene,camera),1);
});

test('objects with frustumCulled disabled remain eligible outside the frustum',()=>{
 const {scene,camera,geometry,material}=setup();
 const mesh=new THREE.Mesh(geometry,material);mesh.position.set(100,0,0);mesh.frustumCulled=false;scene.add(mesh);
 assert.equal(countFrustumVisibleMeshes(scene,camera),1);
});

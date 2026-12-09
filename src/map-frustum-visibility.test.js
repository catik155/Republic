import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { countFrustumVisibleMeshes } from './map-frustum-visibility.js';

test('counts only renderable meshes inside the active camera frustum',()=>{
 const scene=new THREE.Scene();
 const camera=new THREE.PerspectiveCamera(50,1,.1,100);
 camera.position.set(0,0,10);camera.lookAt(0,0,0);
 const geometry=new THREE.BoxGeometry(1,1,1);
 const material=new THREE.MeshBasicMaterial();
 const visible=new THREE.Mesh(geometry,material);scene.add(visible);
 const outside=new THREE.Mesh(geometry,material);outside.position.set(100,0,0);scene.add(outside);
 assert.equal(countFrustumVisibleMeshes(scene,camera),1);
 outside.visible=false;
 assert.equal(countFrustumVisibleMeshes(scene,camera),1);
});

test('hidden ancestor excludes its mesh from the camera-frustum count',()=>{
 const scene=new THREE.Scene();
 const camera=new THREE.PerspectiveCamera(50,1,.1,100);camera.position.z=10;camera.lookAt(0,0,0);
 const group=new THREE.Group();group.visible=false;scene.add(group);
 group.add(new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial()));
 assert.equal(countFrustumVisibleMeshes(scene,camera),0);
});

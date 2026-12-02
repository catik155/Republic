import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveMapCameraPose } from './map-camera-framing.js';

test('camera pose is finite and frames the city in a landscape viewport', () => {
  const pose = resolveMapCameraPose({ width: 1280, height: 720 });
  assert.ok(Number.isFinite(pose.x) && Number.isFinite(pose.y) && Number.isFinite(pose.z));
  assert.ok(pose.distance > 60 && pose.distance <= 520);
});

test('narrow portrait view moves the camera back far enough to retain the city width', () => {
  const landscape = resolveMapCameraPose({ width: 1280, height: 720 });
  const portrait = resolveMapCameraPose({ width: 390, height: 844 });
  assert.ok(portrait.distance > landscape.distance);
  assert.ok(portrait.distance < 520);
});

test('larger city footprints and taller buildings require a greater camera distance', () => {
  const base = resolveMapCameraPose({ width: 1280, height: 720 });
  const wider = resolveMapCameraPose({ width: 1280, height: 720, footprintWidth: 120, footprintDepth: 120 });
  const taller = resolveMapCameraPose({ width: 1280, height: 720, buildingHeight: 36 });
  assert.ok(wider.distance > base.distance);
  assert.ok(taller.distance > base.distance);
});

test('invalid viewport dimensions fall back to a finite safe pose', () => {
  const pose = resolveMapCameraPose({ width: NaN, height: 0 });
  assert.ok(Object.values(pose).every(Number.isFinite));
  assert.ok(pose.distance >= 60);
});

test('camera direction is preserved while the distance changes', () => {
  const pose = resolveMapCameraPose({ width: 390, height: 844 });
  assert.ok(Math.abs(pose.x / pose.y - 54 / 66) < 1e-10);
  assert.ok(Math.abs(pose.z / pose.y - 68 / 66) < 1e-10);
});

test('camera distance respects configured bounds', () => {
  const near = resolveMapCameraPose({ width: 1280, height: 720, minDistance: 180 });
  const far = resolveMapCameraPose({ width: 320, height: 900, maxDistance: 200 });
  assert.equal(near.distance, 180);
  assert.equal(far.distance, 200);
});

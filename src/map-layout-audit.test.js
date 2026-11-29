import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeCityLayoutIssues } from './map-layout-audit.js';

test('building overlap metric counts only pairwise building collisions',()=>{
 const issues=['building:2/5','building:1/3','building-road:8','building-hq:4','building-park:7'];
 assert.deepEqual(summarizeCityLayoutIssues(issues),{
  buildingOverlaps:2,roadConflicts:1,landmarkConflicts:2,decorationConflicts:0
 });
});

test('road, landmark and decoration conflicts are grouped separately',()=>{
 const issues=['building-road:0','hq-road:2','building-government:1','hq-government:0','hq-hq:1/3','park-fixture-building:2','lamp-park:5','lamp-lamp:1/2'];
 assert.deepEqual(summarizeCityLayoutIssues(issues),{
  buildingOverlaps:0,roadConflicts:2,landmarkConflicts:3,decorationConflicts:3
 });
});

test('empty or non-array input returns zero counts',()=>{
 assert.deepEqual(summarizeCityLayoutIssues(),{
  buildingOverlaps:0,roadConflicts:0,landmarkConflicts:0,decorationConflicts:0
 });
 assert.deepEqual(summarizeCityLayoutIssues(null),{
  buildingOverlaps:0,roadConflicts:0,landmarkConflicts:0,decorationConflicts:0
 });
});

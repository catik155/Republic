import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateMapRenderHealth, formatMapRenderFailure, formatMapDiagnosticSummary, countVisibleRenderableMeshes, MAP_EMPTY_RENDER_FRAME_LIMIT } from './map-render-health.js';

test('lost WebGL context immediately requests fallback',()=>{
 assert.deepEqual(evaluateMapRenderHealth({width:800,height:600,drawCalls:12,zeroDrawFrames:0,contextLost:true}),{healthy:false,reason:'WebGL-контекст потерян'});
});

test('zero-size canvas requests fallback',()=>{
 assert.equal(evaluateMapRenderHealth({width:0,height:600,drawCalls:10,zeroDrawFrames:0}).healthy,false);
});

test('scene with no visible meshes requests fallback immediately',()=>{
 assert.deepEqual(evaluateMapRenderHealth({width:800,height:600,drawCalls:4,zeroDrawFrames:0,visibleMeshes:0}),{healthy:false,reason:'В 3D-сцене нет видимых объектов'});
});

test('camera with no objects in its frustum requests fallback after 90 frames',()=>{
 const input={width:800,height:600,drawCalls:24,zeroDrawFrames:0,frustumMeshes:0,zeroFrustumFrames:MAP_EMPTY_RENDER_FRAME_LIMIT-1};
 assert.equal(evaluateMapRenderHealth(input).healthy,true);
 assert.deepEqual(evaluateMapRenderHealth({...input,zeroFrustumFrames:MAP_EMPTY_RENDER_FRAME_LIMIT}),{healthy:false,reason:'Камера не видит ни одного объекта сцены в течение 90 кадров'});
});

test('empty render loop requests fallback after the frame threshold, not before',()=>{
 const input={width:800,height:600,drawCalls:0,zeroDrawFrames:MAP_EMPTY_RENDER_FRAME_LIMIT-1};
 assert.equal(evaluateMapRenderHealth(input).healthy,true);
 assert.equal(evaluateMapRenderHealth({...input,zeroDrawFrames:MAP_EMPTY_RENDER_FRAME_LIMIT}).healthy,false);
});

test('healthy scene draw calls keep the 3D map active',()=>{
 assert.deepEqual(evaluateMapRenderHealth({width:800,height:600,drawCalls:24,zeroDrawFrames:0}),{healthy:true,reason:''});
});

test('fallback diagnostic message handles empty and whitespace-only reasons',()=>{
 assert.equal(formatMapRenderFailure(''),'Неизвестная ошибка');
 assert.equal(formatMapRenderFailure('  \n\t  '),'Неизвестная ошибка');
});

test('fallback diagnostic message is normalized and capped',()=>{
 assert.equal(formatMapRenderFailure(' WebGL   failed \n context '),'WebGL failed context');
 const long='x'.repeat(200);
 const result=formatMapRenderFailure(long);
 assert.equal(result.length,120);
 assert.ok(result.endsWith('…'));
});

test('diagnostic summary reports 3D render and city audit counters',()=>{
 const summary=formatMapDiagnosticSummary({mode:'3d',canvasWidth:1280,canvasHeight:720,lastRenderCalls:18,zeroDrawFrames:0},{buildings:96,parks:3,partyHQs:5,streetLamps:32,issues:['building:1/2','building-road:4'],buildingOverlaps:1,roadConflicts:1,landmarkConflicts:0,decorationConflicts:0});
 assert.match(summary,/Режим: 3D/);
 assert.match(summary,/Холст: 1280 × 720 px/);
 assert.match(summary,/Вызовы отрисовки: 18/);
 assert.match(summary,/96 зданий · 3 парков · 5 штабов · 32 фонарей/);
 assert.match(summary,/Конфликты: 2 · здания 1 · дороги 1/);
});

test('diagnostic summary exposes scene geometry and camera framing',()=>{
 const summary=formatMapDiagnosticSummary({mode:'3d',sceneChildren:4,cityChildren:120,visibleMeshes:118,cameraDistance:142,cameraTarget:'0.0, 0.0, 0.0'});
 assert.match(summary,/Сцена: 4 узлов · 120 объектов города · 118 видимых мешей/);
 assert.match(summary,/Камера: дистанция 142 · цель 0\.0, 0\.0, 0\.0/);
});

test('diagnostic summary includes fallback reason and safely handles missing audit',()=>{
 const summary=formatMapDiagnosticSummary({mode:'2d-fallback',canvasWidth:640,canvasHeight:320,lastRenderCalls:0,zeroDrawFrames:90,fallbackReason:'WebGL lost context'});
 assert.match(summary,/Резервная 2D/);
 assert.match(summary,/Аудит объектов: ещё не выполнен/);
 assert.match(summary,/Причина переключения: WebGL lost context/);
});

test('diagnostic summary is safe for empty or malformed values',()=>{
 const summary=formatMapDiagnosticSummary({mode:'unexpected',canvasWidth:NaN,canvasHeight:-1,lastRenderCalls:NaN,zeroDrawFrames:-3},{});
 assert.match(summary,/Режим: Неизвестно/);
 assert.match(summary,/Холст: 0 × 0 px/);
 assert.match(summary,/Вызовы отрисовки: 0/);
 assert.match(summary,/Конфликты: 0/);
});

test('renderable mesh counter excludes meshes hidden by an ancestor',()=>{
 const mesh={isMesh:true,visible:true,geometry:{attributes:{position:{count:24}}},material:{visible:true},parent:null};
 const hiddenParent={visible:false,parent:null};
 mesh.parent=hiddenParent;
 const root={traverse(visitor){visitor(mesh);visitor(hiddenParent)}};
 assert.equal(countVisibleRenderableMeshes(root),0);
});

test('renderable mesh counter ignores empty geometry and invisible materials',()=>{
 const visible={isMesh:true,visible:true,geometry:{attributes:{position:{count:24}}},material:{visible:true},parent:null};
 const empty={...visible,geometry:{attributes:{position:{count:0}}}};
 const hiddenMaterial={...visible,material:{visible:false}};
 const root={traverse(visitor){[visible,empty,hiddenMaterial].forEach(visitor)}};
 assert.equal(countVisibleRenderableMeshes(root),1);
});

test('WebGL render errors request fallback with a readable diagnostic',()=>{
 const result=evaluateMapRenderHealth({width:800,height:600,drawCalls:12,zeroDrawFrames:0,webglError:'INVALID_OPERATION'});
 assert.deepEqual(result,{healthy:false,reason:'Ошибка WebGL: INVALID_OPERATION'});
});

test('a clean WebGL frame keeps the map active',()=>{
 assert.deepEqual(evaluateMapRenderHealth({width:800,height:600,drawCalls:12,zeroDrawFrames:0,webglError:null}),{healthy:true,reason:''});
});

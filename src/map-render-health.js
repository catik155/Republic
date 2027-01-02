export const MAP_EMPTY_RENDER_FRAME_LIMIT=90;

// Count meshes that can actually participate in rendering, not merely objects
// whose own visible flag is true (an invisible parent hides its whole subtree).
export function countVisibleRenderableMeshes(root){
 let count=0;
 root?.traverse?.(object=>{
  if(!object.isMesh||!object.geometry?.attributes?.position||object.geometry.attributes.position.count<1)return;
  let current=object;
  while(current){
   if(current.visible===false)return;
   current=current.parent;
  }
  const materials=Array.isArray(object.material)?object.material:[object.material];
  if(materials.length&&materials.some(material=>material&&material.visible!==false))count++;
 });
 return count;
}

export function evaluateMapRenderHealth({width,height,drawCalls,zeroDrawFrames,zeroFrustumFrames,frustumMeshes,visibleMeshes,contextLost=false,webglError=null}={}){
 if(contextLost)return{healthy:false,reason:'WebGL-контекст потерян'};
 if(webglError)return{healthy:false,reason:`Ошибка WebGL: ${formatMapRenderFailure(webglError)}`};
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<1||height<1)return{healthy:false,reason:'Холст карты имеет нулевой размер'};
 if(!Number.isFinite(drawCalls)||drawCalls<0)return{healthy:false,reason:'Некорректное число вызовов рендеринга'};
 if(Number.isFinite(visibleMeshes)&&visibleMeshes<1)return{healthy:false,reason:'В 3D-сцене нет видимых объектов'};
 if(Number.isFinite(frustumMeshes)&&frustumMeshes<1&&zeroFrustumFrames>=MAP_EMPTY_RENDER_FRAME_LIMIT)return{healthy:false,reason:'Камера не видит ни одного объекта сцены в течение 90 кадров'};
 if(drawCalls===0&&zeroDrawFrames>=MAP_EMPTY_RENDER_FRAME_LIMIT)return{healthy:false,reason:'3D-сцена не отрисовывает объекты в течение 90 кадров'};
 return{healthy:true,reason:''};
}

export function formatMapRenderFailure(reason=''){
 const message=String(reason??'').replace(/\s+/g,' ').trim();
 if(!message)return'Неизвестная ошибка';
 return message.length>120?message.slice(0,119)+'…':message;
}

export function formatMapDiagnosticSummary(diagnostics={},audit=null){
 const count=value=>Number.isFinite(value)?Math.max(0,Math.round(value)):0;
 const mode=diagnostics.mode==='3d'?'3D':diagnostics.mode==='2d-fallback'?'Резервная 2D':'Неизвестно';
 const lines=[
  `Режим: ${mode}`,
  `Холст: ${count(diagnostics.canvasWidth)} × ${count(diagnostics.canvasHeight)} px`,
  `Вызовы отрисовки: ${count(diagnostics.lastRenderCalls)}`,
  `Пустых кадров подряд: ${count(diagnostics.zeroDrawFrames)}`
 ];
 if(Number.isFinite(diagnostics.sceneChildren))lines.push(`Сцена: ${count(diagnostics.sceneChildren)} узлов · ${count(diagnostics.cityChildren)} объектов города · ${count(diagnostics.visibleMeshes)} видимых мешей`);
 if(Number.isFinite(diagnostics.cameraDistance))lines.push(`Камера: дистанция ${count(diagnostics.cameraDistance)} · цель ${formatMapRenderFailure(diagnostics.cameraTarget??'не задана')}`);
 if(Number.isFinite(diagnostics.frustumMeshes))lines.push(`В поле зрения камеры: ${count(diagnostics.frustumMeshes)} мешей`);
 if(audit&&typeof audit==='object'){
  const issues=Array.isArray(audit.issues)?audit.issues.length:0;
  lines.push(`Объекты: ${count(audit.buildings)} зданий · ${count(audit.parks)} парков · ${count(audit.partyHQs)} штабов · ${count(audit.streetLamps)} фонарей`);
  lines.push(`Конфликты: ${issues} · здания ${count(audit.buildingOverlaps)} · дороги ${count(audit.roadConflicts)} · объекты ${count(audit.landmarkConflicts)} · декор ${count(audit.decorationConflicts)}`);
 }else lines.push('Аудит объектов: ещё не выполнен');
 const reason=String(diagnostics.fallbackReason??'').trim();
 if(reason)lines.push(`Причина переключения: ${formatMapRenderFailure(reason)}`);
 return lines.join('\n');
}

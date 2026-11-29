export function summarizeCityLayoutIssues(issues=[]){
 const list=Array.isArray(issues)?issues:[];
 const count=prefix=>list.filter(issue=>typeof issue==='string'&&issue.startsWith(prefix)).length;
 return{
  buildingOverlaps:list.filter(issue=>typeof issue==='string'&&/^building:\d+\/\d+$/.test(issue)).length,
  roadConflicts:count('building-road:')+count('hq-road:'),
  landmarkConflicts:count('building-hq:')+count('building-park:')+count('hq-park:')+count('building-government:')+count('hq-government:')+count('hq-hq:'),
  decorationConflicts:count('park-fixture-')+count('lamp-')
 };
}

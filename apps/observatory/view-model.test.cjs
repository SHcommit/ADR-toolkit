const {test}=require('node:test');
const assert=require('node:assert/strict');
test('reading sections hide frontmatter, preserve source positions and fenced headings',async()=>{
  const {readingSections}=await import('./view-model.mjs');
  const body='---\nid: ADR-0001\n---\n# 선택 이유\n근거\n```md\n# literal code\n```\n## 결과\n비용';
  const result=readingSections(body);
  assert.deepEqual(result.map(s=>[s.heading,s.line]),[['선택 이유',4],['결과',9]]);
  assert.ok(result[0].text.includes('# literal code'));
  assert.ok(!result.some(s=>s.text.includes('ADR-0001')));
  assert.equal(readingSections('No headings')[0].text,'No headings');
});
test('search is independent of lazy body loading and combines filters',async()=>{
  const {filterRecords}=await import('./view-model.mjs');
  const records=[{id:'A',title:'Payments',path:'api/a.md',folder:'api',status:'accepted'}];
  assert.equal(filterRecords(records,{query:'secret'}).length,0);
  records[0].body='secret';
  assert.equal(filterRecords(records,{query:'secret'}).length,0);
  assert.equal(filterRecords(records,{query:' PAYMENTS ',status:'accepted',folder:'api'}).length,1);
  assert.equal(filterRecords(records,{query:'Payments',status:'proposed'}).length,0);
});
test('direct connections preserve direction, group targets, exclude second hops and ambiguous IDs',async()=>{
  const {directConnections}=await import('./view-model.mjs');
  const records=['A','B','C','D','D'].map(id=>({id,title:`Decision ${id}`}));
  const edges=[{source:'A',target:'B',type:'related'},{source:'B',target:'A',type:'supersedes'},
    {source:'B',target:'C',type:'related'},{source:'A',target:'D',type:'related'},
    {source:'A',target:'missing',type:'related'}];
  const result=directConnections(records,edges,'A');
  assert.equal(result.length,1);
  assert.equal(result[0].record.id,'B');
  assert.deepEqual([...result[0].labels],['→ related','← supersedes']);
  assert.deepEqual(directConnections(records,edges,'D'),[]);
});
test('project open prioritizes active decisions and keeps other Markdown available',async()=>{
  const {prioritizeDecisions}=await import('./view-model.mjs');
  const docs=[{path:'AGENTS.md'},{path:'docs/decisions/README.md'},
    {path:'docs/decisions/0001-old.md',status:'superseded'},
    {path:'docs\\decisions\\0002-api.md',status:'accepted'}];
  assert.deepEqual(prioritizeDecisions(docs),[docs[3],docs[2],docs[1],docs[0]]);
  assert.deepEqual(prioritizeDecisions([]),[]);
});
test('atlas distinguishes review dates, history and inferred topics from links',async()=>{
 const {summarize}=await import('./atlas.mjs');
 const records=['accepted','superseded','accepted'].map((status,i)=>({id:String(i),status,path:i+'.md',
  metadata:{date:i===2?'2025-02-30':'2024-01-01'},terms:i<2?['payment','payment']:[]}));
 const result=summarize({records,edges:[{source:'0',target:'1'},{source:'1',target:'0'}]},Date.parse('2026-01-01'));
 assert.deepEqual(result.items.map(x=>x.review),[true,false,false]);
 assert.equal(result.items[1].historical,true);
 assert.equal(result.items[0].links.size,1);
 assert.equal(result.shared[0][1].length,2);
 assert.equal(result.items[2].links.size,0);
});

test('activity counts distinct paths per local calendar bucket across year boundaries',async()=>{
  const {activityBins}=await import('./atlas.mjs');
  const end=Date.UTC(2026,0,5),day=86400000;
  const events=[0,0,7,29,30,-1].map(offset=>({date:end-offset*day,item:'a'}));
  events.push({date:end,item:'b'});
  const daily=activityBins(events,end,0).bins;
  assert.equal(daily.length,30);
  assert.equal(daily[0].size,1);
  assert.equal(daily[29].size,2);
  const weekdays=activityBins(events,end,1).bins;
  assert.deepEqual(weekdays.map(b=>b.size),[2,0,0,0,0,0,1]);
  const months=activityBins(events,end,2).bins;
  assert.deepEqual(months.map(b=>b.size),[0,0,0,0,0,0,0,0,0,0,1,2]);
});

test('declared topics survive singleton and common-word filtering',async()=>{
  const {summarize}=await import('./atlas.mjs');
  const records=[['Payments'],[],[]].map((tags,i)=>({path:i+'.md',id:String(i),status:'accepted',metadata:{tags},terms:['payments','retry']}));
  const {shared}=summarize({records,edges:[]});
  assert.deepEqual(shared.map(([name,items])=>[name,items.length]),[['payments',1],['retry',2]]);
});

test('map separates shared membership from explicit cross-module edges',async()=>{
  const {clusterEdges}=await import('./decision-map.mjs');
  const a={links:new Set()},b={links:new Set()},c={links:new Set()};
  a.links.add(c);c.links.add(a);
  assert.deepEqual(clusterEdges([['one',[a,b]],['two',[b,c]]],false),[{i:0,j:1,count:1}]);
  assert.deepEqual(clusterEdges([['one',[a]],['two',[b]],['three',[c]]],true),[{i:0,j:2,count:1}]);
});

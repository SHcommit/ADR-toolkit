// Pure navigation model: opening a document must never change search results.
export function filterRecords(records, {query = '', status = 'All statuses', folder = 'All directories'} = {}) {
  const q = query.trim().toLocaleLowerCase();
  return records.filter(r => `${r.title} ${r.path}`.toLocaleLowerCase().includes(q)
    && (status === 'All statuses' || r.status === status)
    && (folder === 'All directories' || r.folder === folder));
}

export function directConnections(records, edges, selectedId) {
  const byId = new Map(), duplicates = new Set();
  for (const record of records) {
    if (byId.has(record.id)) duplicates.add(record.id);
    byId.set(record.id, record);
  }
  if (!byId.has(selectedId) || duplicates.has(selectedId)) return [];
  const groups = new Map();
  for (const edge of edges) {
    if (edge.source !== selectedId && edge.target !== selectedId) continue;
    const other = edge.source === selectedId ? edge.target : edge.source;
    if (other === selectedId || duplicates.has(other) || !byId.has(other)) continue;
    if (!groups.has(other)) groups.set(other, {record: byId.get(other), labels: new Set()});
    groups.get(other).labels.add(`${edge.source === selectedId ? '→' : '←'} ${edge.type}`);
  }
  return [...groups.values()].sort((a, b) => a.record.title.localeCompare(b.record.title) || a.record.id.localeCompare(b.record.id));
}

// Plain-text section reader. This is not an HTML/Markdown interpreter: source
// text and line positions are preserved, including fenced code headings.
export function readingSections(body) {
  const lines=body.split(/\r?\n/),sections=[];
  let start=0;
  if(lines[0]==='---') {
    const end=lines.indexOf('---',1);
    if(end!==-1)start=end+1;
  }
  let section={heading:'Document',line:start+1,text:[]},fence=null;
  for(let i=start;i<lines.length;i++) {
    const boundary=lines[i].match(/^\s{0,3}(`{3,}|~{3,})(.*)$/);
    if(boundary) {
      if(!fence)fence=boundary[1];
      else if(boundary[1][0]===fence[0]&&boundary[1].length>=fence.length&&!boundary[2].trim())fence=null;
    }
    const heading=!fence&&!boundary&&lines[i].match(/^#{1,6}\s+(.+)$/);
    if(heading) {
      if(section.text.some(line=>line.trim())||section.heading!=='Document')sections.push(section);
      section={heading:heading[1],line:i+1,text:[]};
    }else section.text.push(lines[i]);
  }
  if(section.text.some(line=>line.trim())||section.heading!=='Document')sections.push(section);
  return sections.map(section=>({...section,text:section.text.join('\n')}));
}

// Stable priority keeps all project notes searchable, including root-level guides.
export function prioritizeDecisions(records) {
  function rank(record) {
    const path=record.path.replaceAll('\\','/');
    const decision=/^ADR-\d+/i.test(record.id||'') || /^(?:adr[-_])?\d+[-_]/i.test(path.split('/').pop());
    const folder=/(^|\/)(decisions|adrs?)\//i.test(path);
    const history=['superseded','deprecated'].includes(record.status?.toLowerCase());
    if(decision)return (folder?0:1)+(history?2:0);
    return folder?4:5;
  }
  return records.map(record=>({record,priority:rank(record)}))
    .sort((a,b)=>a.priority-b.priority).map(item=>item.record);
}

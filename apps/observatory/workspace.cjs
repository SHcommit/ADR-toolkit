const fs = require('node:fs/promises');
const path = require('node:path');
async function loadWorkspace(root, options = {}) {
  let totalBytes=0, visited=0; const started=Date.now();
  const records = [], warnings = [];
  async function walk(dir) {
    if(++visited>30000)throw Error('Directory limit exceeded');
    for (const entry of await fs.readdir(dir, {withFileTypes:true})) {
      if (entry.isSymbolicLink() || entry.name.startsWith('.') || entry.name === 'node_modules') continue;
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) { await walk(file); continue; }
      if (!entry.name.endsWith('.md') || /^(readme|.*template)\.md$/i.test(entry.name)) continue;
      if ((await fs.stat(file)).size > 1024 * 1024) { warnings.push(`Too large: ${path.relative(root,file)}`); continue; }
      if(records.length>=20000)throw Error('Workspace limit: 20,000 documents');
      totalBytes+=(await fs.stat(file)).size;if(totalBytes>256*1024*1024)throw Error('Workspace exceeds 256 MiB scan budget');
      const body = await fs.readFile(file,'utf8');
      const metadata = {}; let list;
      const front = body.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
      for (const line of (front?.[1] || '').split(/\r?\n/)) {
        const item = line.match(/^\s+-\s+(.+)/);
        if (item && list) { metadata[list].push(item[1].trim()); continue; }
        const field = line.match(/^([\w-]+):\s*(.*)$/); if (!field) continue;
        list = null; const [,key,value] = field;
        if (!value || value === '[]') { metadata[key]=[]; list=key; }
        else metadata[key]=value.replace(/^['"]|['"]$/g,'');
      }
      const relative = path.relative(root,file);
      const title = metadata.title || body.match(/^#\s+(.+)/m)?.[1] || entry.name;
      records.push({id: typeof metadata.id === 'string' ? metadata.id : relative, title,
        status: typeof metadata.status === 'string' ? metadata.status : 'Unspecified',
        path: relative, folder:path.dirname(relative), module: typeof metadata.module==='string'?metadata.module:path.dirname(relative), ...(options.summary?{}:{body}), metadata});
    }
  }
  await walk(root);
  const counts = new Map(); records.forEach(r=>counts.set(r.id,(counts.get(r.id)||0)+1));
  const edges=[];
  for (const r of records) {
    if (counts.get(r.id)>1) warnings.push(`Duplicate ID: ${r.id} (${r.path})`);
    for (const type of ['related','supersedes','superseded_by']) {
      const values=Array.isArray(r.metadata[type])?r.metadata[type]:r.metadata[type]?[r.metadata[type]]:[];
      for (const target of values) {
        if (!counts.has(target)) warnings.push(`Missing target: ${r.id} → ${target}`);
        else if (counts.get(target)===1 && counts.get(r.id)===1) edges.push({source:r.id,target,type});
      }
    }
  }
  return {root,records,edges,warnings,scan:{milliseconds:Date.now()-started,bytes:totalBytes}};
}
module.exports={loadWorkspace};

// Mutations are restricted to existing, non-symlink Markdown files in the selected root.
async function safePath(root, relative) {
  if (typeof relative !== 'string' || path.isAbsolute(relative) || !relative.endsWith('.md')) throw Error('A relative Markdown path is required');
  const base=await fs.realpath(root), target=path.resolve(base,relative);
  if (!target.startsWith(base+path.sep)) throw Error('Path escapes workspace');
  let current=base;
  for(const part of path.relative(base,target).split(path.sep)) {
    current=path.join(current,part);
    try {if((await fs.lstat(current)).isSymbolicLink()) throw Error('Symbolic links are not allowed');}
    catch(e){if(e.code!=='ENOENT')throw e;}
  }
  return target;
}
async function saveRecord(root,relative,expected,body) {
  if(typeof body!=='string'||Buffer.byteLength(body)>1024*1024)throw Error('Document must be smaller than 1 MiB');
  const file=await safePath(root,relative);
  if(await fs.readFile(file,'utf8')!==expected)throw Error('Document changed on disk. Refresh before saving.');
  const temp=file+'.'+require('node:crypto').randomUUID()+'.tmp';
  try {await fs.writeFile(temp,body,{flag:'wx',mode:(await fs.stat(file)).mode});await fs.rename(temp,file);}finally{await fs.rm(temp,{force:true});}
  return loadWorkspace(root);
}
async function moveRecord(root,relative,destination,expected) {
  const source=await safePath(root,relative),target=await safePath(root,destination);
  if(source===target)throw Error('Choose a different destination');
  if(await fs.readFile(source,'utf8')!==expected)throw Error('Document changed on disk. Refresh before moving.');
  // Path-based links need explicit review; metadata ID links remain stable.
  const workspace=await loadWorkspace(root);
  const basename=path.basename(relative);
  if(workspace.records.some(r=>r.body.includes('](')&& (r.path===relative||r.body.includes(basename))))throw Error('Markdown links require manual review before moving this document.');
  await fs.mkdir(path.dirname(target),{recursive:true});
  await fs.link(source,target); // fails if destination exists; never overwrite
  try {await fs.unlink(source);}catch(e){await fs.unlink(target);throw e;}
  return loadWorkspace(root);
}
module.exports.saveRecord=saveRecord;module.exports.moveRecord=moveRecord;

module.exports.readRecord=async(root,relative)=>fs.readFile(await safePath(root,relative),'utf8');

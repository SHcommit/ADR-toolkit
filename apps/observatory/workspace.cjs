const fs = require('node:fs/promises');
const path = require('node:path');
const {loadWorkspace,validateDocument,planMove}=require('./core-bridge.cjs');
module.exports={loadWorkspace};

// Mutations are restricted to existing, non-symlink Markdown files in the selected root.
async function safePath(root, relative, suffix=".md") {
  if (typeof relative !== 'string' || path.isAbsolute(relative) || !relative.toLowerCase().endsWith(suffix)) throw Error('A relative Markdown path is required');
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
async function saveRecord(root,relative,expected,body,options={}) {
  if(typeof body!=='string'||Buffer.byteLength(body)>1024*1024)throw Error('Document must be smaller than 1 MiB');
  const file=await safePath(root,relative);
  if(await fs.readFile(file,'utf8')!==expected)throw Error('Document changed on disk. Refresh before saving.');
  await validateDocument(root,expected,body);
  if(await fs.readFile(file,'utf8')!==expected)throw Error('Document changed on disk. Refresh before saving.');
  const temp=file+'.'+require('node:crypto').randomUUID()+'.tmp';
  try {await fs.writeFile(temp,body,{flag:'wx',mode:(await fs.stat(file)).mode});await fs.rename(temp,file);}finally{await fs.rm(temp,{force:true});}
  return options.refresh === false ? null : loadWorkspace(root,{summary:true});
}
async function moveRecord(root,relative,destination,expected,options={}) {
  const source=await safePath(root,relative),target=await safePath(root,destination);
  if(source===target)throw Error('Choose a different destination');
  if(await fs.readFile(source,'utf8')!==expected)throw Error('Document changed on disk. Refresh before moving.');
  const plan=await planMove(root,relative,destination);
  if(!plan.canMove)throw Error('Move blocked: '+plan.blockers.map(item=>item.path+(item.line?':'+item.line:'')+' — '+item.reason).join('; '));
  if(await fs.readFile(source,'utf8')!==expected)throw Error('Document changed on disk. Refresh before moving.');
  await fs.mkdir(path.dirname(target),{recursive:true});
  await fs.link(source,target); // fails if destination exists; never overwrite
  try {await fs.unlink(source);}catch(e){await fs.unlink(target);throw e;}
  return options.refresh === false ? null : loadWorkspace(root,{summary:true});
}
module.exports.saveRecord=saveRecord;module.exports.moveRecord=moveRecord;

module.exports.readRecord=async(root,relative)=>{
 const file=await safePath(root,relative);
 if((await fs.stat(file)).size>1024*1024)throw Error('Document exceeds the 1 MiB reading limit');
 return fs.readFile(file,'utf8');
};

// Resolve before scanning so unrelated project files never enter the index.
module.exports.decisionFolder=async function decisionFolder(directory){
  const base=await fs.realpath(directory);
  async function stat(file){
    try{return await fs.lstat(file);}catch(error){if(error.code!=='ENOENT')throw error;}
  }
  const config=path.join(base,'.adr-toolkit.json');
  const info=await stat(config);
  let configured=process.env.ADR_DIR?.trim();
  if(info&&!configured){
    if(!info.isFile()||info.size>65536)throw Error('Invalid .adr-toolkit.json');
    configured=JSON.parse(await fs.readFile(config,'utf8')).adr_dir;
  }
  const candidates=configured!==undefined?[configured]:
    ['docs/decisions','docs/adr','docs/adrs','docs/architecture/decisions','docs/architecture/adr','decisions','adr','adrs'];
  for(const relative of candidates){
    if(typeof relative!=='string'||!relative.trim()||path.win32.isAbsolute(relative)||relative.split(/[\\/]/).includes('..')||relative.includes(':'))
      throw Error('ADR directory must be relative to the selected folder.');
    let target=base;
    for(const part of relative.split(/[\\/]/)){
      target=path.join(target,part);
      if((await stat(target))?.isSymbolicLink())throw Error('Refusing a linked ADR directory.');
    }
    if((await stat(target))?.isDirectory())return target;
  }
  if(configured!==undefined||info||await stat(path.join(base,'.git')))
    throw Error('No decision directory found. Select the ADR folder directly or use Open exact folder.');
  return base;
};

module.exports.readPDF=async(root,relative)=>{
 const file=await safePath(root,relative,'.pdf');
 const stat=await fs.stat(file);
 if(!stat.isFile()||stat.size>64*1024*1024)throw Error('Choose a PDF up to 64 MiB.');
 return fs.readFile(file);
};

// Keep only calendar days and paths already present in the workspace index.
module.exports.gitDays=async function gitDays(root,records){
  const run=require('node:util').promisify(require('node:child_process').execFile);
  const paths=new Set(records.map(r=>r.path.replaceAll('\\','/')));
  const days=new Map();
  try{
    const {stdout}=await run('git',['--no-pager','log','--no-ext-diff','--no-textconv','--no-renames',
      '--since=370 days ago','--format=%ct','--relative','--name-only','-z','--','.'],
      {cwd:root,timeout:2000,maxBuffer:4*1024*1024,windowsHide:true,
       env:{...process.env,GIT_NO_LAZY_FETCH:'1',GIT_TERMINAL_PROMPT:'0',GIT_OPTIONAL_LOCKS:'0'}});
    let date;
    for(const field of stdout.split('\0')){
      if(/^\d+$/.test(field)){
        const d=new Date(Number(field)*1000);
        date=Date.UTC(d.getFullYear(),d.getMonth(),d.getDate());
        continue;
      }
      const name=field.replace(/^\n/,'');
      if(!date||!paths.has(name))continue;
      if(!days.has(date))days.set(date,new Set());
      days.get(date).add(name);
    }
    return [...days].map(([date,files])=>[date,[...files]]);
  }catch{return null;}
};

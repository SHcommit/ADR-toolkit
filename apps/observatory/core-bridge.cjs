const {execFile}=require('node:child_process');
const path=require('node:path');
const entry=path.join(__dirname,'../../skills/adr-toolkit/scripts/adr.py');

// No shell or listening port. All paths and queries are argument values.
function invoke(args,input='') {
  const packaged=process.versions.electron && require('electron').app.isPackaged;
  const windowsBundle=packaged && process.platform==='win32';
  const bundled=packaged && path.join(process.resourcesPath,'adr-core',windowsBundle?'python.exe':'adr-core');
  const prefix=windowsBundle?['-X','utf8',path.join(process.resourcesPath,'adr-core','core.py')]:packaged?[]:[entry];
  const configured=process.env.ADR_TOOLKIT_PYTHON;
  const candidates=bundled?[bundled]:configured?[configured]:process.platform==='win32'?['python','python3']:['python3','python'];
  function attempt(index) {
    return new Promise((resolve,reject)=>{
      const child=execFile(candidates[index],[...prefix,...args],{timeout:60000,maxBuffer:32*1024*1024,windowsHide:true,
        env:{...process.env,PYTHONUTF8:'1',ADR_TOOLKIT_NO_COLOR:'1'}},(error,stdout)=>{
        if(error?.code==='ENOENT'&&index+1<candidates.length){resolve(attempt(index+1));return;}
        let result;try{result=JSON.parse(stdout);}catch{reject(Error(error?.code==='ENOENT'?(bundled?'Bundled document core missing. Reinstall ADR Observatory.':'Python 3.10+ is required. Set ADR_TOOLKIT_PYTHON to its executable.'):`Document core failed: ${error?.message||'invalid JSON response'}`));return;}
        if(error||!result.ok){reject(Error(result.errors?.[0]?.detail||'Document core failed'));return;}
        resolve(result);
      });
      child.stdin.on('error',()=>{});
      child.stdin.end(input);
    });
  }
  return attempt(0);
}
async function loadWorkspace(root,options={}) {
  const args=['workspace','scan','--root',root];
  if(!options.summary)args.push('--include-body');
  if(options.indexPath)args.push('--cache',options.indexPath);
  return invoke(args);
}
async function searchWorkspace(root,indexPath,{query='',status,folder,offset=0,limit=50}={}) {
  if(typeof query!=='string'||query.length>256||!Number.isInteger(offset)||offset<0||offset>100000||!Number.isInteger(limit)||limit<1||limit>50)throw Error('Invalid search request');
  const args=['workspace','search','--root',root,'--cache',indexPath,'--query='+query,'--offset',String(offset),'--limit',String(limit)];
  if(status)args.push('--status='+status);if(folder)args.push('--folder='+folder);
  return invoke(args);
}
const validateDocument=(root,expected,body)=>invoke(['workspace','validate','--root',root],JSON.stringify({expected,body}));
const planMove=(root,source,destination)=>invoke(['workspace','move-plan','--root',root,'--source='+source,'--destination='+destination]);
module.exports={loadWorkspace,searchWorkspace,validateDocument,planMove};

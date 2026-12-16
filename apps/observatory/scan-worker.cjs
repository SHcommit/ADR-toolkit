const {parentPort,workerData}=require('node:worker_threads');
require('./workspace.cjs').loadWorkspace(workerData,{summary:true}).then(result=>parentPort.postMessage(result)).catch(e=>parentPort.postMessage({error:e.message}));

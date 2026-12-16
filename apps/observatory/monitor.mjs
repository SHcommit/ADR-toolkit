import {local,t} from './locale.mjs';
export function attachMonitor(header) {
  const samples=[];
  let discarded=0, timer;
  const panel=document.createElement('details');
  panel.id='diagnostics';
  panel.innerHTML=`<summary>Local diagnostics</summary>
    <div class="diagnostic-body">
      <p>Session totals · memory only · no document content</p>
      <div class="timings"></div>
      <div class="latency-bars" aria-hidden="true"></div>
      <p class="queue"></p>
      <table><thead><tr><th>Operation</th><th>Attempts</th><th>Last run</th><th>Failures</th></tr></thead><tbody></tbody></table>
      <p>Last 100 searches, oldest first. Timing includes input delay and two animation frames. Zero matches count as a successful search.</p>
    </div>`;
  header.after(panel);
  const queue=panel.querySelector('.queue');
  const rows=panel.querySelector('tbody');
  async function refresh(){
    try{
      const stats=await window.workspace.diagnostics();
      if(!panel.open)return;
      const sorted=[...samples].sort((a,b)=>a-b);
      const percentile=p=>sorted.length?sorted[Math.ceil(p*sorted.length)-1]+' ms':'—';
      const timings=panel.querySelector('.timings');
      timings.replaceChildren();
      const duration=stage=>stage?.lastMs==null?'—':stage.lastMs+' ms';
      const fields=sorted.length?[['Search samples',sorted.length],['Median',percentile(.5)],['p95',percentile(.95)],['Stale responses',discarded]]:
        [['Index time',duration(stats.stages.index)],['Last read',duration(stats.stages.read)],['Reads',stats.stages.read?.attempts||0],['Search samples',0]];
      for(const [label,value] of fields){
        const item=document.createElement('div');
        item.textContent=t(label);
        const metric=document.createElement('strong');
        metric.textContent=value;
        item.append(metric);
        timings.append(item);
      }
      panel.querySelector('p:last-child').textContent=t(sorted.length?'Last 100 searches, oldest first. Timing includes input delay and two animation frames. Zero matches count as a successful search.':'Search once to see median and p95 latency. Reading a document is counted separately.');
      const bars=panel.querySelector('.latency-bars');
      bars.replaceChildren();
      const maximum=Math.max(1,...samples);
      for(const ms of samples){
        const bar=document.createElement('span');
        bar.style.height=(100*ms/maximum)+'%';
        bar.title=ms+' ms';
        bars.append(bar);
      }
      bars.title='Last 100 searches · oldest to newest · 0 to '+maximum+' ms';
      queue.textContent=local(`${stats.running?'Busy':'Idle'} · ${stats.waiting} queued · oldest wait ${stats.oldestMs} ms`,`${stats.running?"처리 중":"대기 중"} · 대기 ${stats.waiting}건 · 최장 대기 ${stats.oldestMs} ms`);
      rows.replaceChildren();
      for(const [name,stage] of Object.entries(stats.stages)){
        const row=rows.insertRow();
        row.insertCell().textContent=t(name);
        row.insertCell().textContent=stage.attempts;
        row.insertCell().textContent=duration(stage);
        row.insertCell().textContent=stage.failures;
        if(stage.failures)row.className='has-errors';
      }
    }catch{queue.textContent=local('Diagnostics unavailable. Reopen this panel to retry.','진단을 불러올 수 없습니다. 패널을 다시 열어주세요.');}
  }
  panel.ontoggle=()=>{
    clearInterval(timer);
    if(panel.open){refresh();timer=setInterval(refresh,2000);}
  };
  return {
    discard(){discarded++;},
    rendered(start){
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        samples.push(Math.round(performance.now()-start));
        if(samples.length>100)samples.shift();
      }));
    }
  };
}

import {t,local} from './locale.mjs';
import MarkdownIt from 'markdown-it';
import {readingSections} from './view-model.mjs';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

const md=new MarkdownIt({html:false,linkify:false});
// Local previews never fetch remote resources or navigate away from the workspace.
md.renderer.rules.image=(tokens,i)=>md.utils.escapeHtml(tokens[i].content||'Image');
md.renderer.rules.link_open=()=>'<span class="source-link">';
md.renderer.rules.link_close=()=>'</span>';

export function previewMarkdown(container,source,title,strip){
  strip.replaceChildren();
  const sections=readingSections(source);
  const tabs=[];
  strip.onwheel=event=>{
    if(event.ctrlKey||event.deltaX||strip.scrollWidth<=strip.clientWidth)return;
    const previous=strip.scrollLeft;
    strip.scrollLeft+=event.deltaY;
    if(strip.scrollLeft!==previous)event.preventDefault();
  };
  for(const [i,section] of sections.entries()){
    const block=document.createElement('section');
    block.dataset.sourceLine=section.line;
    const duplicate=i===0&&section.heading===title;
    if(!duplicate&&section.heading!=='Document'){
      const h=document.createElement('h3');
      h.textContent=section.heading;
      block.append(h);
    }
    const body=document.createElement('div');
    body.className='prose';
    body.innerHTML=md.render(section.text);
    block.append(body);
    container.append(block);
    if(duplicate&&!section.text.trim())continue;
    const tab=document.createElement('button');
    tab.textContent=(duplicate?'Introduction':section.heading);
    tab.title=tab.textContent+' · line '+section.line;
    tab.onclick=()=>block.scrollIntoView({block:'start'});
    strip.append(tab);
    tabs.push({block,tab});
  }
  const scroller=container.closest('dialog')?.querySelector('.file-body')||container.closest('main');
  let active;
  function sync(){
    if(!container.isConnected||!container.getClientRects().length||!tabs.length)return;
    const top=strip.getBoundingClientRect().bottom+28;
    let low=0,high=tabs.length;
    while(low<high){
      const middle=(low+high)>>1;
      if(tabs[middle].block.getBoundingClientRect().top<=top)low=middle+1;
      else high=middle;
    }
    const current=tabs[Math.max(0,low-1)];
    if(active===current.tab)return;
    active?.removeAttribute('aria-current');
    active=current.tab;
    active.setAttribute('aria-current','location');
    strip.scrollLeft+=active.getBoundingClientRect().left-strip.getBoundingClientRect().left-18;
  }
  scroller.addEventListener('scroll',sync,{passive:true});
  window.addEventListener('scroll',sync,{passive:true});
  requestAnimationFrame(sync);
  return ()=>{
    scroller.removeEventListener('scroll',sync);
    window.removeEventListener('scroll',sync);
    strip.onwheel=null;
    strip.replaceChildren();
  };
}

export function attachFiles(input){
  const dialog=document.createElement('dialog');
  dialog.id='file-preview';
  dialog.setAttribute('aria-label','Local file preview');
  dialog.innerHTML='<div class="file-top"><strong></strong><button>Close</button></div><nav class="strip" aria-label="File sections"></nav><div class="file-body"></div>';
  document.body.append(dialog);
  const body=dialog.querySelector('.file-body'),tools=dialog.querySelector('nav');
  let generation=0,cleanup;
  dialog.querySelector('button').onclick=()=>dialog.close();
  function reset(){
    generation++;
    cleanup?.();
    cleanup=null;
    body.replaceChildren();
    tools.replaceChildren();
  };
  dialog.onclose=()=>{if(!dialog.open)reset();};
  input.onchange=async()=>{
    const file=input.files[0];
    input.value='';
    if(file)openFile(file);
  };
  return openFile;
  async function openFile(file,initialPage=1){
    reset();
    const ticket=++generation;
    dialog.querySelector('strong').textContent=file.name+local(' · Read only',' · 읽기 전용');
    body.textContent=local('Opening file…','파일 여는 중…');
    dialog.showModal();
    const fail=error=>{
      if(ticket!==generation)return;
      body.textContent=local('Cannot display this file. ','파일을 표시할 수 없습니다. ')+error.message;
      tools.replaceChildren();
    };
    try{
      if(/\.(md|markdown)$/i.test(file.name)){
        if(file.size>1048576)throw Error('Choose Markdown up to 1 MiB.');
        const source=await file.text();
        if(ticket!==generation)return;
        const article=document.createElement('article');
        article.className='document-reading';
        body.replaceChildren(article);
        cleanup=previewMarkdown(article,source,'',tools);
        return;
      }
      if(!/\.pdf$/i.test(file.name)||file.size>64*1048576)throw Error('Choose a PDF up to 64 MiB or a Markdown file.');
      const [pdf,bytes]=await Promise.all([import('pdfjs-dist'),file.arrayBuffer()]);
      if(ticket!==generation)return;
      pdf.GlobalWorkerOptions.workerSrc=workerUrl;
      const task=pdf.getDocument({data:new Uint8Array(bytes),isEvalSupported:false,useWasm:false,useSystemFonts:true,maxImageSize:24000000});
      cleanup=()=>task.destroy().catch(()=>{});
      const doc=await task.promise;
      if(ticket!==generation)return;
      tools.innerHTML='<button>Previous</button><span aria-live="polite"></span><button>Next</button><button aria-label="Zoom out">−</button><button aria-label="Zoom in">+</button>';
      const [prev,next,minus,plus]=tools.querySelectorAll('button');
      prev.textContent=t('Previous');next.textContent=t('Next');
      minus.setAttribute('aria-label',local('Zoom out','축소'));
      plus.setAttribute('aria-label',local('Zoom in','확대'));
      let page=Math.min(doc.numPages,Math.max(1,initialPage)),zoom=1;
      async function draw(){
        const controls=[prev,next,minus,plus];
        controls.forEach(b=>b.disabled=true);
        try{
          const sheet=await doc.getPage(page);
          if(ticket!==generation)return;
          const base=sheet.getViewport({scale:1});
          const width=Math.min(1050,body.clientWidth-44)*zoom;
          const scale=Math.min(width*2/base.width,4096/Math.max(base.width,base.height));
          const viewport=sheet.getViewport({scale});
          const canvas=document.createElement('canvas');
          canvas.width=viewport.width;canvas.height=viewport.height;
          canvas.style.width=width+'px';
          canvas.setAttribute('aria-label','PDF page '+page);
          await sheet.render({canvas,viewport}).promise;
          sheet.cleanup();
          if(ticket!==generation)return;
          body.replaceChildren(canvas);
          body.scrollTop=body.scrollLeft=0;
          tools.querySelector('span').textContent=page+' / '+doc.numPages+' · '+Math.round(zoom*100)+'%';
          prev.disabled=page===1;next.disabled=page===doc.numPages;
          minus.disabled=zoom<=.5;plus.disabled=zoom>=2;
        }catch(error){fail(error);}
      }
      prev.onclick=()=>{page--;draw();};
      next.onclick=()=>{page++;draw();};
      minus.onclick=()=>{zoom-=.25;draw();};
      plus.onclick=()=>{zoom+=.25;draw();};
      await draw();
    }catch(error){fail(error);}
  };
}

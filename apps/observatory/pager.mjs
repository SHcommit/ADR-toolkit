import {local,t} from './locale.mjs';

export function paginate(host,total,size,page,change){
  host.replaceChildren();
  host.hidden=total<=size;
  if(host.hidden)return;
  const count=Math.ceil(total/size);
  const prev=document.createElement('button'),next=document.createElement('button');
  const input=document.createElement('input');
  const label=local('Page','페이지');
  input.type='number';
  input.min=1;input.max=count;input.value=page+1;
  input.setAttribute('aria-label',label);
  input.onkeydown=e=>{
    if(e.key==='Enter'){
      e.preventDefault();
      if(input.value&&input.checkValidity())change(input.valueAsNumber-1);
    }
  };
  input.onblur=()=>{input.value=page+1;};
  for(const [button,step] of [[prev,-1],[next,1]]){
    button.textContent=step<0?'‹':'›';
    button.title=t(step<0?'Previous':'Next');
    button.setAttribute('aria-label',button.title);
    button.disabled=page+step<0||page+step>=count;
    button.onclick=()=>change(page+step);
  }
  host.append(prev,input,' / '+count,next);
}

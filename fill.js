window.__fill = async function(idx){
 const base='https://raw.githubusercontent.com/zero-bots/zerobots/khanhuet-hackathon/';
 const P=(await (await fetch(base+'posts.json')).json())[idx];
 const sleep=ms=>new Promise(r=>setTimeout(r,ms));
 async function setFile(input,url,name){const b=await (await fetch(url)).blob();const f=new File([b],name,{type:b.type});const dt=new DataTransfer();dt.items.add(f);input.files=dt.files;input.dispatchEvent(new Event('change',{bubbles:true}));}
 for(let t=0;t<30&&!document.querySelector('.rte');t++) await sleep(300);
 const ins=[...document.querySelectorAll('input')];
 const files=ins.filter(i=>i.type==='file'); const texts=ins.filter(i=>i.type!=='file');
 const ed=document.querySelector('.rte');
 if(P.cover){ await setFile(files[0], base+'cover/'+P.cover, P.cover); for(let t=0;t<30&&!document.querySelector('img[alt=Cover]');t++) await sleep(500); }
 const urls=[];
 for(const im of P.imgs){
   ed.focus(); const r=document.createRange(); r.selectNodeContents(ed); r.collapse(false); const s=getSelection(); s.removeAllRanges(); s.addRange(r);
   const before=new Set([...ed.querySelectorAll('img')].map(i=>i.src));
   await setFile(files[1], base+'img/'+im, im);
   let found=null; for(let t=0;t<40&&!found;t++){ await sleep(500); found=[...ed.querySelectorAll('img')].find(i=>!before.has(i.src)&&i.src.startsWith('https')); }
   urls.push(found?found.src:'MISSING');
 }
 let html=P.html; urls.forEach((u,i)=>{html=html.split('{I'+(i+1)+'}').join(u)});
 ed.innerHTML=html; ed.dispatchEvent(new InputEvent('input',{bubbles:true}));
 const set=(el,v)=>{const d=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value');d.set.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));};
 set(texts[0],P.title); set(texts[1],P.summary); set(texts[2],P.hack); set(texts[3],P.tags); set(texts[4],P.slug);
 const sel=[...document.querySelectorAll('select')].find(s=>[...s.options].some(o=>o.value==='building'));
 Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(sel,P.result); sel.dispatchEvent(new Event('change',{bubbles:true}));
 await sleep(800);
 if(urls.includes('MISSING')) return {error:'img missing', urls};
 const btn=[...document.querySelectorAll('button')].find(b=>b.innerText.trim()==='Save draft'); btn.click();
 for(let t=0;t<30&&!/\/admin\/blog\/\d+/.test(location.pathname);t++) await sleep(500);
 await sleep(1500);
 return {slug:P.slug, url:location.pathname, saved:/Draft saved/.test(document.body.innerText), imgs:urls.length};
};

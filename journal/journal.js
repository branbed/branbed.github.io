/* The CSV defines inclusion and order. previews.json is derived from note only. */
(() => {
  const previews = document.querySelector('#publication-preview');
  const status = document.querySelector('#publication-status');
  if (!previews || !status) return;
  let entries = null, cache = {}, failed = false;
  const t=(ja,en)=>window.branbedLanguage?.t(ja,en)??ja;
  const isEN=()=>window.branbedLanguage?.get()==='en';

  function parseCSV(source) {
    const rows = [];
    let row = [], value = '', quoted = false;
    const input = source.replace(/^\uFEFF/, '');
    for (let i=0;i<input.length;i++){
      const c=input[i];
      if(c==='"'){
        if(quoted&&input[i+1]==='"'){value+='"';i++}
        else quoted=!quoted;
      }else if(c===','&&!quoted){row.push(value);value=''}
      else if((c==='\n'||c==='\r')&&!quoted){
        if(c==='\r'&&input[i+1]==='\n')i++;
        row.push(value);if(row.some(v=>v!==''))rows.push(row);
        row=[];value='';
      }else value+=c;
    }
    if(value.length||row.length){row.push(value);rows.push(row)}
    return rows;
  }
  function make(tag,cls,content){
    const el=document.createElement(tag);
    if(cls)el.className=cls;
    if(content!==undefined)el.textContent=content;
    return el;
  }
  function validImage(value){
    if(!value)return null;
    try{
      const u=new URL(value);
      return u.protocol==='https:'&&u.hostname==='assets.st-note.com'?u.href:null;
    }catch{return null}
  }

  function render(){
    if(failed){
      status.hidden=false;
      status.textContent=t('記事を読み込めませんでした。','Articles could not be loaded.');
      const link=make('a','read-note',t('noteで読む','Read on note'));
      link.href='https://note.com/branbed';
      status.append(' ',link);
      return;
    }
    if(!entries){
      status.textContent=t('記事を読み込んでいます。','Loading articles.');
      return;
    }
    if(!entries.length){
      previews.replaceChildren();
      status.hidden=false;
      status.textContent=t('公開記事はまだありません。','No articles yet.');
      return;
    }
    const frag=document.createDocumentFragment();
    const en=isEN();
    for(const entry of entries){
      const candidate=cache[entry.url];
      const saved=candidate?.url===entry.url?candidate:null;
      const translated=en&&saved?.english==='available'&&typeof saved.en?.title==='string'&&saved.en.title.length>0;
      const data=translated?saved.en:saved?.ja;
      const card=make('article','publication-card');
      card.id='preview-'+new URL(entry.url).pathname.split('/').pop();
      const link=make('a','preview-link');
      const target=new URL(entry.url);
      if(translated)target.searchParams.set('hl','en');
      link.href=target.href;
      link.lang=translated?'en':'ja';
      const thumb=validImage(data?.image);
      const text=make('div','preview-text');
      const title=make('h2','preview-title',data?.title||entry.title);
      text.append(title);
      if(typeof data?.excerpt==='string'&&data.excerpt.trim())text.append(make('p','preview-excerpt',data.excerpt));
      const meta=make('div','preview-meta');
      const time=make('time','preview-date',entry.date);
      time.dateTime=entry.date;
      meta.append(time);
      if(en&&!translated){
        const label=make('span','preview-availability',saved?.english==='unavailable'?'Japanese only':'English preview unavailable');
        label.lang='en';
        meta.append(label);
      }
      text.append(meta);
      link.append(text);
      if(thumb){
        const image=make('img','preview-image');
        image.src=thumb;image.alt='';image.loading='lazy';image.decoding='async';
        image.addEventListener('error',()=>{image.remove();link.classList.add('without-image')},{once:true});
        link.append(image);
      }else{link.classList.add('without-image')}
      card.append(link);
      frag.append(card);
    }
    previews.replaceChildren(frag);
    status.hidden=true;
  }
  window.addEventListener('branbed-language-change',render);
  render();
  const cacheRequest=fetch('/journal/previews.json').then(r=>{if(!r.ok)throw Error('cache');return r.json()}).catch(()=>({articles:{}}));
  Promise.all([fetch('/publication.csv').then(r=>{if(!r.ok)throw Error('publication');return r.text()}),cacheRequest])
    .then(([csv,derived])=>{
      const [header,...data]=parseCSV(csv);
      if(!header||header.join(',')!=='Date,Title,URL')throw Error('unexpected publication format');
      const seen=new Set();
      entries=data.map(row=>{
        if(row.length!==3)throw Error('invalid row');
        const [date,title,url]=row;
        const u=new URL(url);
        if(u.protocol!=='https:'||u.hostname!=='note.com'||!/^\/branbed\/n\/n[0-9a-f]+$/.test(u.pathname)||u.search||u.hash||u.href!==url||!title.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(date)||seen.has(url))throw Error('invalid article');
        seen.add(url);
        return {date,title,url:u.href};
      }).sort((a,b)=>b.date.localeCompare(a.date));
      cache=derived?.version===2&&derived.articles&&typeof derived.articles==='object'?derived.articles:{};
      render();
    }).catch(()=>{failed=true;render()});
})();

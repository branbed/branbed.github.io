const base = document.querySelector('#base');
const scene = document.querySelector('#scene');
const doors = [...document.querySelectorAll('[data-room]')];
const theme = document.querySelector('#mode');
if(base && scene){
let lastSize = '';
let active = '';
function highlight(name) {
  active = name;
  doors.forEach(b => {
    const n = b.dataset.room;
    b.classList.toggle('over', n === name);
    document.getElementById('part-' + n)?.classList.toggle('focus', n === name);
  });
}
function draw(){
  const width=base.clientWidth,height=base.clientHeight;
  if(!width||!height||lastSize===width+'x'+height)return;
  lastSize=width+'x'+height;
  const drawing=sectionDrawing.layout(width,height);
  const {m,rooms,scale,ground}=drawing;
  base.classList.toggle('mobile',m);
  scene.innerHTML=sectionDrawing.render(drawing);
  doors.forEach((b,i)=>{
    const {mx,top}=rooms[i];
    const left=width/2 + scale*mx;
    const y=(ground+top)*scale;
    const groundPx=ground*scale;
    const slotWidth=(m?235:315)*scale;
    const labelHeight=m?48:64;
    Object.assign(b.style,{
      left:(left-slotWidth/2)+'px',
      top:y+'px',
      width:slotWidth+'px',
      height:(groundPx-y+labelHeight)+'px'
    });
  });
  if(active)highlight(active);
}
draw();
new ResizeObserver(draw).observe(base);
doors.forEach((b,i)=>{
  const name=b.dataset.room;
  b.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')highlight(name)});
  b.addEventListener('pointerleave',()=>highlight(''));
  b.addEventListener('focus',()=>highlight(name));
  b.addEventListener('blur',()=>highlight(''));
});

}

function setTheme(night) {
  document.documentElement.dataset.theme=night?'night':'day';
  theme.setAttribute('aria-pressed',String(night));
  const en=window.branbedLanguage?.get()==='en';
  const title=night?(en?'Light mode':'昼の表示'):(en?'Dark mode':'夜の表示');
  theme.title=title;
  theme.setAttribute('aria-label',title);
  document.querySelector('meta[name=theme-color]').content=night?'#20291F':'#FDF6F0';
}
try{setTheme(localStorage.getItem('branbed-section-theme')==='night')}catch{setTheme(false)}
theme.addEventListener('click',()=>{
  const night=theme.getAttribute('aria-pressed')!=='true';
  setTheme(night);
  try{localStorage.setItem('branbed-section-theme',night?'night':'day')}catch{}
});

window.addEventListener('branbed-language-change',()=>setTheme(theme.getAttribute('aria-pressed')==='true'));

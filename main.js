const base = document.querySelector('#base');
const scene = document.querySelector('#scene');
const doors = [...document.querySelectorAll('[data-room]')];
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

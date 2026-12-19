// A single surface landscape: the three destinations share the same ground line.
const sectionDrawing = (() => {
  const N = n => Math.round(n * 10) / 10;
  let seed = 1;
  function rand(min = 0, max = 1) {
    seed = (Math.imul(1664525,seed) + 1013904223) >>> 0;
    return min + (max - min) * seed / 4294967296;
  }
  const loop = (n, draw) => Array.from({length:n}, (_,i) => draw(i)).join('');
  const at = (x,y,d,s=1) => `<g transform="translate(${N(x)} ${N(y)}) scale(${N(s*100)/100})">${d}</g>`;
  const use = (id, x, y, s=1) => `<use href="#${id}" transform="translate(${N(x)} ${N(y)}) scale(${N(s*100)/100})"/>`;
  const path = (d,c='',attrs='') => `<path class="${c}" d="${d}" ${attrs}/>`;
  const rect = (x,y,w,h,c='',a='') => `<rect x="${N(x)}" y="${N(y)}" width="${N(w)}" height="${N(h)}" class="${c}" ${a}/>`;
  const circle = (x,y,r,c='',a='') => `<circle cx="${N(x)}" cy="${N(y)}" r="${N(r)}" class="${c}" ${a}/>`;

  function definitions(gridSize){
    return `<defs>
      <pattern id="grid" patternUnits="userSpaceOnUse" width="${gridSize}" height="${gridSize}">
        <path d="M${gridSize} 0H0V${gridSize}" stroke="var(--grid)" stroke-width="1.55" fill="none"/>
      </pattern>
      <pattern id="roofhatch" width="4" height="4" patternUnits="userSpaceOnUse">
        <path stroke="var(--line)" stroke-width="0.8" d="M-1 1l2-2M0 4l4-4M3 5l2-2"/>
      </pattern>
      <g id="rock" stroke="var(--faint)" fill="var(--soil)" stroke-width="1.1">
        <path d="M-9 0l3-5 8-2 6 3 2 4z"/><path d="M-7-1l3-3m2 1 2-2M2-2l2-2"/>
      </g>
      <g id="bush" stroke="var(--line)" stroke-width="1.15" stroke-linecap="round">
        <path fill="var(--back)" d="M-15 0q-3-6 2-6-2-5 4-6 1-5 7-4 4-6 9 1 7-1 7 6 6 2 3 9z"/>
        <path d="M-13-2l5-5m0 5 4-4m2 4 3-3m3 3 3-3M-6-10l2-2" fill="none"/>
      </g>
      <g id="bird" stroke="var(--line)" stroke-width="1.8" stroke-linecap="round" fill="none">
        <path d="M-10-4Q-2-4 0 1Q2-5 10-6"/>
      </g>
      <g id="cloud" stroke="var(--faint)" fill="none" stroke-width="1.15" stroke-linecap="round">
        <path d="M-63 0h24c1-5 4-8 11-7 1-8 7-12 17-11 5-18 34-23 42 0 7-2 15 2 16 9q9-2 13 9h38M-80 0h9m34 5h76m11 0h24M-22-7q3-7 10-5"/>
      </g>
      ${loop(6,i=>pine(i))}
      </defs>`;
  }

  // Six silhouettes are reused at different scales, with individual whorls of branches.
  function pine(id){
    const w=rand(.8,1.12);
    let edges = '', needles='';
    for(let i=0;i<13;i++){
      const y = -101+i*7.05, half=(5+i*1.62)*w;
      let branches='';
      for(const dir of [-1,1]){
        let x=dir*half*rand(.81,1.1),dy=rand(7,12);
        branches+=`M0 ${N(y-7)} L${N(x*.53)} ${N(y+dy*.36)}l${N(x*-.14)} -1L${N(x)} ${N(y+dy)}l${N(-x*.28)} -2 -0.1 2 L0 ${N(y+3)}Z`;
        needles+=`M0 ${N(y-5)}l${N(x*.9)} ${N(dy+4)}m${N(-x*.48)} ${N(-dy*.56)}l${N(x*.12)} 4m${N(-x*.32)} -7l${N(x*.07)} 4`;
      }
      edges+=branches;
    }
    return `<g id="pine${id}" stroke-linejoin="round" stroke="currentColor" stroke-linecap="round">
      <path d="M-1.5 0L0-110L1.5 0Z" fill="currentColor" stroke-width="1.45"/>
      <path d="${edges}" fill="currentColor" fill-opacity=".2" stroke-width="1.24"/>
      <path d="${needles}" fill="none" stroke-width="1"/>
    </g>`;
  }
  function mountain(x,y,w,h,right) {
    let ridge='M0 0',marks='';
    let peaks=[0,.22,.32,.55,.51,.68,.77,1,.78,.71,.59,.37,.41,.24,.19,.09,0];
    for (let i=1;i<=144;i++){
      let f=i/9,k=Math.floor(f),v=peaks[k]+((peaks[k+1]||0)-peaks[k])*(f-k);
      let px=w*i/144,py=-h*v+rand(-.018,.018)*h;
      ridge+=`L${N(px)} ${N(py)}`;
      if(py<-10&&i%3===0){
        let dx=rand(12,44),dy=rand(.18,.55)*Math.abs(py);
        marks+=`M${N(px)} ${N(py+1)}l${N(-dx*.42)} ${N(dy*.59)} ${N(-dx*.32)} ${N(dy*.05)} ${N(-dx*.26)} ${N(dy*.36)}`;
      }
    }
    return `<g transform="translate(${x} ${y}) scale(${right?-1:1} 1)" stroke-linejoin="round" stroke="var(--faint)" stroke-width="1" fill="var(--soil)"><path d="${ridge}Z"/><path d="${marks}" opacity=".71" fill="none" stroke-width=".68"/></g>`;
  }
  function cabin(){
    // Draw the cabin at the same native scale as the tower and windmill.
    return `<g class="outline">
      <!-- Chimney and gently rising smoke. -->
      <path d="M34-116v-36h16v36M31-152h22v-6H31Z" class="paper"/>
      <path d="M35-140h14m-7-12v12m-7-9h14" class="detail"/>
      <path d="M42-164q-9-12 0-23t-2-19q-5-8 1-12" class="smoke" stroke="var(--faint)"/>
      <!-- Timber walls and foundation. -->
      <path d="M-87 0V-72l40-54H56l36 54V0Z" class="paper"/>
      <path d="M-87-72H11V0H-87Z" class="shade"/>
      ${loop(9,i=>path(`M-87 ${-64+7*i}H11M13 ${-64+7*i}H92`,'detail'))}
      ${loop(8,i=>path(`M${-74+(i%3)*24} ${-64+i*7}v7`,'detail'))}
      <path d="M-87-4H92v4H-87Z" class="paper"/>
      <!-- Pitched roof, fine hatch and eaves. -->
      <path d="M-100-69l48-63H54L10-69Z" class="shade"/>
      <path d="M-100-69l48-63H54L10-69Z" fill="url(#roofhatch)"/>
      <path d="M-101-70l49-66H54M-99-69H10v5h-109Z" class="paper"/>
      <path d="M6-66l47-73 52 73h-9L53-126 15-66Z" class="paper"/>
      <path d="M18-71l35-55 38 55Z" class="paper"/>
      <path d="M26-73v-10m10 10v-26m10 26v-43m14 43v-43m10 43v-26m10 26v-10" class="detail"/>
      <path d="M47-101h13v14H47Z" class="shade"/>
      <path d="M49-99h9v10h-9z" fill="var(--glow)" class="thin"/>
      <!-- Warm window, trim and sill. -->
      <path d="M-66-52h46v33h-46Z" class="paper"/>
      <path d="M-62-48h38v25h-38Z" fill="var(--glow)" class="thin"/>
      <path d="M-43-48v25m-19-12.5h38" class="thin"/>
      <path d="M-69-19h52v4h-52Z" class="paper"/>
      <path d="M-66-53h46m-43 5v25m38-25v25" class="detail"/>
      <!-- Front door and small glass pane. -->
      <path d="M35-63h37V0H35Z" class="paper"/>
      <path d="M39-59h29V0H39Z" class="shade"/>
      <path d="M44-54h19v23H44Z" fill="var(--glow)"/>
      <path d="M53.5-54v23M44-42.5h19" class="thin"/>
      <path d="M44-24h19v17H44Z" class="thin"/>
      <circle cx="63" cy="-27" r="1.7" class="orange"/>
      <path d="M31-4h45v4H31Z" class="paper"/>
      <!-- Corner posts and board ends are light structural details, not thick borders. -->
      <path d="M-87-67h4v63h-4zm94 0h5v63H7zm80 0h5v63h-5z" class="paper thin"/>
      <path d="M-95 0H99" class="strong"/>
    </g>`;
  }
  function tower(){
    let frame='';
    for(let i=0;i<7;i++){
      const y=-17*i-4,r=19-i*2.25;
      frame+=`M${-r} ${y}l${2*r-2.25}-17h${4.5-2*r}l${2*r-2.25} 17`;
    }
    return `<g class="outline">
      <path d="M-63 0 0-98 65 0M-36 0 0-81 37 0" class="thin" stroke="var(--faint)"/>
      <path d="M-20 0L-3-126H3L20 0Z" class="paper"/>
      <path d="${frame}" class="thin"/>
      <path d="M-14-86H14v4H-14ZM-11-125h22v4h-22Z" class="paper"/>
      <path d="M0-126v-35M-7-125v-17M8-125v-10M-12-86v-9M12-86v-9M-15-6h-9v6H-15zM15-6h9v6H15z" class="shade"/>
      <path d="M-17-48h35m-31-4h25M-9-83h18M-6-121H6" class="strong"/>
      <path d="M-10-142h5v13h-5zM5-137h5v8H5Z" class="orange"/>
      <g transform="translate(10 -73) rotate(-31)">
        <path d="M-5 13 4 1M-2-15a17 17 0 0 0 0 30z" class="shade"/><path d="M-1-12 10 0-1 12"/><circle cx="10" r="1.8" class="ink"/>
      </g>
      <circle cy="-161" r="3.65" class="orange" stroke="none"/>
      <circle cy="-161" r="8.5" class="on signal" stroke-width="1.4"/>
    </g>`;
  }

  function radio(){
    return `<g class="outline">
      ${at(-43,0,tower(),1.04)}
      <!-- A small outdoor communications desk and receiver. -->
      <path d="M14-3q-10-5-22-1t-30-2" class="detail" stroke-dasharray="3 2"/>
      <path d="M12-42H82V-36H12Z" class="paper strong"/>
      <path d="M17-36V0m59-36V0M14-2h10m49 0h8M19-13h55" class="strong"/>
      <rect x="23" y="-66" width="47" height="24" rx="1.5" class="shade"/>
      <rect x="28" y="-61" width="23" height="12" rx="1" class="ink"/>
      <path d="M30-54h3l3-4 4 7 4-5h4" stroke="var(--accent)" stroke-width="1"/>
      <circle cx="60" cy="-55" r="4" class="paper"/>
      <path d="M25-47h44M28-68v-7h34v7M70-61v-28" class="thin"/>
      <path d="M-43-1h11q5-8 15-5l27 5q7 1 9-3v-32" stroke="var(--faint)" stroke-dasharray="3 3" class="thin"/>
      <path d="M47-2v-19H67V-2M43-21h26v-5H43z" class="paper"/>
      <path d="M48-22v-6m17 6v-6" class="thin"/>
      <rect x="84" y="-23" width="24" height="23" class="shade"/><path d="M84-18h24M90-14h12v6H90z" class="paper thin"/>
    </g>`;
  }

  function worksite(){
    // An open-air craft station driven by the wind: a timber mill and workbench.
    const sail=`<g class="outline">
      <path d="M0-7V-54" class="strong"/>
      <path d="M3-16L3-52 19-48 14-16Z" class="shade"/>
      <path d="M3-25l12-1M3-34l13-1M3-43l14-1M10-17l1-33" class="detail"/>
    </g>`;
    return `<g class="outline">
      <!-- Timber support and hub. -->
      <path d="M-83 0l24-112h11L-24 0h-8l-21-98L-76 0Z" class="paper"/>
      <path d="M-76-1h44m-40-18h36m-30-24h24m-18-23h12" class="thin"/>
      <path d="M-73-20l29-23-22-23 13-32m21 78-27-23 20-23-14-32" class="thin"/>
      <path d="M-84-1h9m42 0h10" class="strong"/>
      <path d="M-64-112h22v13h-22Z" class="shade"/>
      <g transform="translate(-53 -108)">
        <g class="mill-rotor">
          ${loop(4,i=>`<g transform="rotate(${i*90})">${sail}</g>`)}
        </g>
        <circle cy="0" r="8" class="iron strong"/>
        <circle cy="0" r="3" fill="var(--accent)" stroke="var(--line)"/>
      </g>
      <!-- A small belt housing at the foot of the mill. -->
      <rect x="-51" y="-15" width="28" height="15" rx="1" class="shade"/>
      <circle cx="-37" cy="-7.5" r="4.5" class="paper"/>
      <path d="M-23-8h20" class="thin"/>
      <!-- Low workbench with a drawing, materials, vise and tools. -->
      <path d="M-3-50H113V-44H-3Z" class="paper strong"/>
      <path d="M3-44V0h6V-44m90 0V0h6V-44M9-12H99v5H9Z" class="shade"/>
      <path d="M8-29h91m-79 0v17m67-17v17" class="thin"/>
      <path d="M14-51l11-12h42l11 12Z" class="paper"/>
      <path d="M27-60h36M23-56h16m5 0h23M22-53h44" class="detail"/>
      <path d="M85-50v-8h10v-7H82v-5h23v15h-6v5Z" class="iron"/>
      <path d="M105-61h7m-4-4v8M1-51l4-10m3 10 4-10" class="thin"/>
      <path d="M24-4h29v-22H24Z" class="shade"/>
      <path d="M27-22h23M27-15h23M27-8h23M30-26v22m17-22v22" class="detail"/>
      <path d="M60-1v-23h20v23m-24-23h28v-4H56Z" class="paper"/>
      <path d="M-106-1l5-26 8 26m-22-26h28v-5h-28z" class="shade"/>
      <path d="M-118-37h32v5h-32Z" class="paper"/>
    </g>`;
  }

  function landscape(w,m,ground,rooms){
    const end=Math.max(550,w+20);
    let forest='', brush='', tufts='';
    // The three foreground destinations sit in a clearing; forest stays to the edges.
    const edge = Math.abs(rooms[2].mx) + rooms[2].half;
    for(const side of [-1,1]){
      for(let x=edge+12;x<end+35;x+=rand(13,27)){
        const size=rand(.32,.95);
        forest+=use('pine'+Math.floor(rand(0,6)),x*side,0,size);
      }
      for(let x=edge+15;x<end+45;x+=rand(24,48))
        brush+=use('bush',x*side,0,rand(.35,.8));
    }
    // A few pines at the edge of the clearing and in the gaps, behind the destinations.
    const pineSize=m?.46:.78;
    for(const side of [-1,1]){
      forest+=use('pine2',side*(w-13),0,pineSize*.98);
      if(!m)forest+=use('pine4',side*(w-41),0,pineSize*.69);
    }
    for(let i=0;i<rooms.length-1;i++){
      const a=rooms[i].mx+rooms[i].half, b=rooms[i+1].mx-rooms[i+1].half;
      if(b>a+15){
        const x=(a+b)/2;
        forest+=use('pine'+(i+1),x,0,pineSize*.9);
        if(!m)forest+=use('pine'+(i+3),x+25,0,pineSize*.56);
      }
    }
    // Small vegetation in the open gaps between destinations; no geological section.
    for(let i=0;i<rooms.length-1;i++){
      const left=rooms[i].mx+rooms[i].half+12, right=rooms[i+1].mx-rooms[i+1].half-12;
      for(let x=left;x<right;x+=rand(14,28)){
        const h=rand(3,11);
        tufts+=`M${N(x)} 0l${N(rand(-5,5))} ${N(-h)}m${N(rand(3,7))} ${N(h)}l${N(rand(-3,5))} ${N(-h*.55)}`;
        if(rand()>.82)brush+=use('bush',x,0,rand(.3,.5));
      }
    }
    const sunX=m?258:Math.min(w-90,510);
    const skyY=-Math.min(265,ground*.76);
    const mountainSize=m?.78:1;
    return `
      <g opacity=".5">
        ${at(-68,0,mountain(-end-50,0,end+200,100*mountainSize,false),1)}
        ${mountain(end+20,0,end+80,145*mountainSize,true)}
        ${mountain(-end*.32,0,end*.9,84*mountainSize,false)}
      </g>
      <g opacity=".65" color="var(--dim)">${forest}</g>
      <g opacity=".8">
        ${use('cloud',-Math.min(390,w*.65),skyY-32,.72)}
        ${use('cloud',Math.min(130,w*.24),skyY-6,.6)}
      </g>
      <g>
        <circle cx="${N(sunX)}" cy="${N(skyY+15)}" r="${m?23:28}" fill="var(--sun)"/>
        <path d="M${N(sunX-47)} ${N(skyY+28)}h94m-67 6h42" stroke="var(--paper)" stroke-width="1.8"/>
      </g>
      <g class="flock" opacity=".8">${use('bird',-96,skyY+22,.62)}${use('bird',-65,skyY+7,.43)}${use('bird',-42,skyY+28,.51)}</g>
      <path d="M${-w} 0H${w}" stroke="var(--line)" stroke-width="1.7" stroke-linecap="round"/>
      <g stroke="var(--line)" stroke-width="1" stroke-linecap="round">${path(tufts,'','fill="none"')}</g>
      ${brush}
    `;
  }

  function layout(width,height){
    const m=width<690 && height>width*.94;
    // On narrow screens keep the exact left-to-right ordering. On desktop the
    // clearing grows with the window, with a cap so the composition stays balanced.
    const scale=m?width/740:Math.min(width/1160,height/680);
    const w=Math.ceil(width/scale/2)+1,h=height/scale;
    const ground=m?h*.54:h*.59;
    const centers=m?[-245,0,245]:[-350,0,350];
    const sizes=m?[.94,.94,.94]:[1.12,1.12,1.12];
    const rooms=['journal','craft','about'].map((name,i)=>({
      name,mx:centers[i],size:sizes[i],
      half:[112,125,106][i]*sizes[i],
      top:-[180,165,221][i]*sizes[i],render:[radio,worksite,cabin][i]
    }));
    return {rooms,ground,h,w,scale,m,width,height};
  }

  function render(params){
    const {rooms,ground,h,w,m,width,height,scale}=params;
    seed=86205;
    const center=width/scale/2;
    const defs=definitions(m?45:36);
    const background=landscape(w,m,ground,rooms);
    const stars=loop(m?36:75,()=>circle(rand(-w,w),rand(-ground,-200),rand(.55,1.35),'','fill="var(--sun)" opacity="'+N(rand(.25,.85))+'"'));
    const motifs=rooms.map(r=>`<g id="part-${r.name}">${at(r.mx,0,`<g class="destination">${r.render()}</g>`,r.size)}</g>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-center} ${-ground} ${center*2} ${h}" width="${width}" height="${height}" focusable="false">
      ${defs}
      <rect x="${-w}" y="${-ground}" width="${2*w}" height="${h}" fill="url(#grid)"/>
      <g class="stars">${stars}</g>
      ${background}
      ${motifs}
    </svg>`;
  }

  return {layout,render};
})();

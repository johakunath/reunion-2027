const rnd=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const tri=(x,y,w,h,f)=>`<polygon points="${x-w/2},${y} ${x},${y-h} ${x+w/2},${y}" fill="${f}"/>`;
const blob=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const cloud=(x,y,s,f='#fff')=>`<g fill="${f}" opacity=".85"><ellipse cx="${x}" cy="${y}" rx="${60*s}" ry="${16*s}"/><ellipse cx="${x-25*s}" cy="${y-10*s}" rx="${28*s}" ry="${16*s}"/><ellipse cx="${x+18*s}" cy="${y-14*s}" rx="${32*s}" ry="${20*s}"/></g>`;
const SCENES={
eis(){const r=rnd(7);let far='',hillT='',front='';
for(let x=0;x<=1200;x+=22)far+=tri(x+r()*10,352+Math.sin(x/90)*22+r()*8,26,44+r()*26,'#5f9463');
for(let i=0;i<150;i++){const x=230+r()*740,t=(x-200)/800,top=640-1360*t*(1-t),y=top+46+r()*(640-top);if(y>640)continue;if(x>395&&x<745&&y<345)continue;hillT+=tri(x,y,24+r()*10,40+r()*24,r()>.5?'#2c5a38':'#356b42')}
for(let x=-10;x<=1210;x+=30)front+=tri(x+r()*12,560+Math.sin(x/140)*26+r()*10,44,90+r()*50,'#17341f');
return `<defs><linearGradient id="se" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f9dc9c"/><stop offset="1" stop-color="#f6b98a"/></linearGradient></defs>
<rect width="1200" height="640" fill="url(#se)"/>
<g data-d="1"><circle cx="930" cy="170" r="150" fill="#fde9b8" opacity=".45"/><circle cx="930" cy="170" r="74" fill="#fff6dc"/>${cloud(250,130,1.5,'#fff3da')}${cloud(700,80,1,'#fff3da')}</g>
<g data-d="2"><path d="M0 400Q200 300 420 360T820 330T1200 380V640H0Z" fill="#8fb98a"/>${far}<path d="M0 372Q200 330 400 372T800 350T1200 372V640H0Z" fill="#5f9463"/></g>
<g data-d="3"><path d="M200 640Q600-40 1000 640Z" fill="#3f7a4a"/>${hillT}
<rect x="398" y="300" width="340" height="16" fill="#cfae74"/>
<rect x="414" y="256" width="58" height="48" fill="#f6ecd2"/><polygon points="406,258 443,224 480,258" fill="#8f3d2b"/><path d="M414 280h58M433 256v48M452 256v48M414 304l19-24M472 304l-20-24" stroke="#6e3c24" stroke-width="3" fill="none"/>
<rect x="470" y="172" width="44" height="132" fill="#e6cf9c"/><rect x="465" y="168" width="54" height="10" fill="#cfae74"/><polygon points="465,168 492,128 519,168" fill="#8f3d2b"/><path d="M492 128V104M483 113h18" stroke="#5e2618" stroke-width="4"/><rect x="486" y="200" width="12" height="20" rx="6" fill="#7d4f2b"/><rect x="486" y="246" width="12" height="20" rx="6" fill="#7d4f2b"/>
<rect x="514" y="234" width="166" height="70" fill="#efdcae"/><polygon points="508,236 524,206 670,206 686,236" fill="#8f3d2b"/>${[0,1,2,3,4,5,6].map(i=>`<rect x="${528+i*21}" y="250" width="11" height="20" rx="5.5" fill="#7d4f2b"/>`).join('')}${[0,1,2,3,4,5,6].map(i=>`<rect x="${530+i*21}" y="282" width="7" height="12" rx="3.5" fill="#7d4f2b"/>`).join('')}
<rect x="690" y="212" width="32" height="92" fill="#e6cf9c"/><polygon points="685,214 706,184 727,214" fill="#8f3d2b"/><rect x="701" y="232" width="10" height="16" rx="5" fill="#7d4f2b"/></g>
<g data-d="4"><path d="M0 570Q300 505 600 560T1200 530V640H0Z" fill="#17341f"/>${front}</g>`},
wei(){const r=rnd(11);let back='',trees='',front='';
const hs=[[60,70],[130,95],[210,60],[300,110],[370,80],[450,70],[760,90],[840,65],[920,105],[1010,75],[1090,90]];
back=hs.map(([x,h],i)=>`<rect x="${x}" y="${330-h}" width="78" height="${h+40}" fill="${i%2?'#edc24a':'#f3d27a'}"/><polygon points="${x-4},${330-h} ${x+39},${330-h-34} ${x+82},${330-h}" fill="${i%3?'#b5553c':'#8f6f8c'}"/>${[0,1,2].map(k=>`<rect x="${x+12+k*22}" y="${330-h+16}" width="10" height="16" fill="#fff6dc"/>`).join('')}`).join('');
for(let i=0;i<26;i++){const x=r()*1200;if(x>470&&x<740)continue;const y=350+r()*50,s=34+r()*30;trees+=`<rect x="${x-4}" y="${y}" width="8" height="${s}" fill="#5b4632"/>`+blob(x,y,s,['#5f9647','#4c8140','#79ad56'][i%3])+blob(x+s*.5,y+s*.25,s*.7,'#6aa04d')}
for(let i=0;i<9;i++){const x=40+i*150+r()*40,y=560+r()*30;front+=blob(x,y,58+r()*26,'#356e36')+blob(x+50,y+18,46,'#2c5f30')}
return `<defs><linearGradient id="sw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe6ef"/><stop offset="1" stop-color="#fbf2cc"/></linearGradient></defs>
<rect width="1200" height="640" fill="url(#sw)"/>
<g data-d="1"><circle cx="210" cy="130" r="62" fill="#fff8d8"/>${cloud(520,110,1.6)}${cloud(960,160,1.1)}</g>
<g data-d="2"><rect x="610" y="120" width="54" height="250" fill="#f3d27a"/><rect x="604" y="112" width="66" height="12" fill="#e0b040"/><path d="M612 112Q637 50 662 112Z" fill="#5e7f79"/><rect x="630" y="52" width="14" height="26" fill="#5e7f79"/><path d="M637 52V22" stroke="#5e7f79" stroke-width="4"/><circle cx="637" cy="165" r="14" fill="#fff6dc"/><rect x="630" y="210" width="14" height="26" rx="7" fill="#fff6dc"/>${back}<rect y="366" width="1200" height="40" fill="#89b55e"/></g>
<g data-d="3"><path d="M0 400Q300 372 600 392T1200 382V640H0Z" fill="#9ccb69"/>${trees}
<path d="M-20 520Q260 470 520 520T1220 500V560Q800 540 520 575T-20 570Z" fill="#9fd0df"/>
<path d="M600 640Q590 540 606 462" stroke="#f3e6bd" stroke-width="34" fill="none" stroke-linecap="round"/>
<polygon points="500,332 540,222 668,222 708,332" fill="#77717f"/><rect x="560" y="200" width="18" height="34" fill="#a85640"/><rect x="518" y="332" width="172" height="124" fill="#fdf8ea"/>
${[0,1,2,3].map(i=>`<rect x="${532+i*40}" y="350" width="22" height="32" fill="#7f9db0"/><rect x="${527+i*40}" y="350" width="5" height="32" fill="#5d8e4a"/><rect x="${554+i*40}" y="350" width="5" height="32" fill="#5d8e4a"/>`).join('')}
${[0,3].map(i=>`<rect x="${532+i*40}" y="402" width="22" height="34" fill="#7f9db0"/><rect x="${527+i*40}" y="402" width="5" height="34" fill="#5d8e4a"/><rect x="${554+i*40}" y="402" width="5" height="34" fill="#5d8e4a"/>`).join('')}
<rect x="590" y="398" width="30" height="58" rx="3" fill="#5d8e4a"/><path d="M518 392h172" stroke="#e9dfc4" stroke-width="3"/>
${Array.from({length:22},(_,i)=>`<rect x="${470+i*13}" y="446" width="6" height="26" rx="3" fill="#fff"/>`).join('').replace(/x="(587|600|613)"[^>]*>/g,m=>m.replace('fill="#fff"','fill="none"'))}<path d="M470 458h113M626 458h130" stroke="#fff" stroke-width="4"/></g>
<g data-d="4">${front}</g>`},
nau(){const r=rnd(5);let rows='',rows2='',town='';
for(let i=0;i<14;i++){const y=470+i*14;rows+=`<path d="M-20 ${y+40}Q260 ${y-70} 640 ${y+30}" stroke="${i%2?'#4f7426':'#6c9433'}" stroke-width="7" fill="none" stroke-dasharray="3 9" stroke-linecap="round"/>`}
for(let i=0;i<12;i++){const y=500+i*13;rows2+=`<path d="M620 ${y+26}Q930 ${y-60} 1230 ${y-6}" stroke="${i%2?'#4f7426':'#6c9433'}" stroke-width="7" fill="none" stroke-dasharray="3 9" stroke-linecap="round"/>`}
for(let x=120;x<1100;x+=46){if(x>470&&x<760)continue;const h=18+r()*22;town+=`<rect x="${x}" y="${336-h}" width="40" height="${h+20}" fill="#f1dcc0"/><polygon points="${x-3},${336-h} ${x+20},${318-h} ${x+43},${336-h}" fill="${r()>.5?'#b5553c':'#9a4636'}"/>`}
const spire=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${340-y}" fill="#e2d1ad"/><polygon points="${x-3},${y} ${x+w/2},${y-h} ${x+w+3},${y}" fill="#4f8f82"/><rect x="${x+w/2-4}" y="${y+18}" width="8" height="18" rx="4" fill="#8b7a5c"/><rect x="${x+w/2-4}" y="${y+56}" width="8" height="18" rx="4" fill="#8b7a5c"/>`;
const cap=(x,y,w)=>`<rect x="${x}" y="${y}" width="${w}" height="${340-y}" fill="#e2d1ad"/><path d="M${x-3} ${y}Q${x+w/2} ${y-46} ${x+w+3} ${y}Z" fill="#4f8f82"/><rect x="${x+w/2-5}" y="${y-44}" width="10" height="16" fill="#4f8f82"/><path d="M${x+w/2} ${y-44}V${y-70}" stroke="#4f8f82" stroke-width="4"/><rect x="${x+w/2-4}" y="${y+18}" width="8" height="18" rx="4" fill="#8b7a5c"/>`;
return `<defs><linearGradient id="sn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7c9b0"/><stop offset="1" stop-color="#fdebd0"/></linearGradient></defs>
<rect width="1200" height="640" fill="url(#sn)"/>
<g data-d="1"><circle cx="260" cy="210" r="150" fill="#fff1d6" opacity=".5"/><circle cx="260" cy="210" r="80" fill="#fff7e6"/>${cloud(820,110,1.5,'#fff2e4')}${cloud(1040,190,.9,'#fff2e4')}</g>
<g data-d="2"><path d="M0 350Q300 270 600 330T1200 300V640H0Z" fill="#c9cf9a"/>${town}
${spire(520,150,34,70)}${spire(562,150,34,70)}<rect x="596" y="250" width="110" height="90" fill="#eadab8"/><polygon points="590,252 606,214 696,214 712,252" fill="#4f8f82"/>${[0,1,2,3].map(i=>`<rect x="${610+i*24}" y="270" width="10" height="34" rx="5" fill="#8b7a5c"/>`).join('')}${cap(700,196,30)}${cap(736,196,30)}
<rect y="336" width="1200" height="30" fill="#a9bb72"/></g>
<g data-d="3"><path d="M-20 420Q300 380 620 418T1220 396V470Q900 452 620 482T-20 478Z" fill="#9fcbd6"/>
<path d="M-20 520Q260 400 660 500V640H-20Z" fill="#86ad3f"/>${rows}
<path d="M600 540Q930 430 1230 490V640H600Z" fill="#7ea33a"/>${rows2}
<rect x="250" y="440" width="46" height="34" fill="#fdf6e6"/><polygon points="244,442 273,416 302,442" fill="#8c2f4f"/><rect x="266" y="454" width="12" height="20" fill="#8c2f4f"/></g>
<g data-d="4"><path d="M0 610Q600 575 1200 612V640H0Z" fill="#3c5a1c"/>${Array.from({length:16},(_,i)=>`<g transform="translate(${30+i*78},${590+(i%3)*8})"><path d="M0 0V-70" stroke="#5a3d24" stroke-width="5"/><circle cx="-12" cy="-52" r="16" fill="#4f7426"/><circle cx="12" cy="-60" r="18" fill="#5d862b"/><circle cx="0" cy="-36" r="14" fill="#46691f"/><g fill="#8c2f4f"><circle cx="8" cy="-34" r="5"/><circle cx="14" cy="-27" r="5"/><circle cx="6" cy="-24" r="5"/><circle cx="11" cy="-17" r="5"/></g></g>`).join('')}</g>`},
hei(){const r=rnd(3);let trees='',town='',rip='';
for(let i=0;i<120;i++){const x=r()*1200,y=235+r()*170;if(x>585&&x<925&&y<312)continue;trees+=blob(x,y,16+r()*14,['#467a55','#3b6b4a','#55895f'][i%3])}
for(let x=0;x<1200;x+=42){const h=16+r()*26;town+=`<rect x="${x}" y="${420-h}" width="38" height="${h+26}" fill="${['#f4e6d2','#f0d9bf','#f7ecdc'][Math.floor(r()*3)]}"/><polygon points="${x-3},${420-h} ${x+19},${402-h} ${x+41},${420-h}" fill="${r()>.5?'#b0413e':'#8f3a35'}"/>`}
for(let i=0;i<26;i++){const x=r()*1200,y=500+r()*130;rip+=`<path d="M${x} ${y}h${30+r()*50}" stroke="#a8cfe3" stroke-width="3" stroke-linecap="round" opacity=".7"/>`}
const arch=x=>`<path d="M${x} 520V476Q${x+62} 420 ${x+124} 476V520Z" fill="#6ea6c8"/>`;
return `<defs><linearGradient id="sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9dff0"/><stop offset="1" stop-color="#f9e3cf"/></linearGradient></defs>
<rect width="1200" height="640" fill="url(#sh)"/>
<g data-d="1"><circle cx="1010" cy="120" r="60" fill="#fff6e0"/>${cloud(240,110,1.6)}${cloud(620,70,1)}</g>
<g data-d="2"><path d="M0 300Q260 150 560 240T1200 170V640H0Z" fill="#7fae86"/><path d="M0 330Q400 170 780 250T1200 220V640H0Z" fill="#4f8560"/>${trees}
<polygon points="596,300 596,246 606,236 614,250 624,232 634,248 644,238 644,300" fill="#b9574a"/>
<rect x="644" y="214" width="216" height="86" fill="#c9654f"/>${[0,1,2].map(i=>`<polygon points="${660+i*66},214 ${686+i*66},184 ${712+i*66},214" fill="#b9574a"/>`).join('')}
${Array.from({length:9},(_,i)=>`<rect x="${656+i*22}" y="228" width="10" height="18" fill="${i%4==1?'#d9e6ee':'#6e2a27'}"/><rect x="${656+i*22}" y="260" width="10" height="20" fill="#6e2a27"/>`).join('')}
<rect x="862" y="196" width="50" height="104" fill="#d0705a"/><path d="M858 196Q887 150 916 196Z" fill="#4a5560"/><path d="M887 160V136" stroke="#4a5560" stroke-width="4"/><rect x="881" y="216" width="12" height="20" rx="6" fill="#6e2a27"/>
<rect x="580" y="298" width="350" height="16" fill="#a54d42"/></g>
<g data-d="3">${town}<rect y="440" width="1200" height="200" fill="#6ea6c8"/>${rip}
<path d="M40 430H1010V520H40Z" fill="#b0413e"/><path d="M30 424H1020V440H30Z" fill="#c9654f"/>${[90,236,382,528,674,820].map(arch).join('')}
<rect x="1004" y="330" width="30" height="190" fill="#f6efe2"/><rect x="1062" y="330" width="30" height="190" fill="#f6efe2"/><rect x="1034" y="400" width="28" height="120" fill="#e9dcc6"/><path d="M1038 520V450Q1048 432 1058 450V520Z" fill="#5a4a44"/>
<path d="M1000 330Q1019 280 1038 330Z" fill="#3d4652"/><path d="M1058 330Q1077 280 1096 330Z" fill="#3d4652"/><path d="M1019 292V268M1077 292V268" stroke="#3d4652" stroke-width="4"/></g>
<g data-d="4"><path d="M0 640V600Q160 570 300 610T620 640Z" fill="#2f5a3d"/>${blob(60,590,60,'#2f5a3d')}${blob(150,610,48,'#3b6b4a')}</g>`}};
if(typeof module!=='undefined')module.exports=SCENES;

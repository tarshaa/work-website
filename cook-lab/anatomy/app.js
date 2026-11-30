'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const examples={campaign:{name:'Campaign',src:'assets/flora/campaign.webp',title:'An editorial product story',subject:'An editorial beauty portrait with a white skincare tube in the foreground, a white pleated blouse and a quiet gray studio background.',style:'Soft directional studio light, restrained neutral colors, realistic skin texture, a clean foreground and shallow depth of field.',motion:'Slowly push toward the product while keeping the portrait composition steady.'},product:{name:'Product',src:'assets/flora/product.webp',title:'A study in light and form',subject:'A single white skincare tube standing on a pale surface, framed with generous negative space.',style:'Directional side lighting, a long soft shadow, cool gray background, matte white packaging and minimal product photography.',motion:'A slow lateral camera move across the product and its shadow.'},portrait:{name:'Portrait',src:'assets/flora/portrait.webp',title:'A quiet editorial portrait',subject:'A close portrait of a person wearing a sculptural white blouse, looking toward the camera.',style:'Sculpted side light, dark neutral background, warm skin tones, subtle shadows and natural photographic texture.',motion:'Gently pull back from the portrait, preserving the face and light.'},detail:{name:'Detail',src:'assets/flora/detail.webp',title:'Texture, up close',subject:'A close-up of white product packaging with black typography, cropped tightly and angled across the frame.',style:'Soft gradients of light, shallow focus, subtle surface texture and a minimal high-contrast composition.',motion:'Move slowly across the lettering and the curve of the packaging.'}};
Object.assign(examples,{
couture:{name:'Color in motion',src:'assets/flora/color-couture.webp',subject:'A fashion model in a sculptural gown of translucent orange, blue and crimson fabric, photographed from a low angle.',style:'Layers of sheer fabric with vivid contrasting edges, a pale backdrop, soft studio light and a sweeping train.',motion:'Slowly pull back to reveal the sweeping fabric and full silhouette.'},
horse:{name:'Orange & indigo',src:'assets/flora/horse.webp',subject:'A deep indigo horse in profile wearing a bright orange bridle, framed against an orange paneled wall.',style:'Saturated complementary colors, sculptural texture, precise metal details and a dramatic luxury campaign composition.',motion:'A gentle camera push toward the bridle and textured surface.'},
butterfly:{name:'Violet campaign',src:'assets/flora/butterfly.webp',subject:'A purple butterfly rests on a raised hand with violet nails, a gemstone ring and a sparkling bracelet.',style:'Monochrome violet background, warm skin tones, delicate wing texture, luminous jewelry and elegant editorial lighting.',motion:'Gently drift upward from the jewelry toward the butterfly.'},
fabric:{name:'An imagined world',src:'assets/flora/fabric-world.webp',subject:'A person in a pale sculptural coat walks through a surreal forest of oversized blue textured trees.',style:'Cool blue organic forms, pale sand, crisp sunlight, long shadows and cinematic fashion world-building.',motion:'A slow lateral camera glide through the blue forest, following the walking figure.'},
floating:{name:'Floating form',src:'assets/flora/floating.webp',subject:'A cream knitted sweater floats above a studio floor, its sleeves and hem suspended in a soft sculptural shape.',style:'Warm light passing through knit fabric, a muted gray background, soft shadows and meticulous material detail.',motion:'Slowly orbit the floating sweater to reveal its knit texture and shape.'},
neon:{name:'Material system',src:'assets/flora/neon-detail.webp',subject:'Repeating rows of lime-green padded forms, orange lattice structures and taut yellow cords in a technical material study.',style:'Electric lime and orange, translucent surfaces, intricate mesh, strong diagonal rhythm and precise product detail.',motion:'A lateral tracking move across the repeating rows and material layers.'}
});
examples.dunes={name:'Desert stage',src:'assets/flora/dunes.webp',subject:'Rippling sand dunes extend toward a dark mountain ridge beneath a vivid sunset sky.',style:'Long diagonal shadows, textured sand, warm coral clouds and deep violet-blue sky. A wide landscape composition for an atmospheric scene.',motion:'A slow forward glide over the rippled sand toward the mountain silhouette.'};
const icpExamples=[{id:'couture',label:'Fashion designers'},{id:'horse',label:'Brand designers'},{id:'butterfly',label:'Marketers'},{id:'neon',label:'Art directors'},{id:'fabric',label:'Filmmakers'},{id:'portrait',label:'Photographers'},{id:'product',label:'Product designers'},{id:'campaign',label:'Beauty brands'},{id:'dunes',label:'Set designers'}];
function renderExamples(){const wrap=$('.examples');wrap.replaceChildren(...icpExamples.map(({id,label})=>{const e=examples[id],b=document.createElement('button');b.className='example'+(state.example===id?' active':'');b.dataset.example=id;b.setAttribute('aria-pressed',String(state.example===id));b.setAttribute('aria-label',label);const img=document.createElement('img');img.src=e.src;img.alt='';const caption=document.createElement('span');caption.textContent=label;b.append(img,caption);b.onclick=()=>loadSource({...e,id});b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')showStudios(b,id)});b.addEventListener('pointerleave',scheduleHideStudios);b.addEventListener('focus',()=>showStudios(b,id));b.addEventListener('blur',scheduleHideStudios);return b;}));}
let state={example:'couture',source:null,model:'FLUX 3 Image',revealed:false,busy:false,prompt:'',edited:false,title:'',subject:'',style:'',motion:'',motionType:'push',duration:5,enabled:{text:true,image:true,video:true},analysis:null,crop:'detail',filter:'all',selected:null};
let previewTimer=null,previewRunning=false,modelPinned=false;
const previewModels=['FLUX 3 Image','Nano Banana 2.1','GPT Image 2.6 Sunburst','Ideogram 4.6','Krea 3','Recraft V4.1 Pro'];
let studioPopover=null,studioTimer,studioAnchor=null;
let sourceImage=null,sourceToken=0,reverseToken=0,toastTimer,drag=null,pan=null,scale=1,offset={x:0,y:0},moving=false;
const layout={source:{x:755,y:10},text:{x:35,y:10},image:{x:355,y:10},video:{x:755,y:10}},positions=structuredClone(layout),board=$('#board'),viewport=$('#viewport');
for(const [id,p] of Object.entries(positions)){const node=$('#node-'+id);node.style.left=p.x+'px';node.style.top=p.y+'px';}
const delay=ms=>new Promise(r=>setTimeout(r,reduced?0:ms));
function toast(text){$('#toast').textContent=text;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2600);}
function setStatus(t){$('#status').textContent=t;}
function formatModelPrompt(){const a=state.analysis,p=state.subject||'Use the uploaded image as the visual reference. Preserve its subject and spatial arrangement.';const style=(state.study?state.style+'\n\n'+state.study.observed.map(([k,v])=>k+': '+v).join('\n')+'\n\nReconstruction constraints:\n'+state.study.rules.map(([k,v])=>k+': '+v).join('\n'):state.style)||`${a.aspect} composition, ${a.light.toLowerCase()}, ${a.contrast.toLowerCase()} contrast. Retain the reference palette: ${a.palette.join(', ')}.`;
 if(state.model.startsWith('GPT Image'))return `Create an image from this reference.\n\nSubject and composition: ${p}\n\nLook and lighting: ${style}\n\nPreserve the reference framing and material details.`;
 if(state.model.startsWith('Nano Banana'))return `${p} ${style} Keep the reference composition and visual identity consistent; use the supplied image crops as reference details.`;
 return `${p}\n\n${style}\n\nReference-led composition, precise material detail, coherent light and shadow.`;}
function defaultReferenceCrop(){const chosen={couture:1,horse:1,butterfly:1,neon:0,fabric:2,portrait:2,product:0,campaign:1,dunes:0};const index=chosen[state.example];return state.study?.parts[index]?'study:'+index:'detail';}
function clearGraph(){$('#drop-in-canvas').hidden=true;closeModelMenu();reverseToken++;$('#workspace').classList.remove('has-result');state.revealed=false;state.busy=false;state.selected=null;state.edited=false;state.prompt='';state.analysis=null;state.crop=defaultReferenceCrop();state.enabled={text:true,image:true,video:true};state.filter='all';applyFilter();board.classList.remove('revealed','reversing');$$('.output-node').forEach(n=>{n.classList.add('ghost');n.classList.remove('reveal-pop','selected','disabled-node');});$('#reverse').disabled=!sourceImage;$('#reverse').classList.remove('busy');$('#reverse-label').textContent='View workflow';$('#node-count').textContent='Ready to reverse';$('#inspector').hidden=true;pauseMotion();updateEdges();}
async function loadSource(data){if(!data.automatic)stopPreview();const token=++sourceToken;clearGraph();sourceImage=null;$('#reverse').disabled=true;setStatus('Loading image…');try{const img=new Image();img.src=data.src;await img.decode();if(token!==sourceToken)return;if(!img.naturalWidth||img.naturalWidth>20000||img.naturalHeight>20000)throw Error('dimensions');sourceImage=img;state.source=data;state.example=data.id||null;state.study=creativeStudies[state.example]||null;state.crop=defaultReferenceCrop();$('#preview-kind').textContent=state.study?.kind||'Your reference';$('#output-kind').textContent=(state.study?.kind||'Image')+' · Output';$('#explore-breakdown').hidden=!state.study;state.title=data.title||'Your image, in building blocks';state.subject=data.subject||'';state.style=data.style||'';state.motion=data.motion||'A slow push-in using the original still as a motion reference.';state.motionType=data.id==='product'||data.id==='detail'?'pan':data.id==='portrait'?'pull':'push';$('#source-image').src=data.src;slidePreview(data);$('#source-image').alt=data.name;$('#source-image').title=`${data.name} · ${img.naturalWidth} × ${img.naturalHeight} px`;$$('.example').forEach(b=>{const active=b.dataset.example===state.example;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});$('#reverse').disabled=false;setStatus(data.id?'Choose a model, then unpack the process.':'Ready. Uploads use local visual analysis.');fit();if(data.id&&!data.automatic&&!reduced)startPreview();}catch(e){if(token!==sourceToken)return;sourceImage=null;$('#reverse').disabled=true;setStatus('Image could not be loaded. Choose another image.');toast('Unable to read this image. Try a JPG, PNG or WebP.');}}
function normalizeImage(img,max=1200){const c=document.createElement('canvas'),ratio=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));c.width=Math.max(1,Math.round(img.naturalWidth*ratio));c.height=Math.max(1,Math.round(img.naturalHeight*ratio));c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c;}
function cropImage(img,mode='detail',detail=false){if(mode.startsWith('study:')){const part=state.study?.parts[Number(mode.split(':')[1])];if(part)return studyCrop(img,part.box);mode='detail';}if(mode==='full')mode='detail';detail=detail||mode==='detail';const w=img.naturalWidth,h=img.naturalHeight,side=Math.min(w,h)*(detail?.38:.82),c=document.createElement('canvas');c.width=c.height=360;let x=(w-side)/2,y=(h-side)/2;if(mode==='left')x=Math.max(0,w*.22-side/2);if(mode==='right')x=Math.min(w-side,w*.78-side/2);if(mode==='top')y=Math.max(0,h*.23-side/2);if(mode==='detail'&&state.analysis?.salient){x=Math.max(0,Math.min(w-side,state.analysis.salient.x*w-side/2));y=Math.max(0,Math.min(h-side,state.analysis.salient.y*h-side/2));}c.getContext('2d').drawImage(img,x,y,side,side,0,0,360,360);return c.toDataURL('image/png');}
function analyze(img){const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#202020';g.fillRect(0,0,96,96);g.drawImage(img,0,0,96,96);const pixels=g.getImageData(0,0,96,96).data,bins=new Map();let lum=0,lum2=0,left=0,right=0,top=0,bottom=0,warm=0;const zones=Array.from({length:9},()=>({sum:0,sq:0,n:0}));
 for(let y=0;y<96;y++)for(let x=0;x<96;x++){let i=(y*96+x)*4,r=pixels[i],b=pixels[i+2],green=pixels[i+1],v=.2126*r+.7152*green+.0722*b;lum+=v;lum2+=v*v;warm+=r-b;if(x<48)left+=v;else right+=v;if(y<48)top+=v;else bottom+=v;let key=[r>>4,green>>4,b>>4].join(',');const bin=bins.get(key)||{n:0,r:0,g:0,b:0};bin.n++;bin.r+=r;bin.g+=green;bin.b+=b;bins.set(key,bin);const z=zones[Math.floor(y/32)*3+Math.floor(x/32)];z.sum+=v;z.sq+=v*v;z.n++;}
 const sorted=[...bins.values()].sort((a,b)=>b.n-a.n),colors=[];for(const b of sorted){const col=[Math.round(b.r/b.n),Math.round(b.g/b.n),Math.round(b.b/b.n)];if(colors.every(v=>Math.hypot(...v.map((n,i)=>n-col[i]))>36))colors.push(col);if(colors.length===5)break;}if(!colors.length)colors.push([32,32,32]);const palette=colors.map(c=>'#'+c.map(n=>n.toString(16).padStart(2,'0')).join('').toUpperCase());const mean=lum/9216,sd=Math.sqrt(lum2/9216-mean*mean),dLR=(right-left)/4608,dTB=(top-bottom)/4608;let light=Math.max(Math.abs(dLR),Math.abs(dTB))<9?'Even brightness':Math.abs(dLR)>Math.abs(dTB)?`Brighter on the ${dLR>0?'right':'left'}`:`Brighter toward the ${dTB>0?'top':'bottom'}`;const zindex=zones.map(z=>z.sq/z.n-(z.sum/z.n)**2).reduce((best,v,i,arr)=>v>arr[best]?i:best,0);return{palette,brightness:Math.round(mean/255*100),contrast:sd>65?'High':sd>38?'Moderate':'Low',light,temperature:warm/9216>8?'Warm':warm/9216<-8?'Cool':'Neutral',aspect:img.naturalWidth/img.naturalHeight>1.15?'Landscape':img.naturalWidth/img.naturalHeight<.87?'Portrait':'Square',width:img.naturalWidth,height:img.naturalHeight,salient:{x:(zindex%3+.5)/3,y:(Math.floor(zindex/3)+.5)/3}};}
function renderResults(){if(!state.analysis)return;$('#text-preview').textContent=state.study&&!state.edited?state.study.summary:state.prompt;renderStudyReferences();$('#crop-main').src=cropImage(sourceImage,state.crop,state.crop==='detail');$('#motion-image').src=state.source.src;$('.motion-window').dataset.motion=state.motionType;$('#motion-image').style.setProperty('--motion-duration',state.duration+'s');$('.duration').textContent='0:'+String(state.duration).padStart(2,'0');}
async function reverse(){if(!sourceImage||state.busy)return;$('#drop-in-canvas').hidden=true;stopPreview();hideStudios();const token=++reverseToken;$('#workspace').classList.add('has-result');fit();state.busy=true;state.revealed=false;state.selected=null;$('#inspector').hidden=true;$('#reverse').disabled=true;$('#reverse').classList.add('busy');$('#reverse-label').textContent='Reversing';$('#node-count').textContent='Breaking it down…';board.classList.remove('revealed');board.classList.add('reversing');$$('.output-node').forEach(n=>n.classList.add('ghost'));pauseMotion();state.analysis=analyze(sourceImage);if(!state.edited)state.prompt=formatModelPrompt();renderResults();const phases=[['text','Unpacking the creative direction…'],['image','Extracting palette and visual references…'],['video','Adding an optional motion sketch…']];for(const [type,label]of phases){setStatus(label);await delay(440);if(token!==reverseToken)return;const node=$('#node-'+type);node.classList.remove('ghost');node.classList.add('reveal-pop');}await delay(350);if(token!==reverseToken)return;state.busy=false;state.revealed=true;$('#drop-in-canvas').hidden=false;board.classList.remove('reversing');board.classList.add('revealed');$('#reverse').disabled=false;$('#reverse').classList.remove('busy');$('#reverse-label').textContent='Reverse again';$('#node-count').textContent='Inputs → output';setStatus(state.example?'Suggested inputs → target output. Drag nodes to arrange. Click to explore.':'Suggested inputs → target output. Add a subject in the text node.');applyFilter();fit();}
function applyFilter(){const video=state.filter==='video';board.classList.toggle('video-output',video);for(const type of ['text','image'])$('#node-'+type).classList.toggle('muted',!['all','video',type].includes(state.filter));$$('[data-filter]').forEach(b=>{const selected=b.dataset.filter===state.filter;b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected));});updateEdges();}
function updateEdges(){
 const targetId=state.filter==='video'?'video':'source';
 const bounds=id=>{const n=$('#node-'+id),body=n.querySelector('.node-body');return{left:n.offsetLeft+body.offsetLeft,right:n.offsetLeft+body.offsetLeft+body.offsetWidth,top:n.offsetTop+body.offsetTop,bottom:n.offsetTop+body.offsetTop+body.offsetHeight};};
 const anchor=(id,side)=>{const b=bounds(id);return{x:side==='right'?b.right:b.left,y:(b.top+b.bottom)/2};};
 const end=anchor(targetId,'left'),text=anchor('text','right'),ref=anchor('image','right');
 const curve=(a,b)=>{const bend=Math.max(65,Math.abs(b.x-a.x)*.5);return `M${a.x},${a.y} C${a.x+bend},${a.y} ${b.x-bend},${b.y} ${b.x},${b.y}`;};
 // Connections travel beneath the cards on their own canvas layer.
 $('#wire-text').setAttribute('d',curve(text,end));
 $('#wire-image').setAttribute('d',curve(ref,end));$('#wire-video').setAttribute('d','');
 for(const type of ['text','image','video']){$('#node-'+type).classList.toggle('disabled-node',!state.enabled[type]);$('#wire-'+type).classList.toggle('disabled-wire',!state.enabled[type]);}
}
function setTransform(){board.style.transform=`translate(${offset.x}px,${offset.y}px) scale(${scale})`;$('#zoom-value').textContent=Math.round(scale*100)+'%';}
function fit(){updateEdges();if(sourceImage){const stage=$('#image-stage'),ratio=sourceImage.naturalWidth/sourceImage.naturalHeight;$('.main-image-node').style.width=Math.min(420,stage.clientWidth,Math.max(140,stage.clientHeight-60)*ratio)+'px';$('.main-image-content').style.aspectRatio=ratio;}if(drag||pan)return;const w=viewport.clientWidth,h=viewport.clientHeight;
const ids=['text','image',state.filter==='video'?'video':'source'];
const minX=Math.min(...ids.map(id=>positions[id].x)),minY=Math.min(...ids.map(id=>positions[id].y));
const wires=$('#wires').getBBox();
const maxX=Math.max(wires.x+wires.width,...ids.map(id=>positions[id].x+$('#node-'+id).offsetWidth)),maxY=Math.max(wires.y+wires.height,...ids.map(id=>positions[id].y+$('#node-'+id).offsetHeight));
scale=Math.max(.1,Math.min(1.08,(w-48)/(maxX-minX),(h-48)/(maxY-minY))*.85);
offset={x:(w-(maxX-minX)*scale)/2-minX*scale,y:(h-(maxY-minY)*scale)/2-minY*scale};
setTransform();}
function zoom(delta){const old=scale;scale=Math.max(.35,Math.min(1.8,scale+delta));offset.x=viewport.clientWidth/2-(viewport.clientWidth/2-offset.x)*scale/old;offset.y=viewport.clientHeight/2-(viewport.clientHeight/2-offset.y)*scale/old;setTransform();}
function focusNode(type){const p=positions[type];scale=innerWidth<=760?.95:Math.max(scale,.9);offset={x:viewport.clientWidth/2-(p.x+125)*scale,y:viewport.clientHeight/2-(p.y+145)*scale};setTransform();}
function inspectorSelect(select,label){
 const wrap=document.createElement('div');wrap.className='inspector-select';
 const trigger=document.createElement('button');trigger.type='button';trigger.id=select.id+'-trigger';trigger.className='inspector-select-trigger';trigger.setAttribute('aria-label',label);trigger.setAttribute('aria-haspopup','listbox');trigger.setAttribute('aria-expanded','false');
 const value=document.createElement('span'),chevron=document.createElement('span');chevron.className='control-chevron';chevron.setAttribute('aria-hidden','true');trigger.append(value,chevron);
 const menu=document.createElement('div');menu.className='inspector-select-menu';menu.id=select.id+'-options';menu.role='listbox';menu.setAttribute('aria-label',label);menu.hidden=true;trigger.setAttribute('aria-controls',menu.id);
 const close=(focus=false)=>{menu.hidden=true;trigger.setAttribute('aria-expanded','false');if(focus)trigger.focus();};
 const options=[...select.options].map(option=>{const b=document.createElement('button');b.type='button';b.role='option';b.tabIndex=-1;b.dataset.value=option.value;b.textContent=option.textContent;b.onclick=()=>{select.value=option.value;select.dispatchEvent(new Event('change'));sync();close(true);};menu.append(b);return b;});
 const sync=()=>{value.textContent=select.selectedOptions[0].textContent;options.forEach(b=>b.setAttribute('aria-selected',String(b.dataset.value===select.value)));};
 const open=()=>{document.querySelectorAll('.inspector-select-menu').forEach(m=>{m.hidden=true;m.previousElementSibling.setAttribute('aria-expanded','false');});menu.hidden=false;trigger.setAttribute('aria-expanded','true');options.find(b=>b.dataset.value===select.value).focus();menu.scrollIntoView({block:'nearest'});};
 trigger.onclick=()=>menu.hidden?open():close();trigger.onkeydown=e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();open();}};
 menu.onkeydown=e=>{const i=options.indexOf(document.activeElement);if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();options[e.key==='Home'?0:e.key==='End'?options.length-1:(i+(e.key==='ArrowDown'?1:-1)+options.length)%options.length].focus();}if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true);}if(e.key==='Tab')close();};
 wrap.addEventListener('focusout',e=>{if(!wrap.contains(e.relatedTarget))close();});select.hidden=true;wrap.append(select,trigger,menu);sync();return wrap;
}
function addField(label,element){const l=document.createElement('label');l.className='field-label';l.textContent=label;const isSelect=element.tagName==='SELECT';if(element.id)l.htmlFor=element.id+(isSelect?'-trigger':'');$('#inspector-fields').append(l,isSelect?inspectorSelect(element,label):element);}

function populateInspector(type){if(moving)return;if(!state.revealed){toast('Reverse the image to explore its nodes.');return;}state.selected=type;$$('.node').forEach(n=>n.classList.toggle('selected',n.dataset.node===type));$('#inspector').hidden=false;$('#inspector-type').textContent=type[0].toUpperCase()+type.slice(1);$('#inspector-fields').replaceChildren();$('#copy-node').textContent=type==='text'?'Copy prompt':type==='image'?'Copy palette':'Copy direction';const a=state.analysis;
 if(type==='source'){renderOutputStudy();return;}
 if(type==='text'){$('#inspector-title').textContent='The idea, in words.';$('#inspector-explanation').textContent='A text node tells an image model what to make. Edit this instruction to change the direction.';if(!state.example){const subject=document.createElement('input');subject.id='subject-input';subject.placeholder='What is in your image?';subject.value=state.subject;subject.onchange=()=>{state.subject=subject.value;state.edited=false;state.prompt=formatModelPrompt();renderResults();openInspector('text');};addField('Subject',subject);}const area=document.createElement('textarea');area.id='prompt-editor';area.value=state.prompt;area.oninput=()=>{state.prompt=area.value;state.edited=true;$('#text-preview').textContent=state.prompt;};addField('Prompt',area);const help=document.createElement('p');help.className='field-help';help.textContent=state.example?'Example description + measured visual properties.':'Subject is supplied by you; visual properties are measured locally.';$('#inspector-fields').append(help);$('#inspector-note').textContent=state.model+' · recipe only';}
 if(type==='image'){$('#inspector-title').textContent='The look, as reference.';$('#inspector-explanation').textContent='Image nodes hold visual evidence. These crops and colors come directly from your source image.';const swatches=document.createElement('div');swatches.className='swatches';for(const color of a.palette){const b=document.createElement('button');b.className='swatch';const i=document.createElement('i');i.style.background=color;b.append(i,document.createTextNode(color));b.onclick=()=>copyText(color,'Color copied');swatches.append(b);}addField('Colors',swatches);const obs=document.createElement('div');obs.className='observations';for(const [key,val]of [['Framing',a.aspect],['Brightness',a.brightness+'%'],['Contrast',a.contrast],['Color balance',a.temperature]]){const row=document.createElement('div'),name=document.createElement('span');name.textContent=key;row.append(name,document.createTextNode(val));obs.append(row);}addField('Image properties',obs);const select=document.createElement('select');select.id='crop-select';for(const [value,label]of [['detail','Highest-detail region'],['center','Center'],['left','Left'],['right','Right'],['top','Top']]){const op=new Option(label,value);select.add(op);}if(state.study)state.study.parts.forEach((p,i)=>select.add(new Option(p.name,'study:'+i)));select.value=state.crop;select.onchange=()=>{state.crop=select.value;renderResults();};addField('Reference crop',select);$('#inspector-note').textContent='Reference crops, not generated images.';}
 if(type==='video'){$('#inspector-title').textContent='A next step, in motion.';$('#inspector-explanation').textContent='A video node combines an image with a motion instruction. This optional sketch shows how the still could move.';const area=document.createElement('textarea');area.id='motion-editor';area.value=state.motion;area.style.minHeight='90px';area.oninput=()=>state.motion=area.value;addField('Motion prompt',area);const sel=document.createElement('select');sel.id='motion-type';for(const [v,l]of [['push','Slow push-in'],['pan','Lateral pan'],['pull','Gentle pull-back']])sel.add(new Option(l,v));sel.value=state.motionType;sel.onchange=()=>{state.motionType=sel.value;renderResults();};addField('Preview movement',sel);const dur=document.createElement('select');dur.id='motion-duration';for(const n of [3,5,8])dur.add(new Option(n+' seconds',n));dur.value=state.duration;dur.onchange=()=>{state.duration=Number(dur.value);renderResults();};addField('Duration',dur);const play=document.createElement('button');play.className='secondary play-preview';play.textContent=$('.motion-window').classList.contains('playing')?'Pause motion sketch':'Play motion sketch';play.setAttribute('aria-pressed',String($('.motion-window').classList.contains('playing')));play.onclick=toggleMotion;$('#inspector-fields').append(play);$('#inspector-note').textContent='Animated still · not AI-generated video.';}
 if(state.study&&type==='text'){addStudySections('Visible evidence',state.study.observed);addStudySections('Proposed rules',state.study.rules);}if(state.study&&type==='image')addStudySections('Why these references',state.study.parts.map(p=>[p.name,p.why]));
 if(type==='video')return;const enabled=document.createElement('label');enabled.className='enabled-control';const check=document.createElement('input');check.type='checkbox';check.setAttribute('role','switch');check.checked=state.enabled[type];check.onchange=()=>{state.enabled[type]=check.checked;updateEdges();setStatus(check.checked?'Node included in the recipe.':'Node excluded from the exported recipe.');};enabled.append(check,document.createTextNode('Include in recipe'));$('#inspector-fields').append(enabled);}
async function copyText(t,msg='Copied'){try{await navigator.clipboard.writeText(t);toast(msg);}catch{toast('Clipboard unavailable. Select and copy the text manually.');}}
function syncMotionButton(){const b=$('.play-preview');if(b){const playing=$('.motion-window').classList.contains('playing');b.textContent=playing?'Pause motion sketch':'Play motion sketch';b.setAttribute('aria-pressed',String(playing));}}
function pauseMotion(){$('.motion-window').classList.remove('playing');$('#play-motion').textContent='▶';$('#play-motion').setAttribute('aria-label','Play motion sketch');syncMotionButton();}
function toggleMotion(){if(!state.revealed)return;const playing=$('.motion-window').classList.toggle('playing');$('#play-motion').textContent=playing?'Ⅱ':'▶';$('#play-motion').setAttribute('aria-label',playing?'Pause motion sketch':'Play motion sketch');syncMotionButton();}
async function upload(file){if(!file)return;if(!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type)){toast('Choose a JPG, PNG, WebP or GIF image.');return;}if(file.size>15*1024*1024){toast('Please choose an image under 15 MB.');return;}const reader=new FileReader();reader.onerror=()=>toast('This file could not be read.');reader.onload=()=>loadSource({name:file.name,src:reader.result});reader.readAsDataURL(file);}
function exportRecipe(){if(!state.revealed)return;const nodes=[];if(state.enabled.text)nodes.push({id:'text',type:'text',role:'input',prompt:state.prompt,model:state.model,position:positions.text});if(state.enabled.image)nodes.push({id:'image',type:'image',role:'visual reference input',analysis:state.analysis,crop:state.crop,image:cropImage(sourceImage,state.crop,state.crop==='detail'),position:positions.image});const video=state.filter==='video';nodes.push(video?{id:'output',type:'video',role:'output motion sketch',prompt:state.motion,sketch:state.motionType,duration:state.duration,position:positions.video,reference:normalizeImage(sourceImage).toDataURL('image/jpeg',.86)}:{id:'output',type:'image',role:'target output',name:state.source.name,image:normalizeImage(sourceImage).toDataURL('image/jpeg',.86),position:positions.source});const edges=['text','image'].filter(id=>state.enabled[id]).map(id=>[id,'output']);const result={name:'FLORA Reverse recipe',version:2,creativeStudy:state.study?{kind:state.study.kind,summary:state.study.summary,observed:state.study.observed,proposedRules:state.study.rules,referenceParts:state.study.parts,rebuildSteps:state.study.steps}:null,analysis:state.example?'authored example + local visual measurements':'local pixel measurements + user description',disclaimer:'Suggested reconstruction. No generation or vision-model calls were made. Not an importable native FLORA project.',model:state.model,nodes,edges:edges.map(([from,to])=>({from,to}))};const url=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='flora-reverse-recipe.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Recipe exported as JSON.');}
$$('.example').forEach(b=>b.onclick=()=>{const id=b.dataset.example;loadSource({...examples[id],id});});$('#upload-top').onclick=$('#replace-image').onclick=()=>$('#file-input').click();$('#file-input').onchange=e=>{upload(e.target.files[0]);e.target.value='';};$('#reverse').onclick=reverse;function chooseModel(value,automatic=false){if(!automatic)modelPinned=true;state.model=value;$('#model-value').textContent=value;$$('[data-model]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.model===value)));if(state.revealed){if(!state.edited)state.prompt=formatModelPrompt();renderResults();if(state.selected)openInspector(state.selected);}if(automatic){if(!reduced)$('#model-value').animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:350,easing:'ease-out'});}else{setStatus('Reconstruction model selected · recipe only.');closeModelMenu(true);}}
function closeModelMenu(restoreFocus=false){$('#model-menu').hidden=true;$('#model').setAttribute('aria-expanded','false');if(restoreFocus)$('#model').focus();}
function openModelMenu(){const menu=$('#model-menu');menu.hidden=false;$('#model').setAttribute('aria-expanded','true');menu.querySelector('[aria-selected="true"]').focus();}
$('#model').onclick=()=>$('#model-menu').hidden?openModelMenu():closeModelMenu(true);$('#model').onkeydown=e=>{if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();openModelMenu();}};$$('[data-model]').forEach(b=>b.onclick=()=>chooseModel(b.dataset.model));$('#model-menu').onkeydown=e=>{const options=$$('[data-model]'),i=options.indexOf(document.activeElement);if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();options[e.key==='Home'?0:e.key==='End'?options.length-1:(i+(e.key==='ArrowDown'?1:-1)+options.length)%options.length].focus();}if(e.key==='Escape'){e.stopPropagation();closeModelMenu(true);}if(e.key==='Tab')closeModelMenu();};document.addEventListener('pointerdown',e=>{if(!e.target.closest('.model-control'))closeModelMenu();});
$$('[data-filter]').forEach(b=>b.onclick=()=>{state.filter=b.dataset.filter;applyFilter();if(state.filter==='all'||state.filter==='video')fit();else focusNode(state.filter);});
$$('.output-node').forEach(n=>{n.onclick=e=>{if(e.target.closest('#play-motion,#copy-prompt-inline'))return;openInspector(n.dataset.node);};n.onkeydown=e=>{if(e.target!==n)return;if(e.key==='Enter'||e.key===' '){e.preventDefault();openInspector(n.dataset.node);}if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();const p=positions[n.dataset.node],d=e.shiftKey?30:10;p.x+=e.key==='ArrowLeft'?-d:e.key==='ArrowRight'?d:0;p.y+=e.key==='ArrowUp'?-d:e.key==='ArrowDown'?d:0;n.style.left=p.x+'px';n.style.top=p.y+'px';updateEdges();}};});$('#play-motion').onclick=e=>{e.stopPropagation();toggleMotion();};$('#close-inspector').onclick=()=>{$('#inspector').hidden=true;$$('.node').forEach(n=>n.classList.remove('selected'));state.selected=null;};$('#copy-node').onclick=()=>copyText(state.selected==='source'?studyText():state.selected==='text'?state.prompt:state.selected==='image'?state.analysis.palette.join(', '):state.motion);$('#zoom-in').onclick=()=>zoom(.1);$('#zoom-out').onclick=()=>zoom(-.1);$('#fit').onclick=fit;$('#reset-layout').onclick=()=>{for(const id of Object.keys(layout)){positions[id]={...layout[id]};$('#node-'+id).style.left=positions[id].x+'px';$('#node-'+id).style.top=positions[id].y+'px';}updateEdges();fit();};
// Move whole cards; nested controls keep their normal click behavior.
const nodeControls='button,input,textarea,select,a,[contenteditable="true"]';
let suppressNodeClick=null;
board.addEventListener('click',e=>{if(suppressNodeClick&&e.target.closest('.node')===suppressNodeClick){e.preventDefault();e.stopImmediatePropagation();suppressNodeClick=null;}},true);
$$('.node').forEach(node=>{
 node.addEventListener('dragstart',e=>e.preventDefault());
 node.addEventListener('pointerdown',e=>{
  if(e.button!==0||!e.isPrimary||drag||pan||e.target.closest(nodeControls)||state.busy)return;
  e.preventDefault();e.stopPropagation();moving=false;suppressNodeClick=null;
  node.focus({preventScroll:true});
  const rendered=board.getBoundingClientRect(),view=viewport.getBoundingClientRect();
  scale=rendered.width/board.offsetWidth;offset={x:rendered.left-view.left,y:rendered.top-view.top};
  viewport.classList.add('dragging');setTransform();
  positions[node.dataset.node]={x:node.offsetLeft,y:node.offsetTop};
  drag={id:node.dataset.node,x:e.clientX,y:e.clientY,start:{...positions[node.dataset.node]},node,pointerId:e.pointerId};
  node.setPointerCapture(e.pointerId);
 });
 node.addEventListener('lostpointercapture',endPointer);
});
viewport.addEventListener('pointerdown',e=>{
 if(e.target.closest('.node')||e.button!==0||!e.isPrimary||drag||pan)return;
 pan={x:e.clientX,y:e.clientY,start:{...offset},pointerId:e.pointerId};
 viewport.setPointerCapture(e.pointerId);viewport.classList.add('dragging');
});
window.addEventListener('pointermove',e=>{
 if(drag&&e.pointerId===drag.pointerId){
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!moving&&Math.hypot(dx,dy)<4)return;
  moving=true;drag.node.classList.add('dragging-node');viewport.classList.add('dragging');
  positions[drag.id]={x:drag.start.x+dx/scale,y:drag.start.y+dy/scale};
  drag.node.style.left=positions[drag.id].x+'px';drag.node.style.top=positions[drag.id].y+'px';updateEdges();
 }else if(pan&&e.pointerId===pan.pointerId){
  offset={x:pan.start.x+e.clientX-pan.x,y:pan.start.y+e.clientY-pan.y};setTransform();
 }
});
function endPointer(e){
 if(drag&&(!e||e.pointerId===undefined||e.pointerId===drag.pointerId)){
  const finished=drag;drag=null;
  if(moving)suppressNodeClick=finished.node;
  finished.node.classList.remove('dragging-node');
  if(finished.node.hasPointerCapture(finished.pointerId))finished.node.releasePointerCapture(finished.pointerId);
 }
 if(pan&&(!e||e.pointerId===undefined||e.pointerId===pan.pointerId)){
  const finished=pan;pan=null;
  if(viewport.hasPointerCapture(finished.pointerId))viewport.releasePointerCapture(finished.pointerId);
 }
 if(!drag&&!pan){viewport.classList.remove('dragging');moving=false;}
}
window.addEventListener('pointerup',endPointer);window.addEventListener('pointercancel',endPointer);window.addEventListener('blur',()=>endPointer());
viewport.addEventListener('lostpointercapture',endPointer);
viewport.addEventListener('wheel',e=>{e.preventDefault();if(e.ctrlKey||e.metaKey)zoom(e.deltaY<0?.06:-.06);else{offset.x-=e.deltaX;offset.y-=e.deltaY;setTransform();}},{passive:false});
let dragDepth=0;window.addEventListener('dragenter',e=>{if(!e.dataTransfer.types.includes('Files'))return;e.preventDefault();dragDepth++;$('#drop-overlay').classList.add('visible');});window.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault();});window.addEventListener('dragleave',e=>{if(!e.dataTransfer.types.includes('Files'))return;dragDepth--;if(dragDepth<=0)$('#drop-overlay').classList.remove('visible');});window.addEventListener('drop',e=>{if(!e.dataTransfer.types.includes('Files'))return;e.preventDefault();dragDepth=0;$('#drop-overlay').classList.remove('visible');upload(e.dataTransfer.files[0]);});
$('.close-dialog').onclick=$('#help-done').onclick=()=>$('#help').close();window.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#help').open)$('#close-inspector').click();});window.addEventListener('resize',fit);document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseMotion();});
updateEdges();

$('#stage-replace').onclick=$('#main-image-button').onclick=()=>$('#file-input').click();$('#back-to-image').onclick=()=>{clearGraph();if(state.example&&!reduced)startPreview();};$('#copy-prompt-inline').onclick=e=>{e.stopPropagation();copyText(state.prompt,'Prompt copied');};renderExamples();loadSource({...examples.couture,id:'couture',automatic:true});if(!reduced)startPreview();else stopPreview();

// Editorial node annotations, anchored to the live card rather than the pointer.
const annotation=document.createElement('div');annotation.id='node-annotation';annotation.className='node-annotation';annotation.role='tooltip';annotation.hidden=true;
const annotationType=document.createElement('span'),annotationTitle=document.createElement('span'),annotationDetail=document.createElement('span');annotationType.className='annotation-type';annotationTitle.className='annotation-title';annotationDetail.className='annotation-detail';annotation.append(annotationType,annotationTitle,annotationDetail);document.body.append(annotation);
let annotatedNode=null,annotationTimer,annotationExitTimer,annotationFrame;
function hideAnnotation(){
 clearTimeout(annotationTimer);clearTimeout(annotationExitTimer);cancelAnimationFrame(annotationFrame);
 annotation.classList.remove('is-visible');board.classList.remove('annotation-focus');
 if(annotatedNode){annotatedNode.removeAttribute('aria-describedby');annotatedNode.classList.remove('annotation-target');}annotatedNode=null;
 annotationExitTimer=setTimeout(()=>{annotation.hidden=true;},360);
}
function showAnnotation(node){
 clearTimeout(annotationTimer);if(!state.revealed||drag||pan||!$('#inspector').hidden)return;
 if(annotatedNode===node){clearTimeout(annotationExitTimer);annotation.classList.add('is-visible');return;}
 const type=node.dataset.node,details={text:['Text','Text prompt','Subject · light · composition'],image:['Image','Image reference','Crop + color from your image'],source:['Output','Final output','Target for this reconstruction'],video:['Video','Motion sketch',state.duration+' seconds · animated still']};
 const content=details[type];hideAnnotation();clearTimeout(annotationExitTimer);annotatedNode=node;node.classList.add('annotation-target');board.classList.add('annotation-focus');annotationType.textContent=content[0];annotationTitle.textContent=content[1];annotationDetail.textContent=content[2];node.setAttribute('aria-describedby',annotation.id);annotation.hidden=false;
 const r=node.getBoundingClientRect(),v=viewport.getBoundingClientRect(),w=annotation.offsetWidth,h=annotation.offsetHeight;
 const above=r.bottom+36+h>Math.min(v.bottom,innerHeight-16);
 annotation.classList.toggle('above',above);
 annotation.style.left=Math.max(16,Math.min(r.left+24,innerWidth-w-16))+'px';
 annotation.style.top=Math.max(16,Math.min(above?r.top-h-36:r.bottom+36,innerHeight-h-16))+'px';
 annotationFrame=requestAnimationFrame(()=>{annotationFrame=requestAnimationFrame(()=>{if(annotatedNode===node)annotation.classList.add('is-visible');});});
}
$$('#board .node').forEach(node=>{node.addEventListener('pointerenter',e=>{clearTimeout(annotationTimer);if(e.pointerType==='mouse')annotationTimer=setTimeout(()=>showAnnotation(node),100);});node.addEventListener('pointerleave',()=>{clearTimeout(annotationTimer);annotationTimer=setTimeout(hideAnnotation,140);});node.addEventListener('focus',()=>{if(node.matches(':focus-visible'))showAnnotation(node);});node.addEventListener('blur',hideAnnotation);node.addEventListener('pointerdown',hideAnnotation);});
annotation.addEventListener('pointerenter',()=>clearTimeout(annotationTimer));annotation.addEventListener('pointerleave',hideAnnotation);
window.addEventListener('resize',hideAnnotation);viewport.addEventListener('wheel',hideAnnotation);document.addEventListener('pointerdown',e=>{if(!e.target.closest('.node-annotation'))hideAnnotation();document.querySelectorAll('.inspector-select').forEach(w=>{if(!w.contains(e.target)){w.querySelector('.inspector-select-menu').hidden=true;w.querySelector('.inspector-select-trigger').setAttribute('aria-expanded','false');}});});
window.addEventListener('keydown',e=>{if(e.key==='Escape')hideAnnotation();});

// Let the canvas follow the height of the wrapping example library.
const chromeObserver=new ResizeObserver(()=>{const height=$('.app-header').offsetHeight+$('.examples-bar').offsetHeight;document.documentElement.style.setProperty('--app-chrome-height',height+'px');fit();});
chromeObserver.observe($('.app-header'));chromeObserver.observe($('.examples-bar'));
const nodeSizeObserver=new ResizeObserver(updateEdges);
$$('#board .node-body').forEach(node=>nodeSizeObserver.observe(node));

// Authored studies expose evidence separately from suggested reconstruction decisions.
function studyCrop(img,box){const [x,y,w,h]=box,c=document.createElement('canvas');c.width=360;c.height=Math.max(1,Math.round(360*h*img.naturalHeight/(w*img.naturalWidth)));c.getContext('2d').drawImage(img,x*img.naturalWidth,y*img.naturalHeight,w*img.naturalWidth,h*img.naturalHeight,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.88);}
function renderStudyReferences(){const wrap=$('#reference-parts');wrap.replaceChildren();if(!state.study)return;state.study.parts.forEach((part,i)=>{const b=document.createElement('button');b.type='button';b.className='reference-part';b.setAttribute('aria-label','Use '+part.name+' reference');b.setAttribute('aria-pressed',String(state.crop==='study:'+i));const im=document.createElement('img');im.src=studyCrop(sourceImage,part.box);im.alt='';const name=document.createElement('span');name.textContent=part.name;b.append(im,name);b.onclick=()=>{state.crop='study:'+i;renderResults();};wrap.append(b);});}
function addStudySections(title,rows){const heading=document.createElement('h3');heading.className='study-section-title';heading.textContent=title;$('#inspector-fields').append(heading);for(const [name,text] of rows){const detail=document.createElement('details');detail.className='study-detail';const summary=document.createElement('summary');summary.textContent=name;const p=document.createElement('p');p.textContent=text;detail.append(summary,p);$('#inspector-fields').append(detail);}}
function studyText(){return state.study?[state.study.kind,state.study.summary,...state.study.observed.map(r=>r.join(': ')),...state.study.rules.map(r=>r.join(': ')),...state.study.steps.map(r=>r.join(': '))].join('\n\n'):state.prompt;}
function renderOutputStudy(){const st=state.study;$('#inspector-type').textContent='Output';$('#inspector-title').textContent=st?.kind||'Target output';$('#inspector-explanation').textContent=st?.summary||'The reference you are working back from.';$('#copy-node').textContent='Copy breakdown';if(st){addStudySections('Rebuilding sequence',st.steps);addStudySections('System rules',st.rules);}$('#inspector-note').textContent='Authored reconstruction study · not the original workflow.';}
$('#explore-breakdown').onclick=e=>{e.stopPropagation();openInspector('source');};
$('#node-source').addEventListener('click',e=>{if(!e.target.closest('button')&&state.revealed&&state.study)openInspector('source');});
$('#node-source').addEventListener('keydown',e=>{if(e.target===e.currentTarget&&(e.key==='Enter'||e.key===' ')){e.preventDefault();openInspector('source');}});
function slidePreview(data){
 const hero=$('#hero-image'),frame=$('#main-image-button');
 frame.querySelectorAll('.preview-outgoing').forEach(image=>image.remove());
 hero.getAnimations().forEach(animation=>animation.cancel());
 const animate=!reduced&&hero.getAttribute('src')!==data.src;
 if(animate){
  const outgoing=hero.cloneNode();outgoing.removeAttribute('id');outgoing.className='preview-outgoing';outgoing.alt='';outgoing.setAttribute('aria-hidden','true');frame.append(outgoing);
  outgoing.animate([{transform:'translateX(0)'},{transform:'translateX(-100%)'}],{duration:650,easing:'cubic-bezier(.22,.7,.25,1)',fill:'forwards'}).finished.then(()=>outgoing.remove(),()=>outgoing.remove());
 }
 hero.src=data.src;hero.alt=data.name;
 if(animate)hero.animate([{transform:'translateX(100%)'},{transform:'translateX(0)'}],{duration:650,easing:'cubic-bezier(.22,.7,.25,1)'});
}
function stopPreview(){clearInterval(previewTimer);previewTimer=null;previewRunning=false;}
function startPreview(){stopPreview();previewRunning=true;previewTimer=setInterval(()=>{if(document.hidden||state.busy||state.revealed||!$('#model-menu').hidden||$('#help').open)return;const index=icpExamples.findIndex(e=>e.id===state.example),next=icpExamples[(index+1)%icpExamples.length];if(!modelPinned)chooseModel(previewModels[(previewModels.indexOf(state.model)+1)%previewModels.length],true);loadSource({...examples[next.id],id:next.id,automatic:true});},5000);}
// Brand-design usage copy supplied by the user; other roles remain editorial examples.
function hideStudios(){clearTimeout(studioTimer);if(studioPopover)studioPopover.hidden=true;if(studioAnchor)studioAnchor.removeAttribute('aria-describedby');studioAnchor=null;}
function scheduleHideStudios(){clearTimeout(studioTimer);studioTimer=setTimeout(()=>{if(studioPopover?.contains(document.activeElement))return;hideStudios();},160);}
function showStudios(button,id){clearTimeout(studioTimer);if(!studioPopover){studioPopover=document.createElement('div');studioPopover.id='studio-popover';studioPopover.className='studio-popover used-by-popover';document.body.append(studioPopover);studioPopover.addEventListener('pointerenter',()=>clearTimeout(studioTimer));studioPopover.addEventListener('pointerleave',scheduleHideStudios);studioPopover.addEventListener('focusout',scheduleHideStudios);}studioPopover.replaceChildren();const names=(roleStudios[id]||[]).map(key=>studioDirectory[key].name).join(', ');studioPopover.setAttribute('aria-label','Used by '+names);const label=document.createElement('div'),list=document.createElement('div');label.className='used-by-label';label.textContent='USED BY';list.className='used-by-names';list.textContent=names;studioPopover.append(label,list);studioPopover.hidden=false;if(studioAnchor)studioAnchor.removeAttribute('aria-describedby');studioAnchor=button;button.setAttribute('aria-describedby',studioPopover.id);const r=button.getBoundingClientRect();studioPopover.style.left=Math.max(8,Math.min(r.left+r.width/2-studioPopover.offsetWidth/2,innerWidth-studioPopover.offsetWidth-8))+'px';const above=r.top-studioPopover.offsetHeight-9;studioPopover.style.top=Math.max(8,Math.min(above>=8?above:r.bottom+9,innerHeight-studioPopover.offsetHeight-8))+'px';}
window.addEventListener('resize',hideStudios);window.addEventListener('scroll',hideStudios,true);document.addEventListener('keydown',e=>{if(e.key==='Escape')hideStudios();});

// Keep the native dotted cursor as a fallback; animate only on mouse-driven canvas surfaces.
const cursorMotionPreference=matchMedia('(prefers-reduced-motion: reduce)');
const sandboxCursor=document.createElement('div');
sandboxCursor.id='sandbox-cursor';sandboxCursor.hidden=true;sandboxCursor.setAttribute('aria-hidden','true');
const cursorArtwork=document.createElement('img');cursorArtwork.src='assets/dotted-plus.svg';cursorArtwork.alt='';sandboxCursor.append(cursorArtwork);document.body.append(sandboxCursor);
let cursorSurface=null;
function hideSandboxCursor(){sandboxCursor.hidden=true;cursorSurface?.classList.remove('rotating-cursor-target');cursorSurface=null;}
function moveSandboxCursor(e){
 if(e.pointerType!=='mouse'||e.buttons||cursorMotionPreference.matches){hideSandboxCursor();return;}
 const target=document.elementFromPoint(e.clientX,e.clientY);
 if(target!==cursorSurface){
  hideSandboxCursor();
  if(!target?.closest('#workspace')||!getComputedStyle(target).cursor.includes('dotted-plus.svg'))return;
  cursorSurface=target;cursorSurface.classList.add('rotating-cursor-target');
 }
 if(!cursorSurface)return;
 sandboxCursor.style.transform=`translate3d(${e.clientX-16}px,${e.clientY-16}px,0)`;
 sandboxCursor.hidden=false;
}
window.addEventListener('pointermove',moveSandboxCursor,{passive:true});
window.addEventListener('pointerup',moveSandboxCursor,{passive:true});
window.addEventListener('pointerdown',hideSandboxCursor,{passive:true});
window.addEventListener('pointerout',e=>{if(!e.relatedTarget)hideSandboxCursor();});
window.addEventListener('blur',hideSandboxCursor);
window.addEventListener('scroll',hideSandboxCursor,true);
document.addEventListener('visibilitychange',hideSandboxCursor);
cursorMotionPreference.addEventListener('change',hideSandboxCursor);

// Emphasize useful reconstruction vocabulary without changing editable prompt text.
function highlightPhrases(target,text){
 const phrases=['text node','image model','visual evidence','motion instruction','reference-led composition','material detail','light and shadow','negative space','color palette','depth of field','soft shadows','side lighting','silhouette','composition','typography','lighting','texture','identity','contrast','palette','translucent','transparency',...(state.study?.observed||[]).map(r=>r[0]),...(state.study?.rules||[]).map(r=>r[0])];
 const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const pattern=new RegExp('\\b(?:'+[...new Set(phrases)].sort((a,b)=>b.length-a.length).map(escape).join('|')+')\\b','gi');
 const fragment=document.createDocumentFragment();let from=0;
 for(const match of text.matchAll(pattern)){fragment.append(document.createTextNode(text.slice(from,match.index)));const mark=document.createElement('span');mark.className='key-phrase';mark.textContent=match[0];fragment.append(mark);from=match.index+match[0].length;}
 fragment.append(document.createTextNode(text.slice(from)));target.replaceChildren(fragment);
}
let editorMeterCleanups=[];
function addScrollMeter(element,topInset=8){
 const rail=document.createElement('div'),thumb=document.createElement('div');rail.className='scroll-meter';rail.setAttribute('aria-hidden','true');thumb.className='scroll-meter-thumb';rail.append(thumb);document.body.append(rail);
 const update=()=>{const r=element.getBoundingClientRect(),panel=$('#inspector');const remaining=element.scrollHeight-element.clientHeight;rail.hidden=panel.hidden||!element.isConnected||r.height===0||remaining<=1;if(rail.hidden)return;const bounds=panel.getBoundingClientRect(),top=Math.max(r.top+topInset,bounds.top+48),bottom=Math.min(r.bottom-10,bounds.bottom-12),height=Math.max(0,bottom-top);rail.style.left=(r.right-7)+'px';rail.style.top=top+'px';rail.style.height=height+'px';rail.hidden=height<12;const size=Math.min(height,Math.max(22,height*element.clientHeight/element.scrollHeight));thumb.style.height=size+'px';thumb.style.transform=`translateY(${Math.max(0,Math.min(1,element.scrollTop/remaining))*(height-size)}px)`;};
 let frame;const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(update);};
 const resize=new ResizeObserver(schedule);resize.observe(element);
 element.addEventListener('scroll',update,{passive:true});window.addEventListener('resize',schedule);window.addEventListener('scroll',schedule,true);
 const observer=new MutationObserver(schedule);observer.observe($('#inspector'),{attributes:true,childList:true,subtree:true,characterData:true});schedule();
 return ()=>{cancelAnimationFrame(frame);resize.disconnect();observer.disconnect();element.removeEventListener('scroll',update);window.removeEventListener('resize',schedule);window.removeEventListener('scroll',schedule,true);rail.remove();};
}
function openInspector(type){
 if(moving||!state.revealed){populateInspector(type);return;}
 editorMeterCleanups.forEach(cleanup=>cleanup());editorMeterCleanups=[];
 populateInspector(type);$('#inspector').scrollTop=0;
 for(const p of $$('#inspector-explanation,.study-detail p'))highlightPhrases(p,p.textContent);
 for(const area of $$('#inspector textarea')){
  const wrap=document.createElement('div'),mirror=document.createElement('div');wrap.className='highlighted-editor';mirror.className='prompt-highlights';mirror.setAttribute('aria-hidden','true');area.before(wrap);wrap.append(mirror,area);
  const sync=()=>{highlightPhrases(mirror,area.value+'\n');mirror.scrollTop=area.scrollTop;mirror.scrollLeft=area.scrollLeft;};
  area.addEventListener('input',sync);area.addEventListener('scroll',()=>{mirror.scrollTop=area.scrollTop;mirror.scrollLeft=area.scrollLeft;},{passive:true});sync();editorMeterCleanups.push(addScrollMeter(area));
 }
 editorMeterCleanups.push(addScrollMeter($('#inspector'),52));
}

function workflowBrief(){
 const visual=state.filter==='video'?'video':'image';
 const part=state.crop.startsWith('study:')?state.study?.parts[Number(state.crop.split(':')[1])]?.name:'Detail crop';
 return ['Rebuild this suggested workflow in FLORA. Arrange inputs on the left and the final output on the right. Prepare the workflow without running any generations.',
 'Project: '+(state.study?.kind||state.source.name),
 state.enabled.text?'TEXT INPUT:\n'+state.prompt:'',
 state.enabled.image?'IMAGE INPUT: Use the attached cropped reference ('+(part||'Detail crop')+'), preserving its material, palette and visual direction.':'',
 'OUTPUT: '+visual+'. Use '+state.model+' for the image stage if available; otherwise ask me to choose. The attached target is the composition to reconstruct, not an input to duplicate.',
 visual==='video'?'MOTION: '+state.motion+' Duration: '+state.duration+' seconds.':'',
 'Connect the enabled inputs to the output. Keep the target separately as a comparison reference. Ask before starting paid generation.'
 ].filter(Boolean).join('\n\n');
}
$('#drop-in-canvas').onclick=()=>{if(!state.revealed||state.busy)return;$('#handoff-brief').value=workflowBrief();$('#flora-handoff').showModal();};
$('#close-handoff').onclick=()=>$('#flora-handoff').close();
$('#copy-handoff').onclick=()=>copyText($('#handoff-brief').value,'Workflow brief copied.');
function downloadHandoffAsset(crop){if(!sourceImage)return;const a=document.createElement('a');a.href=crop?cropImage(sourceImage,state.crop):normalizeImage(sourceImage).toDataURL('image/png');a.download=crop?'flora-reference.png':'flora-target.png';a.click();}
$('#download-handoff-reference').onclick=()=>downloadHandoffAsset(true);
$('#download-handoff-output').onclick=()=>downloadHandoffAsset(false);

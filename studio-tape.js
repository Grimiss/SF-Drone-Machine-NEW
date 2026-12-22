window.tapeHost=parent===window?null:parent.sfTape;
(()=>{
 const host=window.tapeHost;
 const css=document.createElement('style');
 css.textContent=`
 #gamesBtn,#cuttingBtn,#droneGamesSurface,.expUserPrefs,body.connected .frsSection{display:none!important}
 .track .inputRow{display:flex!important;align-items:center!important}
 .track .inputModeLabel{display:none!important}
 .track button.inputSelect{width:100%!important;max-width:none!important;flex:1!important;letter-spacing:.3px!important;font:700 11px system-ui!important;color:#abffdc!important;background:#102e27!important;border:1px solid #509978!important;box-shadow:inset 0 0 8px #398b7766!important;text-shadow:0 0 6px #75ffc9}
 #tapePicker{background:#24282b;color:#f2eee4;border:1px solid #73797a;border-radius:10px;font:13px system-ui;width:min(375px,82vw);padding:14px;max-height:85vh;overflow:auto}
 #tapePicker::backdrop{background:#000a}
 #tapePicker button,#tapePicker select,#tapePicker label{font:inherit;color:inherit;background:#363d40;padding:6px;border-radius:5px;border:1px solid #656c70;display:block;margin:4px 0;width:100%;box-sizing:border-box}
 #tapePicker button:hover,#tapePicker [aria-pressed=true]{background:#205847}
 #tapePicker section{display:grid;grid-template-columns:1fr 1fr;gap:0 8px}
 #tapePicker h3{margin:0 0 12px;color:#a8e9ca}
 #tapePicker input{accent-color:#70ddb3}
 `;
 document.head.append(css);
 document.body.classList.toggle('connected',!!host);
 for(const b of $$('nav button'))if(['SETTINGS','SESSION'].includes(b.textContent.trim()))b.hidden=true;
 const names=['','SF Poly 12','Sampler','mikroSEQ','DSM9','FX Lab return','Hi-Fi','Master mix','External','Custom mix'];
 const picker=document.createElement('dialog');picker.id='tapePicker';document.body.append(picker);
 picker.onclick=e=>{const b=picker.getBoundingClientRect();if(e.target===picker&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))picker.close()};
 function paint(){
  $$('.track .inputSelect').forEach((b,i)=>{
   b.previousElementSibling?.style.setProperty("display","none","important");
   for(const [k,v] of Object.entries({overflow:"visible",color:"#afffda",background:"#11372e",border:"1px solid #65a997","text-shadow":"0 0 6px #65d7a1",width:"100%",flex:"1", "font-size":"10px","max-width":"none","white-space":"normal",height:"24px","line-height":"12px"}))b.style.setProperty(k,v,"important");
   const name=host?names[host.routes[i].id]:inputMode(state.tracks[i].input).label;
   const label=host?.routes[i].id===8?'IN '+(host.routes[i].ports||[0]).map(n=>n+1).join('+'):name;
   const row=b.parentElement;
   row.style.setProperty('padding','0','important');
   for(const [k,v] of Object.entries({height:'100%',width:'100%',margin:'0',padding:'0 2px',background:'#12352e','font-size':'9px','line-height':'10px','white-space':'pre','border-radius':'4px','box-sizing':'border-box'}))b.style.setProperty(k,v,'important');
   b.textContent='INPUT SOURCE\n'+label;b.setAttribute('aria-label','Tape '+(i+1)+' input source '+name);
   if(host)b.onclick=()=>choose(i);
  })
 }
 function choose(i){
  if(recordingControlLocked())return;
  const r=structuredClone(host.routes[i]);
  picker.innerHTML='<h3>Tape '+(i+1)+' / Input source</h3>Sound Factory instruments<section></section><div></div><section></section><footer></footer>';
  const [inst,options]=picker.querySelectorAll('section'),mix=picker.querySelector('div');
  function button(label,fn,place=picker.querySelector('footer')){
   const b=document.createElement('button');b.textContent=label;b.onclick=fn;place.append(b);return b
  }
  for(const key of ['fx','fader']){
   const select=document.createElement('select'),name=key==='fx'?'FX':'fader';
   select.setAttribute('aria-label',name);
   for(const v of [false,true])select.add(new Option((v?'Post ':'Pre ')+name,String(v),false,v===r[key]));
   select.onchange=()=>r[key]=select.value==='true';options.append(select)
  }
  function apply(id){
   if(recordingControlLocked())return picker.close();
   if(id===9&&!r.mix.length)return alert('Select at least one instrument.');

   host.routes[i]={...r,id};clearInputMeter(i);if(state.tracks[i].arm)ensureInputMeter(i);
   paint();picker.close()
  }
  for(const id of [1,2,3,4,6,8,5,7,9]){
   const b=button(id===8?'External inputs':names[id],()=>{
    if(id===8){
     const n=host.channels();
     if(!n){picker.close();parent.document.querySelector('#inputLive').click();return}
     const ports=document.createElement('section');inst.replaceWith(ports);
     function add(indices){button('Input '+indices.map(x=>x+1).join(' + '),()=>{r.ports=indices;apply(8)},ports)}
     for(let j=0;j<n;j++)add([j]);
     for(let j=0;j+1<n;j+=2)add([j,j+1]);
     mix.hidden=true;return
    }
    if(id!==9)return apply(id);
    mix.hidden=false;
   },inst);b.setAttribute('aria-pressed',String(r.id===id))
  }
  mix.hidden=r.id!==9;
  for(const id of [1,2,3,4]){
   const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.checked=r.mix.includes(id);
   c.onchange=()=>r.mix=c.checked?[...r.mix,id]:r.mix.filter(x=>x!==id);l.append(c,names[id]);mix.append(l)
  }
  button('Use custom mix',()=>apply(9),mix);
  picker.querySelector('footer').append('Set FX and fader before selecting a source. Hi-Fi, master and FX capture mute the Drone return. Choose the interface in Audio settings.');
  button('Cancel',()=>picker.close());picker.showModal()
 }
 window.addEventListener('load',paint);paint();
 window.dmDeck={
  paint,
  clock(code){if(code===252)return commandStop({skipRamp:true});if(code===250||code===251){if(state.transport==='RECORDING')return;if(code===250&&state.transport==='STOPPED')state.position=0;return commandPlay({suppressRamp:true})}retargetRunningTapeSpeed()},
  speed(frs,speed){state.frs=frs;state.speedOverride=speed;syncFrsControls();applyRackParams();retargetRunningTapeSpeed();save()},
  snapshot(){
   if(recordingControlLocked())throw Error('Stop recording before saving.');
   return SFTapeFile.encode({...tapeStateSnapshot(),machine:persistedState(),studio:host?.settings()})
  },
  async restore(file,decoded){
   if(recordingControlLocked())throw Error('Stop recording before loading.');
   const data=decoded||await SFTapeFile.decode(file);
   if(!data.machine||data.machine.tracks?.length!==4)throw Error('Select a Drone Machine Tape Project.');
   await commandStop({skipRamp:true});
   state.tracks.forEach((_,i)=>clearInputMeter(i));
   portableTapeSelection=data;
   if(!await loadTapeFromLibrary())throw Error('Tape could not be restored.');
   const {tracks:rows,transport,v14Mixer,...rest}=data.machine;
   Object.assign(state,rest,{transport:'STOPPED'});
   rows.forEach((t,i)=>Object.assign(state.tracks[i],t,{arm:false}));
   if(data.studio&&host)host.restore(data.studio);
   sync();applyRackParams();save();paint()
  }
 };
 window.addEventListener("load",()=>host?.ready(window.dmDeck),{once:true})
})();
window.addEventListener('load',()=>{
 const box=document.querySelector('.masterOutput');
 box?.style.setProperty('display','none','important');
 const lid=document.querySelector('.cover-toggle');
 if(lid?.getAttribute('aria-expanded')==='true')lid.click();
 if(lid)lid.textContent='OPEN COVER';
 if(window.tapeHost){
  const panel=document.querySelector('.upper>.scrubPanel');
  const clock=document.createElement('button');
  clock.type='button';clock.textContent='MC-01';clock.title='Studio synchronisation centre';
  clock.style.cssText='position:absolute!important;top:36px!important;left:50%!important;transform:translateX(-50%);width:92px!important;height:30px!important;z-index:3;font:700 12px system-ui;letter-spacing:1px;color:#ffab87;background:linear-gradient(#3a3937,#171717);border:1px solid #625a54;border-radius:4px;box-shadow:0 2px 3px #000';
  clock.onclick=()=>window.tapeHost.openClock();
  panel?.append(clock)
 }
 if(window.tapeHost)document.querySelector('.frsSection').style.setProperty('display','none','important');
 const fx=document.querySelector('.upper>.globalEffects'),scope=document.querySelector('[data-scope-module=fxscope]');
 if(fx&&scope){
  fx.style.setProperty('left','1149px','important');
  fx.style.setProperty('width','355px','important');
  const surface=document.querySelector('#droneMachine');
  const outline=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const edge=document.createElementNS(outline.namespaceURI,'path');
  outline.append(edge);surface.append(outline);
  outline.setAttribute('aria-hidden','true');
  outline.style.cssText='position:absolute!important;inset:0!important;pointer-events:none!important;overflow:visible!important;width:100%!important;height:100%!important;z-index:500!important';
  edge.setAttribute('style','stroke:#93968f;stroke-width:2.5;stroke-linejoin:round;fill:none;filter:drop-shadow(0 2px 1px black)');
  function surround(){
   const a=fx.getBoundingClientRect(),b=scope.getBoundingClientRect(),r=outline.getBoundingClientRect(),k=r.width/surface.offsetWidth;
   if(!k||!b.width||b.width>r.width*.3||b.left<a.left){edge.removeAttribute('d');return}
   const x=(a.left-r.left)/k-4,y=(a.top-r.top)/k-4;
   const right=(b.right-r.left)/k+3,step=(a.right-r.left)/k+4;
   const lower=(b.top-r.top)/k-4,bottom=(Math.max(a.bottom,b.bottom)-r.top)/k+2;
   edge.setAttribute('d',`M${x} ${y} H${step} V${lower} H${right} V${bottom} H${x} Z`)
  }
  const obs=new ResizeObserver(surround);obs.observe(fx);obs.observe(scope);obs.observe(surface);window.addEventListener("resize",surround);surround()
 }
 const save=document.querySelector('#saveTape'),load=document.querySelector('#loadTape');
 const oldSave=save.onclick,oldLoad=load.onclick;
 save.title='Save tape with project settings · Shift for browser library';
 load.title='Load a tape or tape project · Shift for browser library';
 save.onclick=e=>{
  if(e.shiftKey)return oldSave.call(save,e);
  try{
   const a=document.createElement('a');a.download='Drone-Machine.dmtape';a.href=URL.createObjectURL(dmDeck.snapshot());a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }catch(err){alert(err.message)}
 };
 load.onclick=e=>{
  if(e.shiftKey)return oldLoad.call(load,e);
  const f=document.createElement('input');f.type='file';f.accept='.dmproject,.dmtape';
  f.onchange=async()=>{if(!f.files.length)return;
   try{
    const file=f.files[0],data=await SFTapeFile.decode(file);
    if(!data.machine)return loadPortableTape(file);
    if(confirm('Replace all four tapes?'))await dmDeck.restore(file,data)
   }catch(err){alert(err.message)}
  };f.click()
 }
});

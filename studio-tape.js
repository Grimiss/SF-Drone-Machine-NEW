window.tapeHost=parent===window?null:parent.sfTape;
(()=>{
 const host=window.tapeHost;
 const css=document.createElement('style');
 css.textContent=`
 #gamesBtn,#cuttingBtn,#droneGamesSurface,.expUserPrefs,body.connected .frsSection{display:none!important}
 .track .inputRow{display:flex!important;align-items:center!important}
 .track .inputModeLabel{display:none!important}
 .track button.inputSelect{width:100%!important;max-width:none!important;flex:1!important;letter-spacing:.3px!important;font:700 11px system-ui!important;color:#abffdc!important;background:#102e27!important;border:1px solid #509978!important;box-shadow:inset 0 0 8px #398b7766!important;text-shadow:0 0 6px #75ffc9}
 #tapePicker{background:#24282b;color:#f2eee4;border:1px solid #73797a;border-radius:10px;font:15px system-ui;width:min(470px,86vw);padding:22px}
 #tapePicker::backdrop{background:#000a}
 #tapePicker button,#tapePicker select,#tapePicker label{font:inherit;color:inherit;background:#363d40;padding:9px;border-radius:5px;border:1px solid #656c70;display:block;margin:6px 0;width:100%;box-sizing:border-box}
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
   b.textContent='INPUT SOURCE · '+name;b.setAttribute('aria-label','Tape '+(i+1)+' input source '+name);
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
   if(id===8)parent.document.querySelector('#inputLive').click();
   host.routes[i]={...r,id};clearInputMeter(i);if(id!==8&&state.tracks[i].arm)ensureInputMeter(i);
   paint();picker.close()
  }
  for(const id of [1,2,3,4,6,8,5,7,9]){
   const b=button(id===8?'External · Live input':names[id],()=>{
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
  picker.querySelector('footer').append('Set FX and fader before selecting a source. Hi-Fi, master and FX capture mute the Drone return. Choose the sound card in Studio Live.');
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
  async restore(file){
   if(recordingControlLocked())throw Error('Stop recording before loading.');
   const data=await SFTapeFile.decode(file);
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
 host?.ready(window.dmDeck)
})();
window.addEventListener('load',()=>{
 const box=document.querySelector('.masterOutput');
 if(!box)return;
 const toggle=document.querySelector(".cover-toggle");if(toggle?.getAttribute("aria-expanded")==="false")toggle.click();
 for(const el of box.children)el.style.setProperty('display','none','important');
 if(window.tapeHost)document.querySelector('.frsSection').style.setProperty('display','none','important');
 const menu=document.createElement('div');box.append(menu);
 menu.style='position:absolute;inset:5px;display:flex;flex-direction:column;justify-content:center;gap:14px;align-items:center;color:#e3ddcf;font:700 12px system-ui;text-align:center';
 box.style.position='relative';menu.textContent='TAPE PROJECT';
 function action(name,fn){
  const b=document.createElement('button');b.textContent=name;b.style='width:90px;height:44px;background:#303438;color:#b9f1d8;border:1px solid #798380;border-radius:4px;font:700 12px system-ui';
  b.onclick=async()=>{try{await fn()}catch(e){alert(e.message)}};menu.append(b)
 }
 action('SAVE',()=>{
  const a=document.createElement('a');a.download='Drone-Machine.dmproject';a.href=URL.createObjectURL(dmDeck.snapshot());a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 });
 action('LOAD',()=>{
  const f=document.createElement('input');f.type='file';f.accept='.dmproject';f.onchange=()=>{if(f.files.length&&confirm('Replace all four tapes?'))dmDeck.restore(f.files[0]).catch(e=>alert(e.message))};f.click()
 });
 if(window.tapeHost)action('MC-01',()=>parent.document.querySelector('#mc16').showModal())
});

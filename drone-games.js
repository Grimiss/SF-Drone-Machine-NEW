/* RC179: donor GameRuntime wrapped by one current Drone Machine Games view.
   This module never creates a second mixer and never touches the tape transport. */
(function(root){'use strict';
const IDS=['block','alien','mushroom','adventure'];
const DISPLAY_NAMES={block:'WALL OF SOUND',alien:'TAPE ATTACK',mushroom:'NEW WAVE',adventure:'ADVENTURE MODE'};
const CARDS={block:'block-buster-card-square.png',alien:'alien-attack-card-square.png',mushroom:'mushroom-run-card-square.png',adventure:'adventure-mode-card.png'};
const GUIDES={main:['D8M4','d84m-guide.png'],block:['WALL OF SOUND','block-buster-guide.png'],alien:['TAPE ATTACK','alien-attack-guide.png'],mushroom:['NEW WAVE','mushroom-run-guide.png']};
const LOADERS={block:'D8M4_GAME_BLOCKBUSTER_LOADING.mp4',alien:'D8M4_GAME_ALIENATTACK_LOADING.mp4',mushroom:'D8M4_GAME_MUSHROOMRUN_LOADING.mp4'};
const image=(id)=>'donor-games/games/rc188/'+CARDS[id];
const video=(id)=>'donor-games/video/loaders/'+LOADERS[id];
const html=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
class DroneGamesView{
 constructor({surface,content,readState,saveState,autoMix,efexascope,onModeChange=()=>{},onColourHit=()=>{},onMixPlay=()=>{},onMixPause=()=>{},onAuxHit=()=>{},onGameRestart=()=>{}}){
 this.surface=surface;this.content=content;this.readState=readState;this.saveState=saveState;this.autoMix=autoMix;this.efexascope=efexascope;this.onModeChange=onModeChange;this.onColourHit=onColourHit;this.onMixPlay=onMixPlay;this.onMixPause=onMixPause;this.onAuxHit=onAuxHit;this.onGameRestart=onGameRestart;
 const saved=readState().games||{};
 this.selected=IDS.includes(saved.selected)?saved.selected:'block';this.loadScreens=!!saved.loadScreens;
 this.mode='menu';this.guideId=null;this.gameId=null;this.gamePausedByView=false;this.loaderIndex=0;this.loaderPaused=false;this.loaderTimer=null;this.loaderVideo=null;this.activeVideo=null;this.inputHeld=new Set();this.lastSpecial=0;
 this.runtime=new root.DroneMatureGameRuntime({store:{getState:()=>({frs:String(this.readState().frs||'FOCUS').toLowerCase(),auxiliary:{gameVolume:.5,muteSounds:false},master:{volume:(this.readState().master?.volume??50)/100,muted:this.readState().master?.mute===true}})},onGameEvent:e=>this.gameEvent(e)});
 this.content.addEventListener('click',e=>this.click(e));
 this.keyDown=e=>this.key(e,true);this.keyUp=e=>this.key(e,false);
 window.addEventListener('keydown',this.keyDown,true);window.addEventListener('keyup',this.keyUp,true);
 this.render();
 }
 persist(){this.readState().games={selected:this.selected,loadScreens:this.loadScreens};this.saveState()}
 visible(){return !this.surface.classList.contains('hidden')}
 enter(){this.surface.classList.remove('hidden');if(this.gamePausedByView&&this.runtime.game){this.gamePausedByView=false;this.runtime.resumeWithReadyCountdown()}this.content.querySelector('.droneGameCard.selected')?.focus({preventScroll:true});this.onModeChange();}
 leave(){if(this.visible()&&this.mode==='game'&&this.runtime.game?.running&&!this.runtime.isPaused()){this.runtime.pause();this.gamePausedByView=true}this.releaseKeys();this.surface.classList.add('hidden');this.onModeChange()}
 releaseKeys(){for(const k of ['left','right','up','down','fire'])this.runtime.setKey(k,false);this.inputHeld.clear()}
 gameEvent(e){if(!e||!e.type)return;
   if(e.type==='colour-event'||e.type==='colour-cleared'){
    // Donor colour events target current Auto Mix. Current engine enforces enabled,
    // per-parameter eligibility, mute/arm, and per-parameter user override.
    if(e.type==='colour-event'){if(e.colour==='magenta')this.onAuxHit(e.game);if(e.game==='block')this.onColourHit(e.colour)}
   }
   if(e.type==='game-over')this.onModeChange();
   if(['life-lost','stage-complete','game-over'].includes(e.type)||(e.type==='special-enemy-killed'&&e.game==='mushroom')){
     const now=performance.now();if(now-this.lastSpecial<2600)return;
     const engine=this.efexascope();if(engine?.settings?.enabled&&!engine?.isActive&&engine?.trigger?.()){this.lastSpecial=now}
   }
 }
 key(e,pressed){if(!this.visible()||e.ctrlKey||e.metaKey||e.altKey)return;
 const k=e.key,gameKey={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',z:'left',Z:'left',x:'right',X:'right',' ':'fire',Spacebar:'fire'}[k];
 if(gameKey){e.preventDefault();e.stopImmediatePropagation();if(this.mode==='game'&&!this.runtime.isDemoMode()){this.runtime.setKey(gameKey,pressed);if(pressed&&gameKey==='fire'&&!e.repeat)this.runtime.fire()}else if(pressed&&this.mode==='menu'){
 if(k==='ArrowLeft'||k==='ArrowUp'||k==='z'||k==='Z')this.move(-1);
 else if(k==='ArrowRight'||k==='ArrowDown'||k==='x'||k==='X')this.move(1);
 else this.select(this.selected);
 }else if(pressed&&this.mode==='game'&&gameKey==='fire'&&!e.repeat)this.runtime.fire();return}
 if(k==='e'||k==='E'||k==='*'){ // Preserve machine shortcuts outside Games; within Games they do not fire both.
 e.preventDefault();e.stopImmediatePropagation();return;
 }
 if(this.mode==='guides'&&pressed&&k==='Enter'){e.preventDefault();e.stopImmediatePropagation();this.openGuide(this.guideId||'main');return}
 if(k==='Escape'||k==='Backspace'){e.preventDefault();e.stopImmediatePropagation();if(pressed)this.back();return}
 if(pressed&&k==='Enter'){e.preventDefault();e.stopImmediatePropagation();if(this.mode==='menu')this.select(this.selected);else if(this.mode==='game')this.runtime.fire();return}
 if(this.mode==='game'&&pressed&&(k==='p'||k==='P')){e.preventDefault();e.stopImmediatePropagation();this.runtime.togglePause();this.updateGameControls();this.onModeChange()}
 }
 move(d){let i=IDS.indexOf(this.selected);this.selected=IDS[(i+d+4)%4];this.persist();this.content.querySelectorAll('.droneGameCard').forEach(btn=>btn.classList.toggle('selected',btn.dataset.game===this.selected));this.content.querySelector('.droneGameCard.selected')?.focus({preventScroll:true})}
 click(e){const b=e.target.closest('[data-gaction]');if(!b)return;const action=b.dataset.gaction;
 if(action==='mix-play'){this.onMixPlay();return}
 if(action==='mix-pause'){this.onMixPause();return}
 if(action==='guides'){this.mode='guides';this.guideId=null;this.render();return}
 if(action==='guide'){this.openGuide(b.dataset.guide);return}
 if(action==='guide-back'){this.mode='guides';this.guideId=null;this.render();return}
 if(action==='select'){this.select(b.dataset.game);return}
 if(action==='load-on'){this.loadScreens=true;this.persist();this.render();return}
 if(action==='load-off'){this.loadScreens=false;this.persist();this.render();return}
 if(action==='loop'){this.startLoaderLoop();return}
 if(action==='back'){this.back();return}
 if(action==='skip'){this.finishLoader();return}
 if(action==='loop-pause'){this.loaderPaused=!this.loaderPaused;if(this.loaderPaused)this.loaderVideo?.pause();else this.loaderVideo?.play().catch(()=>{});this.renderLoopControls();return}
 if(action==='demo'){this.runtime.toggleDemoMode();this.updateGameControls();return}
 if(action==='pause'){this.runtime.togglePause();this.updateGameControls();this.onModeChange();return}
 if(action==='restart'){this.onGameRestart(this.gameId);this.runtime.start();this.updateGameControls();this.onModeChange();return}
 }
 select(id){if(!IDS.includes(id))return;this.selected=id;this.persist();if(id==='adventure'){this.mode='adventure';this.render();this.onModeChange();return}
 if(this.loadScreens&&id!=='mushroom'){this.mode='loader';this.gameId=id;this.render();return}
 this.launch(id)}
 launch(id){this.gameId=id;this.mode='game';this.render();this.onModeChange();}
 finishLoader(){this.stopLoader();this.launch(this.gameId||this.selected)}
 stopLoader(){this.activeVideo?.pause();this.loaderVideo?.pause();this.activeVideo=null;this.loaderVideo=null;clearTimeout(this.loaderTimer);this.loaderTimer=null}
 openGuide(id){if(!GUIDES[id])return;this.guideId=id;this.mode='guide';this.render()}
 back(){if(this.mode==='guide'){this.mode='guides';this.guideId=null;this.render();return}if(this.mode==='menu')return;if(this.mode==='game'){this.runtime.detach();this.gameId=null}this.stopLoader();this.mode='menu';this.render();this.onModeChange()}
 startLoaderLoop(){this.stopLoader();this.loaderIndex=0;this.loaderPaused=false;this.mode='loop';this.render()}
 renderLoopControls(){const b=this.content.querySelector('[data-gaction="loop-pause"]');if(b)b.textContent=this.loaderPaused?'RESUME':'PAUSE'}
 render(){const el=this.content;this.stopLoader();
 if(this.mode==='guides'){el.innerHTML=`<div class="droneGamePage droneGuideLibrary"><img class="droneGuideTitle" src="donor-games/manuals/user-guides-header.png" alt="USER GUIDES"><div class="droneGuideCovers">${Object.entries(GUIDES).map(([id,[name,asset]])=>`<button data-gaction="guide" data-guide="${id}" aria-label="Open ${name} guide"><img src="donor-games/manuals/${asset}" alt="${name}"></button>`).join('')}</div><button class="droneGameButton droneGuideBack" data-gaction="back">GAME MENU</button></div>`;return}
 if(this.mode==='guide'){const [name]=GUIDES[this.guideId];el.innerHTML=this.guideId==='main'?`<div class="droneGamePage droneGuideOpened"><div class="droneGuideScroll"><img src="donor-games/manuals/d84m-guide-unfolded.png" alt="Unfolded D8M4 J-card"></div><button class="droneGameButton droneGuideBack" data-gaction="guide-back">CLOSE J-CARD</button></div>`:`<div class="droneGamePage droneGuideHolding"><h2>${name}</h2><h3>USER GUIDE</h3><p>OPERATING INSTRUCTIONS</p><p>COMING SOON</p><button class="droneGameButton droneGuideBack" data-gaction="guide-back">BACK</button></div>`;return}
 if(this.mode==='menu'){el.innerHTML=`<div class="droneGamePage"><img class="droneGameBg" src="donor-games/visuals/d8m4-game-background-reference.png" alt=""><div>${IDS.map(id=>`<button class="droneGameCard ${id} ${this.selected===id?'selected':''}" data-gaction="select" data-game="${id}" aria-label="${DISPLAY_NAMES[id]}"><img src="${image(id)}" alt="${DISPLAY_NAMES[id]}"><span class="droneGameOfficialName">${DISPLAY_NAMES[id]}</span></button>`).join('')}</div><button class="droneGameGuideEntry" data-gaction="guides">USER GUIDES</button><div class="droneGameLoaderOptions"><span>SPECCY LOADING SCREENS</span><button data-gaction="load-on" class="${this.loadScreens?'active':''}">ON</button><button data-gaction="load-off" class="${!this.loadScreens?'active':''}">OFF</button><span>LOADING SCREEN LOOP</span><button data-gaction="loop" class="wide">PLAY</button></div></div>`;return}
 if(this.mode==='adventure'){const story=`Welcome to the tranquil planet AMBIENT, a world where peace and harmony rules.\n\nAt least it did until the evil humanoid robots descended to disturb the peace!\n\nThere is only one way to defeat these robots...and that is to chill them out!\n\nAre you ready to create a soundscape to save our planet?\n\nSelect a button to begin your adventure and please help us...you're our only hope!!!`;
 el.innerHTML=`<div class="droneGamePage"><img class="droneGameAdventureBg" src="donor-games/visuals/d8m4-welcome-background-only.png" alt=""><div class="droneGameAdventureCopy"><h2>ADVENTURE MODE</h2>${html(story)}</div><button class="droneGameButton droneGameAdventureBack" data-gaction="back">GAME MODE</button></div>`;return}
 if(this.mode==='loader'){el.innerHTML=`<div class="droneGamePage"><video class="droneGameLoader" autoplay playsinline preload="auto" src="${video(this.gameId)}"></video><span class="droneLoaderOfficialName">${DISPLAY_NAMES[this.gameId]}</span><div class="droneGameLoaderControls"><button class="droneGameButton" data-gaction="skip">SKIP LOADING</button><button class="droneGameButton" data-gaction="back">GAME MENU</button></div><div class="droneMixTransport"><button class="droneGameButton" data-gaction="mix-play" aria-label="Play four-track mix">PLAY</button><button class="droneGameButton" data-gaction="mix-pause" aria-label="Pause four-track mix">PAUSE</button></div></div>`;const v=el.querySelector('video');this.activeVideo=v;v.addEventListener('ended',()=>this.mode==='loader'&&this.finishLoader(),{once:true});v.addEventListener('error',()=>this.mode==='loader'&&this.finishLoader(),{once:true});v.play().catch(()=>{});return}
 if(this.mode==='loop'){el.innerHTML=`<div class="droneGamePage"><video class="droneGameLoader" autoplay playsinline preload="auto" src="${video('block')}"></video><span class="droneLoaderOfficialName">${DISPLAY_NAMES.block}</span><div class="droneGameLoaderControls"><button class="droneGameButton" data-gaction="back">CLOSE</button><button class="droneGameButton" data-gaction="loop-pause">PAUSE</button></div></div>`;this.loaderVideo=el.querySelector('video');this.playLoop();return}
 if(this.mode==='game'){const tallGame=this.gameId==='block'||this.gameId==='alien'||this.gameId==='mushroom';el.innerHTML=`<div class="droneGamePage ${this.gameId==='alien'||this.gameId==='mushroom'?'tapeAttackPage':''}"><canvas class="droneGameCanvas" width="760" height="${tallGame?570:470}"></canvas><div class="droneGameTopControls"><button class="droneGameButton" data-gaction="demo">DEMO MODE</button><button class="droneGameButton" data-gaction="pause">PAUSE</button><button class="droneGameButton" data-gaction="restart">RESTART</button><button class="droneGameButton" data-gaction="back">GAME MENU</button></div><div class="droneMixTransport"><button class="droneGameButton" data-gaction="mix-play" aria-label="Play four-track mix">PLAY</button><button class="droneGameButton" data-gaction="mix-pause" aria-label="Pause four-track mix">PAUSE</button></div></div>`;
 const canvas=el.querySelector('canvas');if(this.runtime.game&&this.runtime.gameId===this.gameId)this.runtime.rebindCanvas(canvas);else this.runtime.attach(this.gameId,canvas);this.updateGameControls()}
 }
 playLoop(){const v=this.loaderVideo;if(!v)return;const ids=['block','alien','mushroom'];v.src=video(ids[this.loaderIndex%3]);v.currentTime=0;v.onended=()=>this.advanceLoop();v.onerror=()=>this.advanceLoop();v.ontimeupdate=()=>{if(v.currentTime>=56)this.advanceLoop()};if(!this.loaderPaused)v.play().catch(()=>{})}
 advanceLoop(){if(this.mode!=='loop'||this.loaderPaused)return;this.loaderIndex=(this.loaderIndex+1)%3;this.playLoop()}
 updateGameControls(){const demo=this.content.querySelector('[data-gaction="demo"]'),pause=this.content.querySelector('[data-gaction="pause"]');if(demo){demo.textContent=this.runtime.isDemoMode()?'LIVE PLAY':'DEMO MODE';demo.classList.toggle('active',this.runtime.isDemoMode())}if(pause){pause.textContent=this.runtime.isPaused()?'RESUME':'PAUSE';pause.classList.toggle('active',this.runtime.isPaused())}}
}
root.SoundFactoryDroneGames={DroneGamesView,IDS,LOADERS};
})(window);

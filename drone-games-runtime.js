(function(root){
class GameRuntime {
  constructor({ store, onGameEvent = () => {} }) {
    this.store = store;
    this.onGameEvent = onGameEvent;
    this.canvas = null;
    this.ctx = null;
    this.gameId = null;
    this.game = null;
    this.raf = null;
    this.gameOverRaf = null;
    this.lastTime = 0;
    this.keys = { left:false, right:false, up:false, down:false, fire:false };
    this.audioContext = null;
    this.gameGain = null;
    this.demoMode = false;
    this.demoRestartTimer = null;
    this.readyCountdownTimer = null;
    this.loaderOsc = null;
    this.loaderToneGain = null;
    this.loaderToneTimer = null;
    this.loaderMediaSources = new WeakMap();
    this.blockArtwork = new Image();
    this.blockArtwork.onload = () => { if ((this.gameId === 'block' || this.gameId === 'alien') && this.ctx) this.#draw(); };
    this.blockArtwork.src = 'Assets/tape-arcade-block-reference.png';
    this.alienArtwork = new Image();
    this.alienArtwork.onload = () => { if (this.gameId === 'alien' && this.ctx) this.#draw(); };
    this.alienArtwork.src = 'Assets/tape-arcade-alien-reference.png';
  }

  attach(gameId, canvas) {
    this.stop();
    this.gameId = gameId;
    this.canvas = canvas;
    this.ctx = canvas?.getContext?.('2d') || null;
    if (!this.ctx) return;
    this.game = this.#createGame(gameId);
    this.#resetGame();
    this.#beginReadyCountdown();
    if (document.fonts?.load) {
      document.fonts.load('14px ZX').then(() => { if (this.ctx && this.game) this.#draw(); }).catch(()=>{});
    }
  }

  detach() {
    this.stopLoaderSound();
    this.stop();
    this.demoMode = false;
    if (this.demoRestartTimer) clearTimeout(this.demoRestartTimer);
    this.demoRestartTimer = null;
    if (this.readyCountdownTimer) clearTimeout(this.readyCountdownTimer);
    this.readyCountdownTimer = null;
    this.readyCountdownTimer = null;
    this.canvas = null;
    this.ctx = null;
    this.gameId = null;
    this.game = null;
    this.keys = { left:false, right:false, up:false, down:false, fire:false };
  }

  setKey(name, pressed) {
    if (!(name in this.keys)) return;
    this.keys[name] = Boolean(pressed);
    if (pressed && name === 'fire') this.#ensureAudio();
  }

  fire() {
    this.#ensureAudio();
    if (this.game && !this.game.running && this.game.message === 'GAME OVER') {
      this.start();
      return;
    }
    this.keys.fire = true;
    if (this.gameId === 'alien') this.#alienFire();
    else if (this.gameId === 'mushroom') this.#reelFire();
    setTimeout(() => { this.keys.fire = false; }, 80);
  }

  isPaused() { return Boolean(this.game?.running && this.game.paused && !this.game?.preStart); }

  isDemoMode() { return Boolean(this.demoMode); }

  rebindCanvas(canvas) {
    this.canvas=canvas;
    this.ctx=canvas?.getContext?.('2d') || null;
    if(this.ctx && this.game) this.#draw();
  }

  resumeWithReadyCountdown() {
    if(!this.game || !this.ctx) return false;
    this.#beginReadyCountdown();
    return true;
  }

  #emitGameEvent(type, detail = {}) {
    try { this.onGameEvent({ type, game: this.gameId, ...detail }); } catch {}
  }

  setDemoMode(enabled) {
    const next = Boolean(enabled);
    this.demoMode = next;
    if (!this.game) return;
    if (next) {
      if (!this.game.running || this.game.message === 'GAME OVER') this.start();
      else if (this.game.paused) this.start();
    } else {
      this.keys.left = false;
      this.keys.right = false;
      this.keys.up = false;
      this.keys.down = false;
      this.keys.fire = false;
      if (this.game.paused && this.game.running) {
        this.game.paused = false;
        this.game.message = 'PLAY';
        this.lastTime = 0;
        this.#schedule();
      }
      this.#draw();
    }
  }

  toggleDemoMode() {
    const wasDemo = this.demoMode;
    this.setDemoMode(!wasDemo);
    return this.demoMode;
  }

  start() {
    if (!this.game || !this.ctx) return;
    if (this.gameOverRaf) { cancelAnimationFrame(this.gameOverRaf); this.gameOverRaf = null; }
    if (this.readyCountdownTimer) { clearTimeout(this.readyCountdownTimer); this.readyCountdownTimer = null; }
    this.#ensureAudio();
    if (this.game.running && this.game.paused) {
      this.game.paused = false;
      this.game.preStart = false;
      this.game.message = 'PLAY';
      this.game.countdown = '';
      this.lastTime = 0;
      this.#schedule();
      return;
    }
    if (this.game.running && this.game.preStart) {
      this.game.preStart = false;
      this.game.paused = false;
      this.game.message = 'PLAY';
      this.game.countdown = '';
      this.lastTime = 0;
      this.#draw();
      this.#schedule();
      return;
    }
    if (this.game.running) return;
    this.#resetGame();
    this.game.running = true;
    this.game.paused = false;
    this.game.preStart = false;
    this.game.message = 'PLAY';
    this.game.countdown = '';
    this.lastTime = 0;
    this.#draw();
    this.#schedule();
  }

  pause() {
    if (!this.game?.running) return;
    if (this.readyCountdownTimer) { clearTimeout(this.readyCountdownTimer); this.readyCountdownTimer = null; }
    this.game.preStart = false;
    this.game.paused = true;
    this.game.countdown = '';
    this.game.message = 'PAUSED';
    this.#draw();
  }

  togglePause() {
    if (!this.game?.running) return this.start();
    if (this.game.paused) this.start(); else this.pause();
  }

  stop() {
    if (this.raf) cancelAnimationFrame(this.raf);
    if (this.demoRestartTimer) clearTimeout(this.demoRestartTimer);
    this.demoRestartTimer = null;
    if (this.readyCountdownTimer) clearTimeout(this.readyCountdownTimer);
    this.readyCountdownTimer = null;
    this.readyCountdownTimer = null;
    if (this.gameOverRaf) cancelAnimationFrame(this.gameOverRaf);
    this.raf = null;
    this.gameOverRaf = null;
    this.lastTime = 0;
    if (this.game) {
      this.game.running = false;
      this.game.paused = false;
      this.game.message = 'READY';
      if (this.ctx) this.#draw();
    }
  }

  #schedule() {
    if (this.raf || !this.game?.running || this.game.paused || this.game.preStart) return;
    this.raf = requestAnimationFrame((ts) => this.#frame(ts));
  }

  #frame(ts) {
    this.raf = null;
    if (!this.game?.running) return;
    if (!this.lastTime) this.lastTime = ts;
    const dt = Math.min((ts - this.lastTime) / 1000, 0.05);
    this.lastTime = ts;
    if (!this.game.paused && !this.game.preStart) this.#update(dt);
    this.#draw();
    if (this.game.running && !this.game.paused && !this.game.preStart) this.#schedule();
  }

  #speed() {
    const mode = this.store.getState().frs;
    const frsSpeed = mode === 'sleep' ? 0.5 : mode === 'relax' ? 0.75 : 1;
    const levelSpeed = 1 + Math.max(0, (Number(this.game?.level) || 1) - 1) * 0.05;
    return frsSpeed * levelSpeed;
  }

  #beginReadyCountdown() {
    const g = this.game;
    if (!g || !this.ctx) return;
    if (this.raf) { cancelAnimationFrame(this.raf); this.raf = null; }
    if (this.readyCountdownTimer) { clearTimeout(this.readyCountdownTimer); this.readyCountdownTimer = null; }
    const seq = ['3','2','1','START'];
    g.running = true;
    g.paused = false;
    g.preStart = true;
    g.message = 'READY?';
    g.countdown = seq[0];
    this.lastTime = 0;
    const advance = (index) => {
      if (!this.game || this.game !== g) return;
      if (index < seq.length) {
        g.preStart = true;
        g.message = 'READY?';
        g.countdown = seq[index];
        this.#draw();
        this.readyCountdownTimer = setTimeout(() => advance(index + 1), index === seq.length - 1 ? 700 : 800);
        return;
      }
      this.readyCountdownTimer = null;
      g.preStart = false;
      g.countdown = '';
      g.message = 'PLAY';
      this.#draw();
      this.#schedule();
    };
    this.#draw();
    this.readyCountdownTimer = setTimeout(() => advance(1), 800);
  }

  #beginNextStage(buildNextStage) {
    const g = this.game;
    if (!g || !this.ctx) return;
    this.#emitGameEvent('stage-complete', { level: Math.max(1, Number(g.level) - 1) });
    try { buildNextStage?.(); } catch {}
    this.#beep('level');
    this.#beginReadyCountdown();
  }

  #ensureAudio() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!this.audioContext) {
        this.audioContext = new AC();
        this.gameGain = this.audioContext.createGain();
        this.gameGain.connect(this.audioContext.destination);
      }
      if (this.audioContext.state === 'suspended') this.audioContext.resume().catch(()=>{});
      this.#syncGameGain();
    } catch {}
  }

  startLoaderSound() {
    // Disabled: loading-screen audio now comes from the original MP4 files.
  }

  stopLoaderSound() {
    // No generated loader tone to stop.
  }

  syncAudioLevels() {
    this.#syncGameGain();
  }

  attachLoaderVideo(video) {
    if (!video) return false;
    this.#ensureAudio();
    if (!this.audioContext || !this.gameGain) return false;
    try {
      if (!this.loaderMediaSources.has(video)) {
        const source = this.audioContext.createMediaElementSource(video);
        source.connect(this.gameGain);
        this.loaderMediaSources.set(video, source);
      }
      video.muted = false;
      video.volume = 1;
      this.#syncGameGain();
      return true;
    } catch {
      return false;
    }
  }

  #syncGameGain() {
    if (!this.gameGain || !this.audioContext) return;
    const state = this.store.getState();
    const aux = state.auxiliary || {};
    const master = state.master || {};
    const gameVolume = Math.max(0, Math.min(1, Number(aux.gameVolume ?? 0.5)));
    const mainVolume = Math.max(0, Math.min(1, Number(master.volume ?? 0.5)));
    const muted = Boolean(aux.muteSounds || master.muted);

    // Logical series routing: GAME VOL -> MAIN VOL -> GLOBAL MUTE.
    // x2 keeps the established nominal level at the default 50% / 50%.
    const level = muted ? 0 : Math.max(0, Math.min(2, gameVolume * mainVolume * 1.0));
    this.gameGain.gain.setTargetAtTime(level, this.audioContext.currentTime, 0.01);
  }

  #beep(kind) {
    this.#ensureAudio();
    if (!this.audioContext || !this.gameGain || this.audioContext.state !== 'running') return;
    this.#syncGameGain();
    const maps = {
      block: { paddle:[520,.12], hit:[240,.21], life:[110,.255], level:[660,.30], gameover:[80,.255] },
      alien: { shot:[760,.12], hit:[260,.21], life:[120,.255], level:[520,.30], gameover:[70,.255] },
      mushroom: { shot:[720,.12], hit:[300,.2025], life:[130,.255], level:[520,.30], gameover:[70,.255], bonus:[900,.225] }
    };
    const cfg = maps[this.gameId]?.[kind] || [440,.04];
    try {
      const osc=this.audioContext.createOscillator();
      const gain=this.audioContext.createGain();
      const now=this.audioContext.currentTime;
      osc.type='square';
      osc.frequency.setValueAtTime(cfg[0],now);
      gain.gain.setValueAtTime(.0001,now);
      gain.gain.exponentialRampToValueAtTime(cfg[1],now+.003);
      gain.gain.exponentialRampToValueAtTime(.0001,now+Math.max(.06,cfg[1]*4));
      osc.connect(gain); gain.connect(this.gameGain); osc.start(now); osc.stop(now+.28);
    } catch {}
  }

  #createGame(id) {
    if (id === 'alien') return {
      width:760,height:570,running:false,paused:false,preStart:false,countdown:'',score:0,lives:3,level:1,
      player:{x:352,y:500,w:56,h:24,speed:390},bullets:[],bombs:[],aliens:[],shields:[],explosions:[],alienDir:1,alienStepTimer:0,shotCooldown:0,bombTimer:1.2,ufo:{active:false,x:0,y:86,w:56,h:18,dir:1,speed:150,timer:4+Math.random()*4},message:'READY'
    };
    if (id === 'mushroom') return {
      width:760,height:570,running:false,paused:false,preStart:false,countdown:'',score:0,lives:3,level:1,
      player:{x:275,y:500,w:56,h:24,speed:300},bullet:null,maxPlayerShots:1,reels:[],fragments:[],shotCooldown:0,formationPhase:0,diveTimer:1.8,extraLifeAwarded:false,message:'READY'
    };
    return {
      width:760,height:570,running:false,paused:false,preStart:false,countdown:'',score:0,lives:3,level:1,
      ball:{x:305,y:440,vx:210,vy:-210,r:5},paddle:{x:258,y:507,w:94,h:14,speed:430},bricks:[],flash:0,message:'READY'
    };
  }

  #resetGame() {
    if (!this.game) return;
    if (this.gameId === 'alien') {
      const g=this.game; g.score=0;g.lives=3;g.level=1;g.player.x=(g.width-g.player.w)/2;g.bullets=[];g.bombs=[];g.explosions=[];g.shotCooldown=0;g.bombTimer=1.2;g.message='PLAY';g.preStart=false;g.countdown='';
      this.#alienBuildWave();
    } else if (this.gameId === 'mushroom') {
      const g=this.game;g.score=0;g.lives=3;g.level=1;g.player.x=274;g.player.y=500;g.bullet=null;g.shotCooldown=0;g.extraLifeAwarded=false;g.message='PLAY';g.preStart=false;g.countdown='';
      this.#reelBuildWave();
    } else {
      const g=this.game;g.score=0;g.lives=3;g.level=1;g.paddle.x=(g.width-g.paddle.w)/2;g.flash=0;g.message='PLAY';g.preStart=false;g.countdown='';
      this.#blockBuildBricks();this.#blockResetBall();
    }
  }

  #drawBase(title) {
    const c=this.ctx,g=this.game;if(!c||!g)return;
    c.clearRect(0,0,g.width,g.height);c.fillStyle='#031311';c.fillRect(0,0,g.width,g.height);
    c.fillStyle='rgba(0,255,220,.025)';for(let y=0;y<g.height;y+=6)c.fillRect(0,y,g.width,2);
    c.save();
    const barX=28,barY=35,barW=704,barH=25;
    c.fillStyle='#19d8df';
    c.fillRect(barX,barY,barW,barH);
    if (this.gameId === 'block') {
      const sideW=8,sideBottom=440;
      c.fillRect(barX,barY+barH,sideW,sideBottom-(barY+barH));
      c.fillRect(barX+barW-sideW,barY+barH,sideW,sideBottom-(barY+barH));
    }
    c.font='14px ZX, "Courier New", monospace';c.fillStyle='#000';c.textBaseline='middle';
    c.textAlign='left';c.fillText(`SCORE ${String(g.score).padStart(5,'0')}`,barX+12,barY+barH/2+1);
    c.textAlign='center';c.fillText(`LIVES ${g.lives}`,g.width/2,barY+barH/2+1);
    c.textAlign='right';c.fillText(`LEVEL ${String(g.level).padStart(2,'0')}`,barX+barW-12,barY+barH/2+1);
    c.restore();
  }

  #drawMessage() {
    const c=this.ctx,g=this.game;if(!c||!g)return;
    if(!g.running||g.paused||g.preStart||g.message!=='PLAY'){
      c.save();
      c.textAlign='center';
      if (g.preStart) {
        c.fillStyle='#ef3038';
        c.shadowColor='rgba(239,48,56,.55)';
        c.shadowBlur=4;
        c.font='30px ZX, "Courier New", monospace';
        c.fillText('READY?',g.width/2,252);
        c.font='26px ZX, "Courier New", monospace';
        c.fillText(g.countdown || '',g.width/2,290);
      } else if (g.message === 'GAME OVER' && this.gameId === 'block') {
        const flashCyan=(Math.floor(performance.now()/420)%2)===0;
        const fill=flashCyan?'#19d8df':'#ef3038';
        c.shadowBlur=0;c.font='28px ZX, "Courier New", monospace';c.textBaseline='middle';
        const label='GAME OVER!',padX=24,boxH=52,boxY=241;
        const boxW=Math.ceil(c.measureText(label).width)+padX*2,boxX=(594-boxW)/2;
        c.fillStyle=fill;c.fillRect(boxX,boxY,boxW,boxH);
        c.fillStyle='#000';c.fillText(label,594/2,boxY+boxH/2+1);
        c.textBaseline='alphabetic';c.fillStyle='#19d8df';c.font='14px ZX, "Courier New", monospace';
        c.fillText('PRESS SPACE/FIRE TO PLAY AGAIN',594/2,318);
      } else {
        c.fillStyle=g.message==='PAUSED' ? '#1eeeee' : '#ef3038';
        c.shadowColor=c.fillStyle;c.shadowBlur=5;
        c.font='30px ZX, "Courier New", monospace';c.fillText(g.message,g.width/2,278);
        if (g.message === 'GAME OVER') {
          c.shadowBlur=2;c.fillStyle='#19d8df';c.font='14px ZX, "Courier New", monospace';
          c.fillText('PRESS SPACE/FIRE TO PLAY AGAIN',g.width/2,312);
        }
      }
      c.restore();
    }
  }

  #drawHelp(text) {
    const c=this.ctx,g=this.game;c.save();c.font='12px "Courier New", monospace';c.fillStyle='rgba(190,255,255,.72)';c.textAlign='center';c.fillText(text,g.width/2,455);c.restore();
  }

  #draw() {
    if (this.gameId === 'alien') this.#alienDraw();
    else if (this.gameId === 'mushroom') this.#reelDraw();
    else this.#blockDraw();
  }

  #update(dt) {
    if (this.gameId === 'alien') this.#alienUpdate(dt);
    else if (this.gameId === 'mushroom') this.#reelUpdate(dt);
    else this.#blockUpdate(dt);
  }

  // WALL OF SOUND
  #blockBuildBricks(){
    const g=this.game;g.bricks=[];
    // Five cassette rows, bottom to top RED / GREEN / BLUE / YELLOW / CYAN.
    // Two central cassettes on EVERY row are magenta (special-event blocks).
    const cols=10,rows=5,w=49,h=28,gapX=7,gapY=6,startX=25,startY=108;
    const rowTypes=['cyan','yellow','blue','green','red'];
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)g.bricks.push({
      x:startX+c*(w+gapX),y:startY+r*(h+gapY),w,h,alive:true,
      type:(c===4||c===5)?'magenta':rowTypes[r]
    });
  }
  #blockResetBall(){const g=this.game;g.ball.x=g.width/2;g.ball.y=g.paddle.y-15;g.ball.vx=210*(Math.random()<.5?-1:1);g.ball.vy=-210;}
  #startGameOverFlash(){if(this.gameOverRaf)cancelAnimationFrame(this.gameOverRaf);const tick=()=>{if(!this.game||this.game.running||this.game.message!=='GAME OVER'){this.gameOverRaf=null;return;}this.#draw();this.gameOverRaf=requestAnimationFrame(tick);};this.gameOverRaf=requestAnimationFrame(tick);}
  #blockRectHit(ball,r){const x=Math.max(r.x,Math.min(ball.x,r.x+r.w)),y=Math.max(r.y,Math.min(ball.y,r.y+r.h)),dx=ball.x-x,dy=ball.y-y;return dx*dx+dy*dy<=ball.r*ball.r;}
  #blockLoseLife(){const g=this.game;this.#emitGameEvent('life-lost');g.lives--;this.#beep('life');if(g.lives<=0){g.running=false;g.message='GAME OVER';this.#emitGameEvent('game-over');this.#beep('gameover');this.#startGameOverFlash();if(this.demoMode){if(this.demoRestartTimer)clearTimeout(this.demoRestartTimer);this.demoRestartTimer=setTimeout(()=>{this.demoRestartTimer=null;if(this.demoMode&&this.gameId==='block')this.start();},1400);}return;}this.#blockResetBall();}
  #blockCompleteLevel(){const g=this.game;g.level++;g.score+=100;this.#beginNextStage(()=>{this.#blockBuildBricks();this.#blockResetBall();});}
  #blockUpdate(dt){const g=this.game,step=dt*this.#speed(),leftWall=22,rightWall=574;let dir=0;if(this.demoMode){const paddleCentre=g.paddle.x+g.paddle.w/2,dead=6;if(g.ball.x<paddleCentre-dead)dir=-1;else if(g.ball.x>paddleCentre+dead)dir=1;}else{if(this.keys.left)dir--;if(this.keys.right)dir++;}g.paddle.x=Math.max(leftWall,Math.min(rightWall-g.paddle.w,g.paddle.x+dir*g.paddle.speed*step));g.ball.x+=g.ball.vx*step;g.ball.y+=g.ball.vy*step;if(g.ball.x-g.ball.r<=leftWall||g.ball.x+g.ball.r>=rightWall){g.ball.vx*=-1;g.ball.x=Math.max(leftWall+g.ball.r,Math.min(rightWall-g.ball.r,g.ball.x));}if(g.ball.y-g.ball.r<=98){g.ball.vy=Math.abs(g.ball.vy);g.ball.y=98+g.ball.r;}if(g.ball.vy>0&&this.#blockRectHit(g.ball,g.paddle)){g.ball.y=g.paddle.y-g.ball.r;g.ball.vy=-Math.abs(g.ball.vy);const hit=(g.ball.x-(g.paddle.x+g.paddle.w/2))/(g.paddle.w/2);g.ball.vx=Math.max(-340,Math.min(340,g.ball.vx+hit*90));this.#beep('paddle');}for(const b of g.bricks){if(!b.alive||!this.#blockRectHit(g.ball,b))continue;b.alive=false;g.ball.vy*=-1;g.score+=10;g.flash=.08;this.#emitGameEvent('colour-event',{colour:b.type});if(b.type!=='magenta'&&!g.bricks.some(other=>other.alive&&other.type===b.type))this.#emitGameEvent('colour-cleared',{colour:b.type});this.#beep('hit');break;}if(g.ball.y-g.ball.r>g.height)this.#blockLoseLife();if(g.bricks.length&&g.bricks.every(b=>!b.alive))this.#blockCompleteLevel();if(g.flash>0)g.flash-=dt;}
  #blockCassette(x,y,w,h,colour){
    const c=this.ctx,scale=Math.max(1,Math.round(w/48));
    c.fillStyle='#030405';c.fillRect(x-2,y-2,w+4,h+4);
    c.fillStyle=colour;c.fillRect(x,y,w,h);
    c.fillStyle='#08090a';c.fillRect(x+4,y+4,w-8,h-8);
    c.fillStyle=colour;c.fillRect(x+6,y+5,w-12,h-10);
    c.fillStyle='#05070a';c.fillRect(x+10,y+Math.round(h*.33),w-20,Math.round(h*.37));
    c.fillStyle='#0cfaff';c.fillRect(x+Math.round(w*.34),y+Math.round(h*.43),4,4);
    c.fillRect(x+Math.round(w*.63),y+Math.round(h*.43),4,4);
    c.fillStyle='#05070a';c.fillRect(x+Math.round(w*.41),y+Math.round(h*.47),w*.17,3);
    c.fillStyle='#020304';c.fillRect(x+3,y+3,3,3);c.fillRect(x+w-6,y+3,3,3);
    c.fillRect(x+3,y+h-6,3,3);c.fillRect(x+w-6,y+h-6,3,3);
    c.fillStyle='#fff';c.globalAlpha=.5;c.fillRect(x+5,y+2,w-10,2);c.globalAlpha=1;
  }
  #blockDraw(){
    const g=this.game,c=this.ctx;
    c.clearRect(0,0,g.width,g.height);
    if(this.blockArtwork.complete&&this.blockArtwork.naturalWidth){c.drawImage(this.blockArtwork,0,0,760,570);}
    else{c.fillStyle='#000';c.fillRect(0,0,760,570);}
    // Replace only the legacy baked-in Game 1 title; header / terrain art remains unchanged.
    c.fillStyle='#000';c.fillRect(129,48,226,29);
    c.fillStyle='#ed14e5';c.font='bold 20px ZXGames, ZX, monospace';c.textBaseline='middle';c.textAlign='left';c.fillText('WALL OF SOUND',139,65,212);
    const colours={red:'#f42529',green:'#0bea4a',blue:'#2556ff',yellow:'#f7e51b',cyan:'#04edfa',magenta:'#ed14e5'};
    for(const b of g.bricks){if(b.alive)this.#blockCassette(Math.round(b.x),Math.round(b.y),b.w,b.h,colours[b.type]);}
    // Dynamic SCORE / LIVES / LEVEL / TAPES LEFT replace the example figures.
    c.save();c.textAlign='left';c.textBaseline='middle';c.font='bold 24px ZXGames, ZX, monospace';
    c.fillStyle='#ffec0a';c.fillText(String(g.score).padStart(6,'0'),607,126);
    c.font='bold 21px ZXGames, ZX, monospace';c.fillText(`1-${g.level}`,608,221);
    c.fillText(String(g.bricks.filter(b=>b.alive).length).padStart(3,'0'),608,263);
    for(let n=0;n<Math.max(0,g.lives);n++)this.#blockCassette(609+n*32,164,25,15,'#00f3ff');
    const next=g.bricks.find(b=>b.alive);if(next)this.#blockCassette(646,311,40,23,colours[next.type]);
    // Tape cassette player/paddle and white ball, preserving original game physics.
    const px=Math.round(g.paddle.x),py=Math.round(g.paddle.y),pw=g.paddle.w,ph=g.paddle.h;
    c.fillStyle='#f3ffff';c.fillRect(px,py,pw,ph);
    c.fillStyle='#00eeee';c.fillRect(px+5,py+2,pw-10,3);
    c.fillStyle='#070a10';c.fillRect(px+16,py+7,pw-32,5);
    c.fillStyle='#04e3e6';c.fillRect(px+23,py+6,11,8);c.fillRect(px+pw-34,py+6,11,8);
    c.fillStyle='#000';c.fillRect(px+26,py+8,5,4);c.fillRect(px+pw-31,py+8,5,4);
    c.fillStyle='#f8f8ff';c.beginPath();c.arc(Math.round(g.ball.x),Math.round(g.ball.y),g.ball.r,0,Math.PI*2);c.fill();
    c.restore();this.#drawMessage();
  }

  // TAPE ATTACK
  #alienBuildShields(){
    const g=this.game;g.shields=[];
    // Three 72px-wide bunkers; each visible cell is also its collision cell.
    // The wider lower opening is six cells across, including a clear route for bullets.
    const starts=[85,257,429],cellW=6,cellH=6,top=382;
    const pattern=['001111111100','011111111110','111111111111','111110011111','111100001111','111000000111','110000000011'];
    for(const sx of starts)for(let r=0;r<pattern.length;r++)for(let col=0;col<12;col++){
      if(pattern[r][col]==='1')g.shields.push({x:sx+col*cellW,y:top+r*cellH,w:cellW,h:cellH,alive:true});
    }
  }
  #alienBuildWave(){
    const g=this.game;g.aliens=[];
    const cols=9,rows=5,w=32,h=18,gapX=16,gapY=18,total=cols*w+(cols-1)*gapX,startX=Math.round((586-total)/2)+24,startY=122;
    const rowTypes=['cyan','yellow','blue','green','red'];
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++)g.aliens.push({
      x:startX+c*(w+gapX),y:startY+r*(h+gapY),w,h,alive:true,row:r,col:c,
      type:(c===4)?'magenta':rowTypes[r]
    });
    g.alienDir=1;g.alienStepTimer=0;g.ufo.active=false;g.ufo.timer=3.2+Math.random()*4.5;g.bombs=[];g.bombTimer=1.05;this.#alienBuildShields();
  }
  #alienFire(){const g=this.game;if(!g?.running||g.paused||g.preStart||g.shotCooldown>0||g.bullets.length>=3)return;g.bullets.push({x:g.player.x+g.player.w/2-2,y:g.player.y-10,w:4,h:12});g.shotCooldown=.22;this.#beep('shot');}
  #alienLoseLife(explosionX=null, explosionY=null){const g=this.game;if(explosionX!=null&&explosionY!=null)this.#alienAddExplosion(explosionX,explosionY,'small');this.#emitGameEvent('life-lost');g.lives--;this.#beep('life');if(g.lives<=0){g.running=false;g.message='GAME OVER';this.#emitGameEvent('game-over');this.#beep('gameover');if(this.demoMode){if(this.demoRestartTimer)clearTimeout(this.demoRestartTimer);this.demoRestartTimer=setTimeout(()=>{this.demoRestartTimer=null;if(this.demoMode&&this.gameId==='alien')this.start();},1400);}return;}g.bullets=[];g.bombs=[];g.player.x=(g.width-g.player.w)/2;this.#alienBuildWave();}
  #alienProjectileHitsShield(p){const g=this.game;for(const s of g.shields){if(!s.alive)continue;if(p.x<s.x+s.w&&p.x+p.w>s.x&&p.y<s.y+s.h&&p.y+p.h>s.y){s.alive=false;p.dead=true;return true;}}return false;}
  #alienAddExplosion(x,y,size='small'){const g=this.game;if(!g.explosions)g.explosions=[];g.explosions.push({x,y,size,t:0,d:size==='ufo'?0.5:0.36});}
  #alienSpawnBomb(living){const g=this.game;if(!living.length)return;const maxY=Math.max(...living.map(a=>a.y));const lowest=living.filter(a=>a.y>=maxY-2);const from=lowest[Math.floor(Math.random()*lowest.length)]||living[Math.floor(Math.random()*living.length)];const colourMap={red:'#ef3038',green:'#2bd34b',blue:'#2457ff',yellow:'#f4e51d',cyan:'#04edfa',magenta:'#ef34db'};g.bombs.push({x:Math.round(from.x+from.w/2-2),y:Math.round(from.y+from.h+4),w:4,h:12,vy:185+g.level*12,colour:colourMap[from.type]||'#f4e51d'});}
  #alienUpdate(dt){const g=this.game,speed=this.#speed(),step=dt*speed;if(g.explosions){g.explosions.forEach(e=>e.t+=dt);g.explosions=g.explosions.filter(e=>e.t<e.d);}let dir=0;if(this.demoMode){const livingNow=g.aliens.filter(a=>a.alive);const target=(g.ufo?.active?g.ufo:(livingNow.length?livingNow.reduce((best,a)=>a.y>best.y?a:best,livingNow[0]):null));if(target){const targetX=target.x+(target.w||0)/2,pX=g.player.x+g.player.w/2;if(targetX<pX-5)dir=-1;else if(targetX>pX+5)dir=1;}if(g.shotCooldown<=0)this.#alienFire();}else{if(this.keys.left)dir--;if(this.keys.right)dir++;}const minPlayerX=44,maxPlayerX=542-g.player.w;g.player.x=Math.max(minPlayerX,Math.min(maxPlayerX,g.player.x+dir*g.player.speed*step));g.shotCooldown=Math.max(0,g.shotCooldown-dt*speed);if(!this.demoMode&&this.keys.fire&&g.shotCooldown<=0)this.#alienFire();g.bullets.forEach(b=>b.y-=520*step);g.bullets=g.bullets.filter(b=>!b.dead&&b.y>82);g.bombs.forEach(b=>b.y+=b.vy*step);g.bombs=g.bombs.filter(b=>!b.dead&&b.y<g.player.y+g.player.h+2);if(g.ufo.active){g.ufo.x+=g.ufo.dir*g.ufo.speed*step;if((g.ufo.dir>0&&g.ufo.x>586+g.ufo.w)||(g.ufo.dir<0&&g.ufo.x<-g.ufo.w)){g.ufo.active=false;g.ufo.timer=4+Math.random()*6;}}else{g.ufo.timer-=dt*speed;if(g.ufo.timer<=0){g.ufo.active=true;g.ufo.dir=Math.random()<.5?1:-1;g.ufo.x=g.ufo.dir>0?-g.ufo.w:586+g.ufo.w;g.ufo.y=88;g.ufo.speed=145+Math.random()*50;}}let living=g.aliens.filter(a=>a.alive);if(!living.length)return;g.bombTimer-=dt*speed;if(g.bombTimer<=0){this.#alienSpawnBomb(living);const ratio=Math.max(.1,living.length/45);const densityFactor=.65+.35*ratio;g.bombTimer=(Math.max(.32,1.18-g.level*.05)+Math.random()*.55)*densityFactor;}const minX=Math.min(...living.map(a=>a.x)),maxX=Math.max(...living.map(a=>a.x+a.w));g.alienStepTimer-=dt*speed;if(g.alienStepTimer<=0){const drop=(maxX>=554&&g.alienDir>0)||(minX<=38&&g.alienDir<0);if(drop){g.alienDir*=-1;living.forEach(a=>a.y+=16);}else living.forEach(a=>a.x+=g.alienDir*11);const ratio=Math.max(.08,living.length/45);const killSpeedFactor=.68+.32*ratio;g.alienStepTimer=Math.max(.055,(.34-g.level*.02)*killSpeedFactor);}for(const b of g.bullets){if(this.#alienProjectileHitsShield(b))continue;for(const a of living){if(!a.alive)continue;if(b.x<a.x+a.w&&b.x+b.w>a.x&&b.y<a.y+a.h&&b.y+b.h>a.y){a.alive=false;b.y=-30;g.score+=10*(6-a.row);const hitColour=a.type||'red';this.#emitGameEvent('colour-event',{colour:hitColour});if(hitColour!=='magenta'&&!g.aliens.some(other=>other.alive&&other.type===hitColour))this.#emitGameEvent('colour-cleared',{colour:hitColour});this.#beep('hit');break;}}if(g.ufo.active&&b.x<g.ufo.x+g.ufo.w&&b.x+b.w>g.ufo.x&&b.y<g.ufo.y+g.ufo.h&&b.y+b.h>g.ufo.y){this.#alienAddExplosion(g.ufo.x+g.ufo.w/2,g.ufo.y+g.ufo.h/2,'ufo');g.ufo.active=false;g.ufo.timer=5+Math.random()*6;b.y=-30;g.score+=75;this.#emitGameEvent('colour-event',{colour:'magenta'});this.#beep('level');}}for(const bomb of g.bombs){if(this.#alienProjectileHitsShield(bomb))continue;if(bomb.x<g.player.x+g.player.w&&bomb.x+bomb.w>g.player.x&&bomb.y<g.player.y+g.player.h&&bomb.y+bomb.h>g.player.y){this.#alienLoseLife(g.player.x+g.player.w/2,g.player.y+8);return;}}g.bombs=g.bombs.filter(b=>!b.dead);g.bullets=g.bullets.filter(b=>!b.dead);living=g.aliens.filter(a=>a.alive);for(const s of g.shields){if(!s.alive)continue;if(living.some(a=>a.x<s.x+s.w&&a.x+a.w>s.x&&a.y<s.y+s.h&&a.y+a.h>s.y))s.alive=false;}if(living.some(a=>a.y+a.h>=g.player.y-34)){this.#alienLoseLife();return;}if(g.aliens.every(a=>!a.alive)){g.level++;g.score+=100;this.#beginNextStage(()=>this.#alienBuildWave());}}
  #alienDrawSprite(a){const colourMap={red:'#f42529',green:'#0bea4a',blue:'#2556ff',yellow:'#f7e51b',cyan:'#04edfa',magenta:'#ed14e5'};this.#blockCassette(Math.round(a.x),Math.round(a.y),a.w,a.h,colourMap[a.type]||'#f7e51b');}
  #alienDrawPlayer(x,y){const c=this.ctx;c.fillStyle='#040608';c.fillRect(x+8,y+9,40,12);c.fillStyle='#00f2ff';c.fillRect(x+10,y+12,36,10);c.fillRect(x+16,y+6,24,8);c.fillRect(x+23,y+2,10,6);c.fillRect(x+4,y+18,8,4);c.fillRect(x+44,y+18,8,4);c.fillRect(x+24,y+22,8,2);c.fillStyle='#f6fbff';c.fillRect(x+14,y+14,8,5);c.fillRect(x+34,y+14,8,5);c.fillStyle='#040608';c.fillRect(x+16,y+15,4,3);c.fillRect(x+36,y+15,4,3);c.fillRect(x+24,y+8,8,4);c.fillStyle='#f4e51d';c.fillRect(x+26,y+24,4,7);c.fillRect(x+24,y+31,8,4);}
  #alienDrawSidebar(){
    const g=this.game,c=this.ctx;
    const x=606;
    c.save();
    // One clean opaque HUD is painted inside the preserved blue border.
    c.fillStyle='#000';c.fillRect(598,85,139,463);
    c.textBaseline='middle';c.textAlign='left';
    const label=(text,y,size=16,color='#f5f5fa')=>{
      c.font=`bold ${size}px ZXGames, ZX, monospace`;c.fillStyle=color;c.fillText(text,x,y,128);
    };
    const rule=y=>{c.fillStyle='#1733ff';c.fillRect(602,y,131,3);};
    label('SCORE',100);label(String(g.score).padStart(6,'0'),122,23,'#ffec0a');
    label('LIVES',148);
    for(let n=0;n<Math.min(3,g.lives);n++)this.#blockCassette(x+n*33,165,25,14,'#00f3ff');
    label('LEVEL',198);label(`2-${g.level}`,222,22,'#ffec0a');
    label('TAPES LEFT',246,15);label(String(g.aliens.filter(a=>a.alive).length).padStart(2,'0'),270,22,'#ffec0a');
    rule(288);
    label('NEXT WAVE',311,15);
    this.#blockCassette(606,329,27,16,'#04edfa');this.#blockCassette(648,329,27,16,'#ed14e5');this.#blockCassette(690,329,27,16,'#f7e51b');
    rule(356);
    label('GET TOBLASTER!',375,14,'#ed14e5');
    if(this.alienArtwork.complete&&this.alienArtwork.naturalWidth){
      c.drawImage(this.alienArtwork,1190,700,232,288,612,394,114,115);
    }
    label('TOBLASTER',529,20,'#ffec0a');
    c.fillStyle='#f42529';c.fillRect(611,540,118,5);
    c.restore();
  }
  #alienDraw(){
    const g=this.game,c=this.ctx;
    c.clearRect(0,0,g.width,g.height);
    // Share WALL OF SOUND's finished border, top branding and planetary terrain.
    if(this.blockArtwork.complete&&this.blockArtwork.naturalWidth)c.drawImage(this.blockArtwork,0,0,760,570);
    else{c.fillStyle='#000';c.fillRect(0,0,760,570);}
    // Replace the previous game's baked-in subtitle exactly once, not by
    // drawing multiple rescaled copies of the entire artwork over one another.
    c.fillStyle='#000';c.fillRect(19,47,320,32);
    c.textAlign='left';c.textBaseline='middle';c.font='bold 20px ZXGames, ZX, monospace';
    c.fillStyle='#f7f7ff';c.fillText('LEVEL 2 :',27,65);
    c.fillStyle='#ed14e5';c.fillText('TAPE ATTACK',141,65,182);
    // The game artwork stays behind the moving wave, shields and ship.
    for(const a of g.aliens)if(a.alive)this.#alienDrawSprite(a);
    if(g.ufo.active)this.#blockCassette(Math.round(g.ufo.x),Math.round(g.ufo.y),g.ufo.w,18,'#ed14e5');
    for(const cell of g.shields)if(cell.alive){c.fillStyle='#2457ff';c.fillRect(cell.x,cell.y,cell.w,cell.h);}
    for(const bomb of g.bombs){const x=Math.round(bomb.x),y=Math.round(bomb.y);c.fillStyle=bomb.colour||'#f7e51b';c.fillRect(x,y,bomb.w,bomb.h);c.fillRect(x+1,y+13,2,5);}
    c.fillStyle='#f8f8ff';for(const b of g.bullets){const x=Math.round(b.x),y=Math.round(b.y);c.fillRect(x,y,b.w,b.h);c.fillRect(x+1,y+13,2,5);}
    this.#alienDrawPlayer(Math.round(g.player.x),Math.round(g.player.y));
    if(g.explosions)for(const e of g.explosions){const p=Math.min(1,e.t/e.d),r=(e.size==='ufo'?18:11)*(0.55+p*0.9),x=e.x,y=e.y;c.fillStyle=p<.5?'#f4e51d':'#ef3038';c.fillRect(Math.round(x-r/2),Math.round(y-2),Math.round(r),4);c.fillRect(Math.round(x-2),Math.round(y-r/2),4,Math.round(r));}
    this.#alienDrawSidebar();this.#drawMessage();
  }

  // RETURN OF THE NEW WAVE — Game 3 retains the established internal "mushroom" slot.
  #reelBuildWave(){
    const g=this.game,colors=['red','green','blue','yellow','cyan','magenta'],rows=6,cols=6;
    const shuffled=Array.from({length:36},(_,i)=>colors[i%6]);
    for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];}
    g.reels=[];g.reelRows=rows;g.reelCols=cols;g.reelStartX=98;g.reelStepX=76;g.reelStartY=112;g.reelStepY=35;
    for(let r=0;r<rows;r++)for(let col=0;col<cols;col++){
      const i=r*cols+col;
      g.reels.push({id:i,row:r,col,color:shuffled[i],alive:true,mode:'formation',phase:0,
        x:g.reelStartX+col*g.reelStepX,y:g.reelStartY+r*g.reelStepY,spin:Math.random()*6.28,attackClock:0,shot:false});
    }
    g.bullet=null;g.fragments=[];g.formationPhase=0;g.diveTimer=2.3;g.player.x=274;
  }
  #reelFire(){const g=this.game;if(!g?.running||g.paused||g.preStart||g.shotCooldown>0||g.bullet)return;
    g.bullet={x:g.player.x+g.player.w/2-2,y:g.player.y-10,w:4,h:12};g.shotCooldown=.15;this.#beep('shot');
  }
  #reelLoseLife(){const g=this.game;this.#emitGameEvent('life-lost');g.lives--;this.#beep('life');
    if(g.lives<=0){g.running=false;g.message='GAME OVER';this.#emitGameEvent('game-over');this.#beep('gameover');
      if(this.demoMode){if(this.demoRestartTimer)clearTimeout(this.demoRestartTimer);this.demoRestartTimer=setTimeout(()=>{this.demoRestartTimer=null;if(this.demoMode&&this.gameId==='mushroom')this.start();},1400);}return;
    }
    g.fragments=[];g.bullet=null;g.player.x=274;
  }
  #reelHit(reel){const g=this.game;if(!reel.alive)return;
    const wasDiving=reel.mode==='dive';reel.alive=false;g.score+=wasDiving?60:30;this.#beep('hit');
    this.#emitGameEvent('colour-event',{colour:reel.color});
    if(!g.reels.some(r=>r.alive&&r.color===reel.color))this.#emitGameEvent('colour-cleared',{colour:reel.color});
    if(!g.extraLifeAwarded&&g.score>=3000){g.lives++;g.extraLifeAwarded=true;this.#beep('bonus');}
  }
  #reelUpdate(dt){
    const g=this.game,step=dt*this.#speed(),difficulty=Math.min(3,1+(g.level-1)*.13);
    g.formationPhase+=step;g.shotCooldown=Math.max(0,g.shotCooldown-step);
    const formationX=Math.sin(g.formationPhase*.75)*23;
    if(this.demoMode){const target=g.reels.filter(r=>r.alive).sort((a,b)=>b.y-a.y)[0];const dx=target?target.x-(g.player.x+g.player.w/2):0;
      g.player.x+=Math.sign(dx)*(Math.abs(dx)>6?g.player.speed*step:0);if(!g.bullet)this.#reelFire();
    }else g.player.x+=((this.keys.right?1:0)-(this.keys.left?1:0))*g.player.speed*step;
    g.player.x=Math.max(30,Math.min(535-g.player.w,g.player.x));
    if(!this.demoMode&&this.keys.fire&&!g.bullet)this.#reelFire();
    if(g.bullet){g.bullet.y-=440*step;if(g.bullet.y<95)g.bullet=null;}
    const active=g.reels.filter(r=>r.alive&&r.mode==='dive').length;
    g.diveTimer-=step;
    if(g.diveTimer<=0){
      const candidates=g.reels.filter(r=>r.alive&&r.mode==='formation');
      const slots=Math.max(0,3-active);
      const roll=Math.random();
      const requested=roll<.58?1:roll<.86?2:3;
      const count=Math.min(slots,candidates.length,requested);
      for(let i=0;i<count;i++){const index=Math.floor(Math.random()*candidates.length),r=candidates.splice(index,1)[0];if(!r)break;
        r.mode='dive';r.phase=0;r.originX=r.x;r.originY=r.y;r.targetX=g.player.x+g.player.w/2;r.shot=false;
      }
      g.diveTimer=Math.max(.72,3.15-(g.level-1)*.18)+Math.random()*1.05;
    }
    for(const r of g.reels){if(!r.alive)continue;
      r.spin+=step*(r.mode==='dive'?7:1.1);
      if(r.mode==='dive'){
        r.phase+=step*(.34*difficulty);
        const t=Math.min(1,r.phase),s=Math.sin(Math.PI*t);
        r.x=r.originX*(1-t)+(r.targetX-12)*t+Math.sin(t*Math.PI*2)*80*s;
        r.y=r.originY+(390-r.originY)*s;
        if(t>.3&&!r.shot&&Math.random()<step*.85*difficulty){r.shot=true;g.fragments.push({x:r.x+12,y:r.y+12,vy:130+g.level*12,color:r.color});}
        if(t>=1){r.mode='formation';r.x=g.reelStartX+r.col*g.reelStepX+formationX;r.y=g.reelStartY+r.row*g.reelStepY;}
      }else{r.x=g.reelStartX+r.col*g.reelStepX+formationX;r.y=g.reelStartY+r.row*g.reelStepY;}
      const b=g.bullet;if(b&&b.x<r.x+25&&b.x+b.w>r.x&&b.y<r.y+25&&b.y+b.h>r.y){g.bullet=null;this.#reelHit(r);}
      if(r.mode==='dive'&&Math.abs((r.x+12)-(g.player.x+g.player.w/2))<23&&Math.abs((r.y+12)-(g.player.y+8))<17){this.#reelLoseLife();return;}
    }
    for(const f of g.fragments){f.y+=f.vy*step;if(f.x>g.player.x&&f.x<g.player.x+g.player.w&&f.y>g.player.y&&f.y<g.player.y+g.player.h){this.#reelLoseLife();return;}}
    g.fragments=g.fragments.filter(f=>f.y<535);
    if(g.reels.every(r=>!r.alive)){g.level++;this.#beginNextStage(()=>this.#reelBuildWave());}
  }
  #reelSprite(x,y,colour,spin,radius=12){
    const c=this.ctx,colors={red:'#fc313c',green:'#2ae95d',blue:'#2767ff',yellow:'#f9e824',cyan:'#00edfa',magenta:'#ef34db'};
    c.save();c.translate(Math.round(x),Math.round(y));c.rotate(spin);
    // Three broad reel spokes defined by the three *cut-outs*, rather than drawn fan blades.
    // The solid disc, three rounded windows and circular centre hole follow the supplied reel silhouette.
    c.fillStyle=colors[colour]||'#fff';c.beginPath();c.arc(0,0,radius,0,Math.PI*2);c.fill();
    c.fillStyle='#000';
    for(let i=0;i<3;i++){
      c.save();c.rotate(i*2*Math.PI/3);
      const r=radius;
      c.beginPath();
      c.moveTo(-.175*r,-.86*r);
      c.bezierCurveTo(-.18*r,-.94*r,.18*r,-.94*r,.175*r,-.86*r);
      c.lineTo(.22*r,-.40*r);
      c.quadraticCurveTo(.23*r,-.32*r,.13*r,-.37*r);
      c.quadraticCurveTo(0,-.43*r,-.13*r,-.37*r);
      c.quadraticCurveTo(-.23*r,-.32*r,-.22*r,-.40*r);
      c.closePath();c.fill();c.restore();
    }
    c.beginPath();c.arc(0,0,radius*.275,0,Math.PI*2);c.fill();
    c.restore();
  }
  #reelDraw(){const g=this.game,c=this.ctx;c.clearRect(0,0,g.width,g.height);
    if(this.blockArtwork.complete&&this.blockArtwork.naturalWidth)c.drawImage(this.blockArtwork,0,0,760,570);
    else{c.fillStyle='#030510';c.fillRect(0,0,760,570);}
    // Preserve the Tape Arcade backdrop, but clear inherited WALL OF SOUND HUD artwork.
    c.fillStyle='#000';c.fillRect(21,50,410,30);c.fillRect(593,88,145,465);
    c.textBaseline='middle';c.textAlign='left';c.font='bold 19px ZXGames, ZX, monospace';c.fillStyle='#fff';c.fillText('LEVEL 3 :',32,64);
    c.fillStyle='#ef34db';c.fillText('NEW WAVE',148,64);
    for(const r of g.reels)if(r.alive)this.#reelSprite(r.x+12,r.y+12,r.color,r.spin);
    const p=g.player;this.#alienDrawPlayer(Math.round(p.x),Math.round(p.y));
    if(g.bullet){c.fillStyle='#fff';c.fillRect(g.bullet.x,g.bullet.y,g.bullet.w,g.bullet.h);}
    for(const f of g.fragments){c.fillStyle=({red:'#fc313c',green:'#2ae95d',blue:'#2767ff',yellow:'#f9e824',cyan:'#00edfa',magenta:'#ef34db'})[f.color];c.fillRect(f.x,f.y,3,8);}
    // WALL OF SOUND / TAPE ATTACK fixed sidebar geometry, without screenshot text underneath.
    c.fillStyle='#000';c.fillRect(597,91,137,459);c.fillStyle='#fff';c.font='bold 15px ZXGames, ZX, monospace';
    const label=(t,y)=>{c.fillStyle='#fff';c.fillText(t,608,y);};const number=(t,y)=>{c.fillStyle='#f9e824';c.font='bold 23px ZXGames, ZX, monospace';c.fillText(t,608,y);c.font='bold 15px ZXGames, ZX, monospace';};
    label('SCORE',101);number(String(g.score).padStart(6,'0'),123);label('LIVES',151);
    for(let i=0;i<Math.min(g.lives,5);i++)this.#reelSprite(620+i*23,177,'cyan',0,8);
    label('LEVEL',204);number('3-'+g.level,226);label('REELS LEFT',257);number(String(g.reels.filter(r=>r.alive).length).padStart(2,'0'),278);
    c.fillStyle='#1641ff';c.fillRect(604,299,124,3);label('NEXT WAVE',317);
    ['red','green','blue','yellow','cyan','magenta'].forEach((col,i)=>this.#reelSprite(619+(i%3)*36,346+Math.floor(i/3)*28,col,0,8));
    c.fillStyle='#1641ff';c.fillRect(604,389,124,3);c.fillStyle='#ef34db';c.font='bold 13px ZXGames, ZX, monospace';c.fillText('EVIL REEL',607,414);c.fillText('APPROACHING!',607,432);
    // An original miniature reel-to-reel machine boss portrait; gameplay awaits shared boss/conversion support.
    c.fillStyle='#c3cbd2';c.fillRect(625,445,78,62);c.fillStyle='#050c14';c.fillRect(631,452,66,36);
    this.#reelSprite(648,470,'cyan',0,12);this.#reelSprite(680,470,'magenta',0,12);c.fillStyle='#ef3038';c.fillRect(643,495,42,5);
    c.fillStyle='#f9e824';c.font='bold 17px ZXGames, ZX, monospace';c.fillText('EVIL REEL',609,527);
    this.#drawMessage();
  }

}

root.DroneMatureGameRuntime=GameRuntime;
})(window);

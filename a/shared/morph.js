/* Morph rows (12-03, partner feedback: the tile row up top goes back to the fluid shape morph, matching
   https://amigostudios.github.io/amigo-animation-wireframes/tiles/ ).

   Morph.Row is Kit.Field in Shape morph with the /tiles/ feel left exactly as it is (same shapes, same spring .14 / .7,
   same neighbors reach and stagger, Amigo color under the cursor), plus two things a one-row strip needs:

   1. The swell. /tiles/ is grey until someone touches it, so a row nobody is pointing at would sit still. Every few
      seconds a swell rolls through the row from the left: each tile morphs in turn and settles back, all in grey.
      Only the wave tiles answer in color: they stand up and break, pacific blue and cream, as the swell reaches them
      (the curl faces right, so the swell always travels left to right). Amigo color stays the reward for a real touch.
      A real cursor or finger takes over at once; the swell waits 3 s after it leaves. Off screen it does not run.
   2. Touch. Kit.Field taps random tiles in color on touch screens; on a six-tile row that lit half the row every two
      seconds. Here those taps are ignored, the swell does the idle work, and a real tap brings the color and holds it for a second.

   opt (on top of Kit.Field's): swell {stag, hold, gap, first} in ms, or false; quiet:true = lower-contrast greys
   (for a row that should sit back, like the band above Start a project).
   Reduced motion: no swell, no springs (states snap), same as Kit.Field. */
(function(){
'use strict';
const K=window.Kit,strength=d=>d===0?1:d<=1.01?.8:.55;
/* quiet greys [tile, shape]: near the page ground, so the row reads as texture until it moves */
const QG=[['#1E1D1C','#383634'],['#262523','#454340'],['#2B2A28','#1C1B1A'],['#1E1D1C','#514E4A'],['#242322','#3A3836'],['#2B2A28','#5C5955'],['#323130','#201F1E']],QW=['#262523','#77736D'];
class Row extends K.Field{
  constructor(canvas,opt={}){opt.mode='morph';super(canvas,opt);
    /* a finger "leaves" the moment it lifts, so on /tiles/ a tap is over in a few frames. Here a touch is remembered
       where it landed and held for about a second, long enough for the shape to morph and the color to read. */
    const real=e=>{const now=performance.now();if(e.pointerType==='mouse'){this.mouseAt=now;this.tx=undefined;return}
      const r=canvas.getBoundingClientRect();this.touchAt=now;this.tx=(e.clientX-r.left)*(this.W/r.width);this.ty=(e.clientY-r.top)*(this.H/r.height)};
    canvas.addEventListener('pointermove',real);canvas.addEventListener('pointerdown',real)}
  layout(){super.layout();if(this.o.quiet&&this.tiles)for(const t of this.tiles){if(t.q)continue;t.q=1;t.g=t.kind==='wave'?QW:QG[(t.i*3+t.j*5)%QG.length]}}
  frame(time){const c=this.c,b0=c.getBoundingClientRect();
    /* off screen: nothing runs, and the next swell waits until the row has been back in view for a moment */
    if(b0.bottom<-50||b0.top>innerHeight+50){this.last=time;this.sw=null;if(this.swAt!==undefined)this.swAt=time+900;return}
    const now=this.now=time;this.acc+=Math.min(100,time-this.last||16);this.last=time;
    const S=this.S,tiles=this.tiles,o=this.o.swell||{},stag=o.stag||150,hold=o.hold||620;
    /* the pointer: on touch screens only a real finger counts (Kit.Field's random taps are skipped) */
    const tch=this.tx!==undefined&&now-this.touchAt<950,live=this.woke&&(tch||(this.cx>-900&&(!K.touchy||now-(this.mouseAt||-1e9)<1800)));
    let nt=null;if(live){const h=this.hoverT,u=(tch?this.tx:this.cx)/S,v=(tch?this.ty:this.cy)/S,p=.14;if(h&&u>=h.i-p&&u<h.i+1+p&&v>=h.j-p&&v<h.j+1+p)nt=h;else{const i=Math.floor(u),j=Math.floor(v);nt=tiles.find(q=>q.i===i&&q.j===j)||null}}
    this.hoverT=nt;
    /* the swell: starts a while after the row wakes, then every gap; a touch cancels it */
    if(!K.still&&this.woke&&this.o.swell!==false){
      if(live){this.sw=null;this.swAt=now+(o.after||3000)}
      else if(!this.sw){if(this.swAt===undefined)this.swAt=now+(o.first||2400);if(now>=this.swAt&&!document.hidden)this.sw={t0:now}}
      else if(now>this.sw.t0+(this.C+this.R)*stag+hold+450){this.sw=null;this.swAt=now+(o.gap||6000)}}
    const sw=this.sw;
    for(const t of tiles){let w=0,d=0;if(nt){d=Math.hypot(t.i-nt.i,t.j-nt.j);if(d<=1.5001)w=strength(d)}
      if(w!==t.w){t.w=w;t.wAt=now+(w>0?d*55:(t.dl||0)*30);if(w>0)t.dl=d}
      let H=now>=t.wAt?t.w:t.Hh||0;t.Hh=H;if(t.pAt>=0&&now>=t.pAt&&now<t.pEnd)H=Math.max(H,1);
      if(t.showAt&&now>=t.showAt){t.show=1;t.showAt=0}
      /* T = what the shape follows, Cc = what the color follows. A swell moves shapes only, except on a wave tile. */
      let A=0;if(sw){const s=sw.t0+(t.i+t.j*.6)*stag,wv=t.kind==='wave';if(now>=s&&now<s+hold+(wv?450:0))A=1}
      const T=Math.max(H,A),Cc=Math.max(H,t.kind==='wave'?A:0);t.H=H;if(t.T!==T||t.Cc!==Cc){t.T=T;t.Cc=Cc;this.dirty=true}}
    let n=0;while(this.acc>=16.67&&n<5){
      for(const t of tiles){
        if(t.v!==t.show){if(K.still){t.v=t.show}else{t.vv+=(t.show-t.v)*.16;t.vv*=.68;t.v+=t.vv;if(Math.abs(t.show-t.v)<.002&&Math.abs(t.vv)<.002){t.v=t.show;t.vv=0}}this.dirty=true}
        if(K.still){if(t.m!==t.T||t.c!==t.Cc){t.m=t.T;t.c=t.Cc;t.mv=0;this.dirty=true}continue}
        if(Math.abs(t.mv)<.0006&&Math.abs(t.T-t.m)<.0006&&Math.abs(t.Cc-t.c)<.002){if(t.m!==t.T||t.c!==t.Cc||t.mv){t.m=t.T;t.c=t.Cc;t.mv=0;this.dirty=true}continue}
        t.mv+=(t.T-t.m)*.14;t.mv*=.7;t.m+=t.mv;t.c+=(t.Cc-t.c)*(t.Cc>t.c?.22:.05);this.dirty=true}
      this.acc-=16.67;n++}
    if(n===5)this.acc=0;
    if(!this.dirty)return;this.dirty=false;this.draw()}
}
window.Morph={Row};
})();

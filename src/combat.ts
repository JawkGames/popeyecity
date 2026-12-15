import {axes,held} from './input'
type Stage={title:string,boss:string,story:string,taunt:string,roster:number[],hazard:string}
const files=import.meta.glob<Stage>('./stages/*.json',{eager:true,import:'default'})
export const stages=Array.from({length:10},(_,i)=>files['./stages/'+(i+1)+'.json'])
export const save={open:0,stage:0,wave:0,cash:0,str:0,armor:0,power:0,best:0,med:0,mode:1,sound:true,wins:0,xp:0,lang:navigator.language.slice(0,2)}
try{Object.assign(save,JSON.parse(localStorage.harbor||'{}'))}catch{}
export function persist(){if(!location.pathname.startsWith('/tests/'))localStorage.harbor=JSON.stringify(save)}
export const clamp=(v:number,min:number,max:number)=>Math.min(max,Math.max(min,v))
let audio:AudioContext
export function tone(freq:number,duration=.12,vol=.055){
 if(!save.sound)return
 audio??=new AudioContext();if(audio.state==='suspended')void audio.resume()
 const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime
 o.type='triangle';o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(freq*.52,t+duration)
 g.gain.value=vol;g.gain.exponentialRampToValueAtTime(.0001,t+duration)
 o.connect(g).connect(audio.destination);o.start();o.stop(t+duration)
}
export class Unit{
 face=1;flash=0;cd=0;warn=0;move=0;turn=0;max:number;pattern=0
 constructor(public x:number,public y:number,public id:number,public hp:number,public art:string){this.max=hp}
}
export class Fight{
 level=save.stage;stage=stages[this.level];wave=save.wave
 hero=new Unit(250,390,-1,115+20*save.armor+Math.floor(save.xp/30)*4,'k0')
 enemies:Unit[]=[];loot:Unit[]=[];shots:Unit[]=[]
 effects:{x:number,y:number,msg:string,t:number}[]=[]
 time=0;energy=50;chain=0;combo=0;air=0;hit=0;freeze=0;guard=false;slow=0;gear=0;revived=false;hazard=4;target=0;beat=0;earned=0
 constructor(){this.spawn()}
 spawn(){
 const l=this.level,w=this.wave,boss=w===2
 this.shots=[];this.loot=[new Unit(470,436,-2,1,'c22'),new Unit(810,330,-2,1,'c22')]
 this.enemies=(boss?[24+l]:this.stage.roster.slice(w,w+2+Number(l>1))).map((id,i)=>{
 const elite=!boss&&w===1&&i===0&&l>=2
 const hp=boss?245+l*34:38+l*4+id%4*5+(elite?38:0)
 const e=new Unit(i===1?60:650+100*i,340+i*57,id,hp,boss?'k'+(15+l):elite?'c'+(12+l):id<10?'k'+(5+id):'c'+(id-10))
 e.face=i===1?1:-1;e.cd=.5+i*.3;return e})
 }
 pop(u:Unit,msg:string){this.effects.push({x:u.x,y:u.y-120,msg,t:.52})}
 damage(n:number){
 const h=this.hero
 if(h.flash>0||this.air>.19&&this.air<.52)return
 const d=Math.round(n*[.65,1,1.4][save.mode]*(this.guard?.2:1))
 h.hp-=d;h.flash=.58;this.pop(h,'−'+d);tone(97,.2,.15)
 if(h.hp<=0&&save.med){save.med--;persist();h.hp=h.max*.5;this.pop(h,'+ HP')}
 }
 attack(kick:boolean,burst:boolean){
 const h=this.hero
 if(burst)this.energy-=50
 h.cd=burst?.52:kick?.39:.24;this.hit=h.cd*.68;h.art=kick?'k3':'k2'
 const reach=burst?320:this.gear?185:kick?155:128
 const near=this.enemies.filter(e=>Math.abs(h.y-e.y)<61).sort((a,b)=>Math.abs(h.x-a.x)-Math.abs(h.x-b.x))[0]
 if(near&&Math.abs(h.x-near.x)<reach)h.face=Math.sign(near.x-h.x)||1
 tone(220)
 if(burst){this.pop(h,'HURRICANE!');h.flash=.55}
 for(const e of [...this.enemies,...this.loot]){
 const dx=e.x-h.x
 if(e.id< -2||Math.abs(dx)>reach||Math.abs(h.y-e.y)>(burst?175:60)||!burst&&dx*h.face< -36)continue
 if(e.id===-2){e.id=-3;e.art=this.gear?'c24':'c23';this.gear+=6;this.pop(e,'+6 POWER');continue}
 this.chain=this.combo>0?this.chain+1:1;this.combo=1.05;save.best=Math.max(this.chain,save.best)
 const dmg=Math.round((burst?46:kick?21:12)*(1+save.str*.13)*(this.air>0?1.3:1)*(this.gear?1.35:1)*(this.chain%3===0?1.45:1)*(e.id===13&&!kick&&!burst?.35:1))
 if(!burst)this.energy=Math.min(100,this.energy+8+save.power*2)
 e.hp-=dmg;e.flash=.15;e.x=clamp(e.x+(Math.sign(dx)||1)*(burst?136:kick?53:18),40,920)
 if(e.id<24&&(burst||kick&&this.chain%3===0)){e.warn=0;e.cd=.36}
 this.pop(e,e.hp<=0?'KO!':String(dmg));tone(135,.2,.24);this.freeze=.046
 if(e.hp<=0){this.earned+=5;this.loot.push(new Unit(e.x,e.y,-3,1,'c23'))}
 }
 if(this.gear)this.gear--
 this.enemies=this.enemies.filter(e=>e.hp>0)
 }
 step(dt:number){
 if(this.freeze>0){this.freeze-=dt;return}
 const h=this.hero;this.time+=dt;this.combo-=dt;this.slow-=dt;this.hazard-=dt
 if(this.time>this.beat){this.beat+=.28;tone([147,220,294,330,196,247,220,165][Math.floor(this.beat/.28)%8]*(1+this.level*.035),.22,.027)}
 this.effects=this.effects.filter(p=>(p.t-=dt)>0)
 h.flash-=dt;h.cd-=dt;this.hit-=dt;this.air=Math.max(0,this.air-dt)
 this.guard=held('i')
 if(held('l')&&!this.air&&!this.guard)this.air=.58
 const [a,b]=axes(),speed=(this.guard?95:this.slow>0?135:268)*dt/Math.max(1,Math.hypot(a,b))
 h.x=clamp(h.x+a*speed+(this.level===8?Math.sin(this.time)*dt*60:0),40,920)
 h.y=clamp(h.y+b*speed*.64,313,469)
 if(a)h.face=Math.sign(a)
 if(this.hit<=0)h.art=h.flash>.4?'k4':this.air||((a||b)&&this.time% .3<.17)?'k1':'k0'
 if(h.cd<=0&&!this.guard&&(held('j')||held('k')||held('u')&&this.energy>=50))this.attack(held('k'),held('u')&&this.energy>=50)
 this.loot=this.loot.filter(e=>{
 if(e.id===-2||Math.hypot(e.x-h.x,e.y-h.y)>53)return true
 if(e.art==='c24')h.hp=Math.min(h.max,h.hp+32);else this.earned+=4
 tone(990);return false})
 if(this.hazard<1&&!this.target)this.target=h.x
 if(this.hazard<=0){
 if(Math.abs(this.target-h.x)<48+this.level*3){this.damage(10+this.level);if(this.level===6)this.slow=2}
 this.target=0;this.hazard=5-this.level*.18}
 for(const e of this.enemies){
 const dx=h.x-e.x,dy=h.y-e.y,id=e.id,boss=id>=24,elite=e.max>90&&!boss,fast=boss&&e.hp<e.max/2
 e.cd-=dt;e.flash-=dt;e.move-=dt
 if(e.warn>0){
 e.warn-=dt
 if(e.warn<=0){
 e.move=.23;e.cd=fast||elite?.54:1.14
 if(e.pattern===1){for(let i=0;i<(fast?3:1);i++)this.shots.push(new Unit(e.x,e.y+(i-1)*(fast?39:0),id,e.face*335,'c22'))}
 else{
 if(e.pattern===2)e.x=clamp(e.x+e.face*Math.min(230,Math.abs(dx)),40,920)
 if(Math.abs(h.x-e.x)<(e.pattern===3?183:120)&&Math.abs(dy)<(e.pattern===3?95:50)){
 this.damage(boss?19:8+id%6);if(id===18)this.slow=1.6}}
 }
 continue}
 e.face=Math.sign(dx)||1
 e.pattern=boss?(id+e.turn*(id%2?3:1)+(fast?1:0))%4:elite&&e.turn%2?2:[2,3,10,16,17].includes(id)?1:[6,19,20].includes(id)?2:[4,5,12,14,23].includes(id)?3:0
 const range=[90,470,245,145][e.pattern],s=dt*(86+id%7*10+(fast||elite?54:0))
 if(e.flash>0&&!boss)continue
 if(Math.abs(dy)>26)e.y+=Math.sign(dy)*s*.78
 if(Math.abs(dx)>range)e.x+=e.face*s
 else if(Math.abs(dy)<40&&e.cd<=0){e.warn=fast?.32:.54;e.turn++}
 else if(id===6&&e.cd>.2)e.x=clamp(e.x-e.face*s,40,920)
 }
 this.shots=this.shots.filter(p=>{p.x+=dt*p.hp;if(Math.hypot(p.x-h.x,p.y-h.y)<46){this.damage(13);return false}return p.x>0&&p.x<960})
 if(h.hp<=0)return 'lost'
 if(!this.enemies.length){
 save.cash+=this.earned;this.earned=0;save.xp+=5
 if(++this.wave===3){save.wins|=1<<this.level;save.open=Math.max(save.open,Math.min(9,this.level+1));save.wave=0;save.cash+=50;persist();return 'won'}
 save.wave=this.wave;persist();h.hp=Math.min(h.max,h.hp+24);this.spawn();return 'next'}
 }
}

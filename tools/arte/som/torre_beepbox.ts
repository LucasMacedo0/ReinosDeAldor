import {Song, Synth} from "./synth/synth";
import {EditorConfig} from "./editor/EditorConfig";
declare const process:any, require:any; const fs=require("fs");
const all:any[]=[]; for(const c of (EditorConfig as any).presetCategories) for(const p of c.presets) all.push(p);
const pre=(n:string,v:number,o:any={})=>{const p=all.find(q=>q.name===n);if(!p)throw n;return {...JSON.parse(JSON.stringify(p.settings)),volume:v,...o}};
const T=12;
const Dm=[50,57,62,65],Bb=[46,53,58,62],F=[53,57,60,65],C=[48,55,60,64],Gm=[43,50,55,58],A=[45,52,57,61];
const PA=[Dm,Bb,F,C,Dm,Gm,A,A],PB=[Bb,C,Dm,F,Gm,Bb,A,A],H=[...PA,...PA,...PB,...PA];
const note=(ps:number[],b:number,d:number,v0=100,v1=v0)=>({pitches:ps.map(x=>x-12),points:[{tick:b*T,pitchBend:0,volume:v0,forMod:false},{tick:(b+d)*T,pitchBend:0,volume:v1,forMod:false}],continuesLastPattern:false});
const seq=(L:number[][],off=0,v=100)=>{let b=0;return L.map(([p,d])=>{const n=note([p+off],b,d*.97>d?d:d,v,v*.85);b+=d;return n})};
const MA=[[[62,1.5],[64,.5],[65,1],[69,1]],[[65,1.5],[67,.5],[62,2]],[[60,1],[65,1],[69,2]],[[67,1.5],[65,.5],[64,2]],[[62,1],[65,1],[69,1],[74,1]],[[70,1.5],[69,.5],[67,2]],[[64,1],[69,1],[73,1],[76,1]],[[73,2],[69,2]]];
const MB=[[[74,1],[77,1],[82,1.5],[81,.5]],[[79,2],[76,1],[79,1]],[[81,3],[77,1]],[[81,1],[84,1],[81,2]],[[82,1.5],[81,.5],[79,1],[74,1]],[[77,1],[74,1],[77,1],[79,1]],[[81,2],[76,2]],[[73,1],[76,1],[81,2]]];
const ch:Record<string,any[]>={cordas:[],coro:[],baixo:[],harpa:[],trompa:[],violino:[],timpano:[]};
for(let i=0;i<32;i++){const s=i>>3,k=i&7,h=H[i],up=h.map(x=>x<55?x+12:x);
 ch.cordas.push([note([...new Set(up)].slice(0,4),0,4,s===0?60:80,s===0?75:90)]);
 ch.coro.push(s>=2?[note([h[2]+(h[2]<60?12:0),h[3]+(h[3]<60?12:0)],0,4,70,95)]:s===1&&k>3?[note([h[2]+(h[2]<60?12:0)],0,4,40,70)]:[]);
 const r=h[0]-12; ch.baixo.push(s===0?[note([r+(r<34?12:0)],0,4,80,60)]:s===1?[note([r+(r<34?12:0)],0,2,90,70),note([r+(r<34?12:0)],2,2,90,70)]:[0,1,1.5,2,3,3.5].map((b,j)=>note([r+(r<34?12:0)+(j===5?7:0)],b,[1,.5,.5,1,.5,.5][j],100,60)));
 const ar=[h[0]+12,h[1]+12,h[2]+12,h[3]+12,h[2]+24,h[3]+12,h[2]+12,h[1]+12]; ch.harpa.push(ar.map((p,j)=>note([p],j*.5,.5,s===0?90:70,40)));
 ch.trompa.push(s===1?seq(MA[k],0,90):s===3?seq(MA[k],0,100):s===2?seq(MB[k],-12,60):[]);
 ch.violino.push(s===2?seq(MB[k],0,95):s===3?seq(MA[k],12,90):[]);
 ch.timpano.push(s>=2?[note([38],0,.5),note([38],1.5,.5,70),note([k===7?45:38],2,.5,90),note([38],3,.25,60),note([38],3.25,.25,70),note([38],3.5,.25,80),note([38],3.75,.25,95)]:k===7?[0,.5,1,1.5,2,2.25,2.5,2.75,3,3.25,3.5,3.75].map((b,j)=>note([38],b,.25,30+j*6)):k===0&&s?[note([38],0,1)]:[]);
}
const chan=(ps:any[],ins:any)=>({type:"pitch",octaveScrollBar:3,instruments:[ins],patterns:ps.map(n=>({notes:n})),sequence:ps.map((_,i)=>i+1)});
const J={format:"BeepBox",version:9,scale:"expert",key:"C",introBars:0,loopBars:32,beatsPerBar:4,ticksPerBeat:T,beatsPerMinute:92,layeredInstruments:false,patternInstruments:false,channels:[
 chan(ch.cordas,pre("strings",70)),chan(ch.coro,pre("choir tenor",22)),chan(ch.baixo,pre("contrabass",75)),chan(ch.harpa,pre("harp",85)),chan(ch.trompa,pre("french horn",85)),chan(ch.violino,pre("violin",100)),chan(ch.timpano,pre("timpani",65))]};
const solo=process.argv[2]; if(solo) J.channels.forEach((c:any,i)=>{if(i!==+solo)c.patterns.forEach((p:any)=>p.notes=[])});
const song=new Song(); song.fromJsonObject(J); const b64=song.toBase64String(); fs.writeFileSync("/tmp/bb/url.txt","https://www.beepbox.co/#"+b64);
const sy=new Synth(b64); sy.samplesPerSecond=44100; sy.loopRepeatCount=1; sy.computeDelayBufferSizes&&(sy as any).computeDelayBufferSizes(); const bar=(sy as any).getSamplesPerBar(),N=Math.ceil(bar*64),L=new Float32Array(N),R=new Float32Array(N); (sy as any).initModFilters?.(song); (sy as any).warmUpSynthesizer(sy.song);
for(let i=0;i<N;i+=4096){(sy as any).synthesize(L.subarray(i,Math.min(N,i+4096)),R.subarray(i,Math.min(N,i+4096)),Math.min(4096,N-i),true)}
const a=Math.round(bar*32),o=new Float32Array((N-a)*2);let mx=0;for(let i=a;i<N;i++){o[(i-a)*2]=L[i];o[(i-a)*2+1]=R[i];mx=Math.max(mx,Math.abs(L[i]))} fs.writeFileSync("/tmp/bb/o.f32",Buffer.from(o.buffer)); console.log("dur",(N-a)/44100,"pico",mx,"url",b64.length);

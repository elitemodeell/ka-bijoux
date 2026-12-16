// Small, local-only TestFlight trace. No URLs, tokens, customer data or telemetry uploads.
const origin=performance.now();
type Sample={name:string;atMs:number;durationMs?:number;status?:number};
const samples:Sample[]=[];const first=new Set<string>();
const counts:Record<string,number>={};
const gauges:Record<string,()=>unknown>={};
export function registerPerformanceGauge(name:string,read:()=>unknown){gauges[name]=read;return()=>{if(gauges[name]===read)delete gauges[name];};}
export function traceCount(name:string){counts[name]=(counts[name]??0)+1;}
export function trace(name:string,durationMs?:number,status?:number){samples.push({name,atMs:Math.round(performance.now()-origin),...(durationMs===undefined?{}:{durationMs:Math.round(durationMs)}),...(status===undefined?{}:{status})});if(samples.length>120)samples.shift();}
export function traceFirst(name:string){if(first.has(name))return;first.add(name);trace(name);}
export function performanceSnapshot(){return {measurement:'JavaScript initialization and network/render markers; not native launch time or resident memory',samples:[...samples],counts:{...counts},gauges:Object.fromEntries(Object.entries(gauges).map(([key,read])=>[key,read()]))};}
export function measureFrames(){if(process.env.EXPO_PUBLIC_KA_ENVIRONMENT!=='current-testflight')return()=>{};let previous=performance.now(),frames=0;const gaps:number[]=[];let stopped=false;const tick=(at:number)=>{if(stopped)return;gaps.push(at-previous);previous=at;if(++frames<180)requestAnimationFrame(tick);else{gaps.sort((a,b)=>a-b);trace('home.frame_gap_p95',gaps[Math.floor(gaps.length*.95)]);trace('home.frame_gap_max',gaps.at(-1));}};requestAnimationFrame(tick);return()=>{stopped=true;};}

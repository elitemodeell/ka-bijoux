import {describe,expect,it,vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {runInNewContext} from 'node:vm';
import ts from 'typescript';
function render(reduced=false){
 let effect:any,appListener:any,motionListener:any;
 const animation={start:vi.fn(),stop:vi.fn()},removeApp=vi.fn(),removeMotion=vi.fn(),timing=vi.fn(),setValue=vi.fn();
 const dependencies:Record<string,any>={react:{useRef:(current:any)=>({current}),useEffect:(fn:any)=>{effect=fn;}},'react/jsx-runtime':{jsx:(type:any,props:any)=>({type,props}),jsxs:(type:any,props:any)=>({type,props})},'expo-linear-gradient':{LinearGradient:'Gradient'},'react-native':{
  AccessibilityInfo:{isReduceMotionEnabled:async()=>reduced,addEventListener:(_name:string,fn:any)=>{motionListener=fn;return{remove:removeMotion};}},
  AppState:{currentState:'active',addEventListener:(_name:string,fn:any)=>{appListener=fn;return{remove:removeApp};}},
  Animated:{Value:class{setValue=setValue;interpolate(){return 0;}},View:'AnimatedView',timing,loop:()=>animation},StyleSheet:{create:(s:any)=>s,absoluteFill:{}},View:'View'}};
 const mod={exports:{} as any};runInNewContext(ts.transpileModule(readFileSync(resolve('../mobile/components/product/CatalogSkeleton.tsx'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText,{module:mod,exports:mod.exports,require:(name:string)=>dependencies[name]});
 mod.exports.CatalogSkeleton();return{cleanup:effect(),animation,timing,removeApp,removeMotion,background:()=>appListener('background'),foreground:()=>appListener('active'),motion:(value:boolean)=>motionListener(value)};
}
describe('native shimmer lifecycle',()=>{
 it('uses one native non-interaction animation, pauses in background and releases subscriptions',async()=>{
  const s=render();await Promise.resolve();expect(s.timing).toHaveBeenCalledTimes(1);expect(s.timing.mock.calls[0][1]).toMatchObject({useNativeDriver:true,isInteraction:false});
  s.background();const starts=s.animation.start.mock.calls.length;s.motion(false);expect(s.animation.start).toHaveBeenCalledTimes(starts);
  s.foreground();expect(s.animation.start).toHaveBeenCalledTimes(starts+1);s.cleanup();expect(s.removeApp).toHaveBeenCalledOnce();expect(s.removeMotion).toHaveBeenCalledOnce();expect(s.animation.stop).toHaveBeenCalled();
 });
 it('honours reduced motion without allocating a running animation',async()=>{const s=render(true);await Promise.resolve();expect(s.animation.start).not.toHaveBeenCalled();s.cleanup();});
});

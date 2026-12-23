import * as THREE from '../vendor/three.module.js';
import assert from 'node:assert/strict';
import test from 'node:test';
test('simulated controls allow all 60 serves to be scored with nine spin answers alone',async()=>{
const ctx=new Proxy({},{get:(o,k)=>()=>ctx});
const node=()=>({getContext:t=>t==='2d'?ctx:null,style:{},dataset:{},clientWidth:800,clientHeight:600,append(){},setAttribute(){},addEventListener(k,f){this["on"+k]=f},classList:{toggle(){},add(){},remove(){}},getBoundingClientRect:()=>({width:800,height:600})});
const views=[5,6,7].map(view=>({...node(),dataset:{view:String(view)}}));
const elements={},select=k=>elements[k]??=node();
const tabs=['challenge','return','lab'].map(mode=>({...node(),dataset:{mode}}));
Object.assign(globalThis,{localStorage:{getItem:k=>k.endsWith("settings")?JSON.stringify({difficulty:5}):null},window:globalThis,THREE,document:{createElement:node,querySelector:select,querySelectorAll:k=>k==='.mode-tab'?tabs:k==='[data-view]'?views:[]},devicePixelRatio:1,ResizeObserver:class{observe(){}},cancelAnimationFrame(){},requestAnimationFrame(){},setInterval(){}});
for(let name of ['mechanics','references','recognition','rig/humanoid','rig/hand','opponent','training','scene','app'])await import('../'+name+'.js');
for(let tab of tabs){tab.onclick();select('#contactBtn').onclick();assert.ok(select('#sidePanel').innerHTML.length>0)}


globalThis.innerWidth=900;
tabs[0].onclick();
for(const v of views)v.onclick();select('#compare').onclick();assert.equal(select('#vectors').hidden,true);select('#compare').onclick();select('#spinHand').value='left';
select('#spinHand').onchange();
select('#jointDebug').onclick();
select('#contactBtn').onclick();
assert.match(select('#anglesPanel').innerHTML,/触球.*前臂旋转.*桡偏/);
select('#jointDebug').onclick();
select('#spinHand').value='right';
select('#spinHand').onchange();
const answers=SpinPhysics.SPINS.map(answer=>({...node(),dataset:{answer}}));
document.querySelectorAll=k=>k==='[data-answer]'?answers:k==='.mode-tab'?tabs:[];
for(let i=0;i<60;i++){
 tabs[0].onclick();
 select('#reference').value=String(i);
 select('#reference').onchange();
 const html=select('#sidePanel').innerHTML;
 assert.equal((html.match(/data-answer=/g)||[]).length,9);
 assert.ok(!html.includes('data-length='));
 answers[SpinReferences[i].spin].onclick();
 select('#submitAnswer').onclick();
 assert.ok(select('#sidePanel').innerHTML.includes('旋转正确'));
 assert.ok(select('#sidePanel').innerHTML.includes('<b>'+SpinReferences[i].name+'</b>'));
 assert.ok(select('#sidePanel').innerHTML.includes('<strong lang="en">'+SpinReferences[i].english.replaceAll('&','&amp;')+'</strong>'));
 select('#nextQ').onclick();
 if(i%10===9){assert.ok(select('#sidePanel').innerHTML.includes('10 / 10'));select('#again').onclick()}
}
});

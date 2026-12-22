(function(root){
  'use strict';
  const KEY='spinlab-v2-training';
  const blank=()=>({version:2,questions:0,correct:0,bySpin:{},byLength:{},byFamily:{},byGrip:{},byHandedness:{},errors:{},sessions:[]});
  function load(){
    try{return Object.assign(blank(),JSON.parse(localStorage.getItem(KEY)||'{}'));}catch(_){return blank()}
  }
  function save(data){try{localStorage.setItem(KEY,JSON.stringify(data));return true}catch(_){return false}}
  function bump(map,key){map[key]=(map[key]||0)+1}
  function record(entry){
    const data=load();data.questions++;if(entry.correct)data.correct++;
    for(const [map,key] of [['bySpin',entry.spin],['byLength',entry.length],['byFamily',entry.family],['byGrip',entry.grip],['byHandedness',entry.handedness]])if(key)bump(data[map],key);
    if(entry.error)bump(data.errors,entry.error);
    data.sessions.unshift({at:new Date().toISOString(),mode:entry.mode||'challenge',correct:!!entry.correct,spin:entry.spin||'',length:entry.length||''});
    data.sessions=data.sessions.slice(0,30);save(data);return data;
  }
  function reset(){save(blank());return blank()}
  function intensity(rps){return rps<5?'弱':rps<14?'中':'强'}
  function lengthFor(path){return path?.length?.label||'未知长度'}
  root.SpinTraining=Object.freeze({KEY,load,save,record,reset,intensity,lengthFor});
})(globalThis);

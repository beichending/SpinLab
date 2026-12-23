(function(){
  'use strict';
  const P=window.SpinPhysics, $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
  const field=$('#threeRoot'), panel=$('#sidePanel');
  if(!P || !window.SpinView || !window.SpinOpponent || !window.SpinTraining || !window.THREE){
    panel.textContent='缺少本地脚本。请将 vendor、mechanics.js、opponent.js、scene.js 与网页保存在同一目录后刷新。';
    return;
  }
  const scene=SpinView.create(field);
  const S=P.SPINS;
  const order=[S[5],S[0],S[7],S[2],S[4],S[3],S[6],S[1],S[8]];
  const captions=['接球者视角','右侧视角','俯视 · 上方为对手','全台视角','正面视角','触球正面','触球侧面','触球背面'];
  const titles={challenge:['SPIN RECOGNITION','观察对手击球'],lab:['CONTACT LAB','观察摩擦与转轴'],return:['RETURN CHALLENGE','调整你的接球']};
  const presets=P.PRESETS;
  const makeRound=()=>({number:1,score:0,first:0,quality:0,question:null,selected:null,done:false,summary:false});
  const rounds={challenge:makeRound(),return:makeRound()};
  const lab={params:P.design('上旋'),active:'上旋',guides:true};
  Object.assign(lab.params,{tossHeight:lab.params.tossHeight??.18,tossSide:lab.params.tossSide??0,tossForward:lab.params.tossForward??0});
  const saved=SpinTraining.load();
  const settings=Object.assign({difficulty:1,handedness:'any',grip:'any',family:'any'},(()=>{try{return JSON.parse(localStorage.getItem('spinlab-settings')||'{}')}catch(_){return {}}})());
  let mode='challenge', view=0, clip, progress=0, playing=false, slow=false, last=0, token=0,toastId;
  const round=()=>rounds[mode];
  const current=()=>mode==='lab'?lab:round();
  const setText=(sel,v)=>{$(sel).textContent=v};
  const format=(n,d=1)=>n.toFixed(d);
  function toast(message) {
    clearTimeout(toastId);setText('#toast',message);$('#toast').classList.add('show');
    toastId=setTimeout(()=>$('#toast').classList.remove('show'),2400);
  }
  function newQuestion(r) {
    r.selected=null;r.done=false;r.firstResult=null;r.result=null;r.tech='挡球';
    r.params={...presets[r.tech]};
    const pool=window.SpinReferences;
    const ref=pool[Number(mode==='challenge'?settings.spinReference:settings.reference)]||pool[Math.floor(Math.random()*pool.length)];
    r.question=mode==='challenge'?SpinRecognition.question(ref,Math.random,{handedness:settings.spinHand==='left'?'left':'right'}):window.referenceQuestion(ref,true);

  }
  function explain(hit){
    const p=hit.parts,t=hit.tangent;
    if(p.rps<P.ZERO_RPS)
      return '球拍主要沿法线撞球。接触处只有 '+format(P.len(t),2)+' m/s 的相对切向速度，产生的旋转低于训练阈值。';
    const dx=Math.abs(hit.r.x)>.002?(hit.r.x>0?'右':'左'):'';
    const dy=Math.abs(hit.r.y)>.002?(hit.r.y>0?'上':'下'):'';
    const brush=(Math.abs(t.x)>.2*P.len(t)?(t.x>0?'右':'左'):'')+
      (Math.abs(t.y)>.2*P.len(t)?(t.y>0?'上':'下'):'');
    const top=Math.abs(p.top)>.4143*Math.abs(p.side);
    const side=Math.abs(p.side)>.4143*Math.abs(p.top);
    const cues=[];
    if(top)cues.push('球顶'+(p.top>0?'朝你':'朝对手')+'转');
    if(side)cues.push('近侧球面向'+(p.side<0?'左转（俯视顺时针）':'右转（俯视逆时针）'));
    return '接球视角下，球拍在球的远面'+(dx||dy?'偏'+dx+dy:'中部')+'向'+brush+'擦动。'+
      (p.spin==='螺旋为主'?'转轴主要沿出球方向，超出九类判断题范围。':cues.join('，')+'。');
  }
  function updateStudy() {
    const show=mode==='lab'?lab.guides:mode==='challenge'&&round().done&&!round().summary;
    $('#study').hidden=!show;
    if(!show)return;
    const hit=clip.shot.hit,p=hit.parts;
    setText('#studyTitle',hit.spin+'　'+format(p.rps)+' 转/秒');
    setText('#studyText',explain(hit));
    const component=(v,a,b)=>(Math.abs(v)<.05?'—':(v>0?a:b)+' '+format(Math.abs(v)));
    const second=clip.path.bounces?.[1];
    setText('#stats','分量（转/秒）　'+component(p.top,'上','下')+'　'+component(p.side,'右','左')+
      (clip.path.valid&&second?'　·　二跳距网 '+format(second.position.z*100,0)+' cm　·　落台前 '+format(P.len(second.velocity),2)+' m/s':'　·　'+(clip.shot.serveLength?.label||'长球')));
    setText('#diagramView',['正视','侧视','俯视','斜视','正面','正面','侧视','背面'][view]+' · 球面放大');
    SpinView.diagram($('#contactDiagram'),hit,view);
  }
  new ResizeObserver(()=>{ if(clip)updateStudy() }).observe($('#contactDiagram'));
  function selectView(i) {
    scene.reset();view=i;
    all('[data-view]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.view===i));
    setText('#viewLabel',i===0&&clip.kind==='receive'?'接球侧特写':captions[i]);
    draw();updateStudy();
  }
  field.addEventListener('orbit',()=>{
    setText('#viewLabel','自由视角');
    all('[data-view]').forEach(b=>b.setAttribute('aria-pressed','false'));
  });
  function cue(time){
    if(clip.prepare)return '调整拍面和挥拍';
    if(Math.abs(time)<.008)return '触球瞬间';
    if(time<0)return '引拍';
    if(time<.07)return '随挥';
    if(clip.kind==='receive')return time>=clip.path.duration-1e-6?'回球结束':'回球飞行';
    if(time<clip.path.legs[0].duration)return '出球';
    if(time>=clip.path.duration-1e-6)return clip.path.valid?'到达接球侧':'轨迹结束';
    return '弹跳与过网';
  }
  // Slow down the contact window equally for bat and ball. Timeline units are playback seconds.
  let HIT=.72;
  let debug=false,compare=false;
  $('#compare').onclick=()=>{
    compare=!compare;
    $('#compare').setAttribute('aria-pressed',String(compare));
    if(compare&&view<5)selectView(5);
    $('#contactBtn').onclick();
  };
  for(const id of ['normal','friction','axis'])$('#'+id).onchange=draw;
  $('#jointDebug').onclick=()=>{
    debug=!debug;
    $('#jointDebug').setAttribute('aria-pressed',String(debug));
    draw();
  };
  function draw(){
    const clock=progress*clip.duration;
    const pre=clip.shot.toss?.duration||.15;
    const t=clock<HIT?(clock-HIT)*pre/HIT:Math.min(clip.path.duration,(clock-HIT)*.48);
    const guides=mode==='lab'?lab.guides:mode==='challenge'&&round().done;
    const active=mode==='challenge';
    $('#jointDebug').hidden=$('#frontView').hidden=!active;
    $('#anglesPanel').hidden=!(active&&debug);
    $('#inspect').hidden=!active;
    $('#vectors').hidden=!(active&&guides);
    $('#strip').hidden=!(active&&compare);
    scene.draw({...clip,time:t,view,guides,debug:active&&debug,
      strip:active&&compare?$('#frames'):null,
      vectors:active?['normal','friction','axis'].map(k=>$('#'+k).checked):[true,true,true]});
    $('#progress').style.width=(100*progress)+'%';
    $('#scrubber').value=Math.round(progress*1000);
    $('#contactTick').style.left=(100*HIT/clip.duration)+'%';
    setText('#timecode',format(clock,2)+'s');
    setText('#hudHint',cue(t));
    const label=playing?'暂停':progress>=1?'重播':'播放';
    $('#playBtn').setAttribute('aria-label',label);
    setText('#playBtn',playing?'Ⅱ':progress>=1?'↻':'▶');
    let hint=progress===0?'点击播放，观察球拍相对于下落球的运动':'拖动时间轴回看触球瞬间';
    if(clip.prepare)hint='白色为挥拍方向，紫色为拍面法线';
    else if(guides&&Math.abs(t)<.017)hint='白点为触球点，青色为摩擦方向，金色为转轴';
    else if(mode==='challenge'&&progress===1)hint='请选择对手触球时产生的旋转';
    else if(mode==='lab'&&progress===1)hint=clip.path.valid?'发球越网，落在接球侧':'当前参数未形成有效发球';
    if(mode==='challenge'&&round().done&&progress===1)hint='点击定位触球查看解析';
    setText('#sceneCaption',hint);
  }
  function seek(v) {
    playing=false;cancelAnimationFrame(token);progress=P.clamp(v,0,1);draw();
  }
  function tick(now){
    if(!playing)return;
    progress=Math.min(1,progress+Math.min(.1,(now-last)/1000)*(slow?.5:1)/clip.duration);
    last=now;
    if(progress>=1)playing=false;
    draw();
    if(playing)token=requestAnimationFrame(tick);
    else if(mode==='return'&&clip.kind==='serve')prepareReturn();
  }
  function play(restart=false) {
    cancelAnimationFrame(token);
    if(clip.prepare){observe();return}
    if(restart||progress>=1)progress=0;
    last=performance.now();playing=true;draw();token=requestAnimationFrame(tick);
  }
  function loadClip(source,kind,atContact=false,prepare=false){
    const {shot,path}=source;
    HIT=shot.calibration?shot.toss.duration/.48:.72;
    clip={shot,path,kind,prepare,duration:HIT+path.duration/.48,
      servePath:kind==='receive'?round().question.path:null};
    seek(atContact?HIT/clip.duration:0);
    selectView(view);
  }
  function stat(title,value){return '<div class="statline"><span>'+title+'</span><strong>'+value+'</strong></div>'}
  const titleOf=ref=>ref.english.replaceAll('&','&amp;')+' · '+ref.name;
  function trainingControls(){
    const option=(value,label,selected)=>'<option value="'+value+'" '+(selected?'selected':'')+'>'+label+'</option>';
    if(mode==='challenge')return '<div class="training-controls"><label style="grid-column:1/-1;min-width:0">横板 · 持拍手<select id="spinHand" '+(round().done?'disabled':'')+'>'+option('right','右手',settings.spinHand!=='left')+option('left','左手（镜像）',settings.spinHand==='left')+'</select></label><label style="grid-column:1/-1;min-width:0">发球示范<select id="reference" '+(round().done?'disabled':'')+'>'+
      option('any','随机练习 · 60 组发球',!window.SpinReferences[settings.spinReference])+
      window.SpinReferences.map((ref,i)=>option(i,ref.at+' · '+titleOf(ref),String(i)===settings.spinReference)).join('')+'</select></label></div>';
    return '<div class="training-controls"><label>难度<select id="difficulty">'+
      option('1','1 基础识别',settings.difficulty===1)+option('2','2 复合旋转',settings.difficulty===2)+option('3','3 实战判断',settings.difficulty===3)+option('4','4 发球欺骗',settings.difficulty===4)+option('5','5 比赛模拟',settings.difficulty===5)+
      '</select></label><label style="grid-column:1/-1;min-width:0">右手横板 · 视频示范<select id="reference">'+
      option('any','随机练习 · 全部 60 组',!window.SpinReferences[settings.reference])+
      window.SpinReferences.map((ref,i)=>option(i,ref.at+' · '+titleOf(ref),String(i)===settings.reference)).join('')+'</select></label></div>';
  }
  function bindTrainingControls(){
    ['difficulty','reference','spinHand'].forEach(id=>$('#'+id)?.addEventListener('change',()=>{
      const value=$('#'+id).value;const slot=mode==='challenge'&&id==='reference'?'spinReference':id;settings[slot]=id==='difficulty'?+value:value;
      try{localStorage.setItem('spinlab-settings',JSON.stringify(settings))}catch(_){ }
      if(mode!=='lab'){const r=round();newQuestion(r);r.observed=false;openMode(mode)}
    }));
  }
  function meta(r) {
    const ref=r.question.shot.reference;
    const c=r.question.shot.calibration;
    const stamp=c?((c.n<=49?'上集':'下集')+' '+Math.floor(c.frame/c.fps/60)+':'+(c.frame/c.fps%60).toFixed(2).padStart(5,'0')+' · 估计触球帧 '+(c.frame-1)+'–'+(c.frame+1)):ref.at;
    const note=r.question.shot.handedness==='left'?'上方名称来自原片。左手镜像后，侧旋和线路左右互换，本球判为「'+r.question.shot.hit.spin+'」。原片提示：'+ref.note:ref.note;
    const review=(r.done||r.firstResult)&&ref?'<div class="serve-review"><small>'+stamp+'</small><strong lang="en">'+ref.english.replaceAll('&','&amp;')+'</strong><b>'+ref.name+'</b><p>'+note+'</p></div>':'';
    return review+'<div class="question-meta"><span>第 '+r.number+' / 10 球</span><strong>'+
      (mode==='return'?'上台 ':'得分 ')+r.score+'</strong></div>';
  }
  function summary(r){
    panel.innerHTML='<div class="panel-kicker">SESSION REPORT</div><h3>本轮完成</h3><div class="score"><span>'+
      (mode==='return'?'最终上台':'判断正确')+'</span><strong>'+r.score+' / 10</strong></div>'+
      (mode==='return'?stat('首次上台',r.first+' / 10')+stat('平均质量',format(r.quality/10)):'')+
      '<button class="primary" id="again">再练一轮</button>';
    $('#again').onclick=()=>{rounds[mode]=makeRound();openMode(mode)};
  }
  function challengePanel(){
    const r=round(),hit=r.question.shot.hit;
    // Only the spin label is scored.
    panel.innerHTML=meta(r)+trainingControls()+'<h3 class="panel-title">判断离拍时的旋转</h3><p class="panel-sub">盯住触球前后几帧，区分摩擦方向与触球后的假动作。</p>'+
      '<div class="answer-grid">'+order.map(x=>'<button class="answer '+
        (r.done?(x===hit.spin?'correct':r.selected===x?'wrong':''):r.selected===x?'selected':'')+
        '" data-answer="'+x+'" aria-pressed="'+(r.selected===x)+'" '+(r.done?'disabled':'')+'>'+x+'</button>').join('')+'</div>'+
      (r.done?'<div class="feedback"><strong id="verdict">'+(r.selected===hit.spin?'旋转正确 · ':'正确答案 · ')+hit.spin+
        '</strong><p>'+explain(hit)+'</p></div><div class="actions"><button class="secondary" id="review">慢放回看</button><button class="primary" id="nextQ">'+
        (r.number===10?'本轮成绩':'下一球')+' →</button></div>':
        '<button class="primary" id="submitAnswer">确认判断　→</button>'+
        '<p class="note">看靠近你的球面。向右转叫右侧旋，向左转叫左侧旋。触球位置本身不能决定旋向。</p>');
    all('[data-answer]').forEach(b=>b.onclick=()=>{
      if(r.done)return;
      r.selected=b.dataset.answer;
      all('[data-answer]').forEach(a=>{
        a.classList.toggle('selected',a===b);a.setAttribute('aria-pressed',a===b);
      });
    });
    if(r.done){
      $('#nextQ').onclick=next;
      $('#review').onclick=()=>{speed(true);play(true)};
    } else {
      bindTrainingControls();
      $('#submitAnswer').onclick=()=>{
      if(!r.selected)return toast('请先选择一种旋转');
      if(r.done)return;
      r.done=true;
      const correctSpin=r.selected===hit.spin;
      if(correctSpin)r.score++;
      SpinTraining.record({mode:'challenge',correct:correctSpin,spin:hit.spin,length:r.question.shot.serveLength?.label,family:r.question.shot.serveFamily?.id,grip:r.question.shot.grip,handedness:r.question.shot.handedness,error:correctSpin?'':'旋转判断'});
      seek(HIT/clip.duration);
      if(view===3)selectView(0);
      challengePanel();updateStudy();
      if(innerWidth<701)$('#viewport').scrollIntoView({block:'start'});
      };
    }
  }
  function slider(key,name,min,max,step,unit){
    const v=current().params[key],d=step<1?2:0;
    return '<label for="param-'+key+'">'+name+'<output id="out-'+key+'">'+format(v,d)+unit+'</output></label>'+
      '<input id="param-'+key+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'" data-control="'+key+'" data-unit="'+unit+'">';
  }
  function connectControls(refresh){
    all('[data-control]').forEach(b=>b.oninput=()=>{
      current().params[b.dataset.control]=+b.value;
      setText('#out-'+b.dataset.control,format(+b.value,+b.step<1?2:0)+b.dataset.unit);
      current().active=null;current().tech=null;
      all('.preset').forEach(a=>a.classList.remove('active'));refresh();
    });
  }
  const angles=()=>slider('pitch','拍面前倾 / 后仰',-40,40,1,'°')+slider('yaw','拍面左偏 / 右偏',-35,35,1,'°');
  function refreshLab(){
    const shot=P.serve(lab.params);
    loadClip({shot,path:P.trajectory(shot)},'serve',true);
    const {hit}=shot;
    setText('#labSpin',hit.spin+' · '+format(hit.parts.rps)+' 转/秒');
    setText('#labExplain','相对切速 '+format(P.len(hit.tangent),2)+' m/s　法向速度 '+format(hit.approach,2)+' m/s');
  }
  function labPanel(){
    panel.innerHTML='<h3 class="panel-title">击球参数</h3><p class="panel-sub">选预设后可单独改变拍面、摩擦和抛球。红胶皮朝向来球，抛球参数会进入同一条物理轨迹。</p>'+ 
      '<div class="preset-row grid">'+order.map(x=>'<button class="preset '+(x===lab.active?'active':'')+'" data-preset="'+x+'">'+x+'</button>').join('')+'</div>'+
      '<div class="feedback"><strong id="labSpin"></strong><p id="labExplain"></p></div>'+
      '<div class="controls">'+angles()+slider('up','沿拍面下刷 / 上刷',-6,6,.05,' m/s')+
      slider('side','沿拍面左刷 / 右刷',-6,6,.05,' m/s')+slider('drive','法向撞击速度',.3,4,.05,' m/s')+
      slider('tossHeight','抛球高度',.16,.60,.01,' m')+slider('tossSide','抛球横向偏移',-.30,.30,.01,' m')+
      slider('tossForward','抛球前后偏移',-.30,.30,.01,' m')+'</div>'+ 
      '<div class="actions"><button class="secondary" id="toggleOverlay">'+(lab.guides?'隐藏':'显示')+'图解</button><button class="primary" id="labPlay">播放击球</button></div>';
    all('[data-preset]').forEach(b=>b.onclick=()=>{
      lab.active=b.dataset.preset;lab.params=P.design(lab.active);labPanel();
    });
    connectControls(refreshLab);
    $('#labPlay').onclick=()=>play(true);
    $('#toggleOverlay').onclick=()=>{lab.guides=!lab.guides;labPanel()};
    refreshLab();
  }
  function coaching(result,incoming) {
    const change=result.effect;
    const describe=(axis,positive,negative)=>Math.abs(axis)<.02?'':(axis>0?positive:negative)+format(Math.abs(axis),2)+' m/s';
    const effects=[describe(change.y,'向上','向下'),describe(change.x,'向右','向左')].filter(Boolean);
    const effect=effects.length?'与相同速度的不转来球相比，旋转让回球速度增加了'+effects.join('、')+' 的分量。':'这次旋转对回球方向影响很小。';
    const tip=result.success ? (result.clearance>.23?'过网偏高，可以略压拍。':'回球已越网并落在对方台内。') :
      result.outcome==='偏左出界'?'拍面稍向右偏，或减少向左挥拍。':
      result.outcome==='偏右出界'?'拍面稍向左偏，或减少向右挥拍。':
      result.outcome==='出界'?'试着压低拍面或降低向前速度。':'试着打开拍面或增加向上挥拍。';
    const tooLow=result.outcome==='下网'||result.outcome==='未过网';
    if(tooLow && incoming.parts.spin==='下旋'){
      const p=presets['搓球'];
      return effect+'试试搓球，拍面后仰 '+p.pitch+'°，向前 '+p.force+' m/s、向下 '+(-p.up)+' m/s。';
    }
    return effect+tip;
  }
  function returnPanel(){
    const r=round(),incoming=r.question.path.incoming;
    const info=meta(r);
    if(!r.observed){
      panel.innerHTML=info+trainingControls()+'<h3 class="panel-title">先观察对手发球</h3><p class="panel-sub">看清触球时的摩擦方向。球在两侧各弹一次后，你可以调整接球动作。</p>'+ 
        '<label class="note"><input type="checkbox" id="revealSpin" '+(r.blind?'':'checked')+'> 显示来球旋转提示</label>'+
        '<button class="primary" id="observe">播放对手击球　→</button>';
      bindTrainingControls();
      $('#revealSpin').onchange=e=>{r.blind=!e.target.checked};
      $('#observe').onclick=()=>play(true);return;
    }
    const result=r.result;
    const spinInfo=!r.blind||r.firstResult?stat('对手离拍',r.question.shot.hit.spin)+
      stat('弹台后到拍',incoming.parts.spin+' · '+format(incoming.parts.rps)+' 转/秒'):'<p class="note">击球后揭晓实际旋转</p>';
    if(result){
      panel.innerHTML=info+'<h3 class="panel-title">接球解析</h3>'+spinInfo+
        '<div class="feedback"><strong>'+result.outcome+'　'+result.quality+' 分</strong><p>'+coaching(result,incoming)+'</p></div>'+
        stat('首次尝试',r.firstResult.outcome)+stat('拍面仰角 / 右偏',r.params.pitch+'° / '+r.params.yaw+'°')+
        stat('上挥 / 右挥',r.params.up+' / '+r.params.side+' m/s')+stat('向前速度',r.params.force+' m/s')+stat('击球时机',r.params.timing==='rising'?'上升期':r.params.timing==='peak'?'高点附近':'下降期')+
        stat('过网净空',result.clearance===null?'未到网':format(result.clearance*100)+' cm')+
        stat('纵向落点距网',result.landing?format(Math.abs(result.landing.z)*100)+' cm':'触网')+
        '<div class="actions"><button id="retry" class="secondary">同球再试</button><button id="nextReturn" class="primary">'+
        (r.number===10?'本轮成绩':'下一球')+' →</button></div>';
      $('#retry').onclick=()=>{r.result=null;prepareReturn()};
      $('#nextReturn').onclick=next;return;
    }
    panel.innerHTML=info+'<h3 class="panel-title">调整你的接球</h3>'+spinInfo+
      '<div class="preset-row">'+Object.keys(presets).map(x=>'<button class="preset '+(x===r.tech?'active':'')+'" data-tech="'+x+'">'+x+'</button>').join('')+'</div>'+
      '<label class="timing-select">击球时机<select id="contactTiming"><option value="rising">上升期</option><option value="peak">高点附近</option><option value="falling" selected>下降期</option></select></label>'+ 
      '<div class="controls">'+angles()+slider('up','向下 / 向上挥拍',-4,4,.05,' m/s')+
      slider('side','向左 / 向右挥拍',-4,4,.05,' m/s')+slider('force','向前速度',0,4,.05,' m/s')+'</div>'+
      '<div class="actions"><button class="secondary" id="resetReturn">重置</button><button class="primary" id="execute">确认击球　→</button></div>'+
      '<button class="secondary" id="watchAgain">再看对手动作</button>';
    function apply(tech){r.tech=tech;r.params={...presets[tech],timing:r.params?.timing||'falling'};prepareReturn()}
    all('[data-tech]').forEach(b=>b.onclick=()=>apply(b.dataset.tech));
    connectControls(refreshReturn);
    $('#contactTiming').onchange=e=>{r.params.timing=e.target.value;refreshReturn()};
    $('#resetReturn').onclick=()=>apply('挡球');
    $('#watchAgain').onclick=observe;
    $('#execute').onclick=()=>{
      r.result=P.receiveBall(incoming,r.params);
      r.firstResult??=r.result;
      SpinTraining.record({mode:'return',correct:r.result.success,spin:r.question.shot.hit.spin,length:r.question.shot.serveLength?.label,family:r.question.shot.serveFamily?.id,grip:r.question.shot.grip,handedness:r.question.shot.handedness,error:r.result.success?'':r.result.outcome});
      loadClip(r.result,'receive');returnPanel();play(true);
    };
  }
  function refreshReturn(){
    const r=round();
    loadClip(P.receiveBall(r.question.path.incoming,r.params),'receive',true,true);
  }
  function observe(){
    round().observed=false;loadClip(round().question,'serve');
    setText('#sceneTitle','观察对手发球');returnPanel();play(true);
  }
  function prepareReturn(){
    round().observed=true;setText('#sceneTitle','调整你的接球');
    returnPanel();refreshReturn();
  }
  function next(){
    const r=round();
    if(mode==='return'){
      r.first+=Number(r.firstResult.success);r.score+=Number(r.result.success);r.quality+=r.result.quality;
    }
    if(r.number===10){seek(progress);r.summary=true;summary(r);updateStudy();return}
    r.number++;newQuestion(r);r.observed=false;
    openMode(mode);if(mode==='challenge')play(true);
  }
  function openMode(nextMode){
    compare=false;$('#compare').setAttribute('aria-pressed','false');mode=nextMode;view=0;playing=false;cancelAnimationFrame(token);
    all('.mode-tab').forEach(b=>{
      b.classList.toggle('active',b.dataset.mode===mode);
      b.setAttribute('aria-pressed',b.dataset.mode===mode);
    });
    setText('#sceneMode',titles[mode][0]);setText('#sceneTitle',titles[mode][1]);
    if(mode==='lab'){labPanel();return}
    const r=round();
    if(!r.question)newQuestion(r);
    if(mode==='return'&&r.observed){
      if(r.result){loadClip(r.result,'receive',true);returnPanel()}else prepareReturn();
    } else {
      if(mode==='return')setText('#sceneTitle','观察对手发球');
      loadClip(r.question,'serve',r.done);
      if(mode==='challenge')challengePanel();else returnPanel();
    }
    if(r.summary)summary(r);
  }
  function speed(value){slow=value;$('#slowBtn').setAttribute('aria-pressed',slow)}
  all('.mode-tab').forEach(b=>b.onclick=()=>openMode(b.dataset.mode));
  all('[data-view]').forEach(b=>b.onclick=()=>{selectView(+b.dataset.view);if(view>=5)$("#contactBtn").onclick()});
  $('#playBtn').onclick=()=>playing?seek(progress):play();
  $('#slowBtn').onclick=()=>speed(!slow);
  $('#resetAnim').onclick=()=>play(true);
  $('#scrubber').oninput=e=>seek(+e.target.value/1000);
  $('#prevFrame').onclick=()=>seek(progress-(clip.shot.calibration?1/(.48*clip.shot.calibration.fps):1/60)/clip.duration);
  $('#nextFrame').onclick=()=>seek(progress+(clip.shot.calibration?1/(.48*clip.shot.calibration.fps):1/60)/clip.duration);
  $('#contactBtn').onclick=()=>seek(HIT/clip.duration);
  $('#helpBtn').onclick=()=>$('#help').showModal();
  const start=Date.now();
  setInterval(()=>{
    const s=Math.floor((Date.now()-start)/1000);
    setText('#sessionTime',String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0'));
  },1000);
  openMode('challenge');
})();

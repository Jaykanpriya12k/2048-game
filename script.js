(function(){
  var tilesEl=document.getElementById('tiles');
  var els=new Map(), tiles=[], nextId=1, score=0, best=0, won=false, busy=false, prev=null;
  var $score=document.getElementById('score'), $best=document.getElementById('best'), scoreBox=document.getElementById('scoreBox');
  var overlay=document.getElementById('overlay'), keepBtn=document.getElementById('keep'), undoBtn=document.getElementById('undo');
  try{ best=parseInt(localStorage.getItem('best2048'),10)||0; }catch(e){}

  function spawn(){
    var free=[];
    for(var r=0;r<4;r++)for(var c=0;c<4;c++)if(!tiles.some(function(t){return t.r===r&&t.c===c;}))free.push([r,c]);
    if(!free.length)return;
    var p=free[Math.floor(Math.random()*free.length)];
    tiles.push({id:nextId++,v:Math.random()<.9?2:4,r:p[0],c:p[1],fresh:true});
  }
  function render(){
    var live=new Set();
    tiles.forEach(function(t){
      live.add(t.id);
      var el=els.get(t.id);
      if(!el){el=document.createElement('div');els.set(t.id,el);tilesEl.appendChild(el);}
      el.style.setProperty('--r',t.r);el.style.setProperty('--c',t.c);
      var cls='tile '+(t.v>2048?'tbig':'t'+t.v);
      if(t.v>=1024)cls+=t.v>=16384?' huge':' big';
      if(t.fresh)cls+=' new'; else if(t.pop)cls+=' pop';
      el.className=cls; el.textContent=t.v; t.fresh=false; t.pop=false;
    });
    els.forEach(function(el,id){if(!live.has(id)){el.remove();els.delete(id);}});
    $score.textContent=score; $best.textContent=best; undoBtn.disabled=!prev||busy;
  }
  function gain(n){
    var g=document.createElement('span'); g.className='gain'; g.textContent='+'+n;
    scoreBox.appendChild(g); setTimeout(function(){g.remove();},700);
  }
  function canMove(){
    if(tiles.length<16)return true;
    return tiles.some(function(t){return tiles.some(function(o){return o.v===t.v&&Math.abs(o.r-t.r)+Math.abs(o.c-t.c)===1;});});
  }
  function showOverlay(title,text,canKeep){
    document.getElementById('ovTitle').textContent=title;
    document.getElementById('ovText').textContent=text;
    keepBtn.style.display=canKeep?'':'none'; overlay.classList.add('show');
  }
  function move(dir){ // 0 left, 1 up, 2 right, 3 down
    if(busy||overlay.classList.contains('show'))return;
    var snap={tiles:tiles.map(function(t){return{id:t.id,v:t.v,r:t.r,c:t.c};}),score:score};
    var moved=false, merges=[];
    for(var i=0;i<4;i++){
      var coords=[0,1,2,3].map(function(j){return dir===0?[i,j]:dir===2?[i,3-j]:dir===1?[j,i]:[3-j,i];});
      var items=coords.map(function(p){return tiles.find(function(t){return t.r===p[0]&&t.c===p[1];});}).filter(Boolean);
      var k=0,last=null;
      items.forEach(function(t){
        if(last&&!last.m&&last.v===t.v){var p=coords[k-1];t.r=p[0];t.c=p[1];last.m=true;merges.push([last,t]);moved=true;}
        else{var q=coords[k++];if(t.r!==q[0]||t.c!==q[1])moved=true;t.r=q[0];t.c=q[1];last=t;}
      });
    }
    if(!moved)return;
    prev=snap; busy=true; render();
    setTimeout(function(){
      var hit=false, total=0;
      merges.forEach(function(m){
        tiles=tiles.filter(function(t){return t!==m[0]&&t!==m[1];});
        var v=m[0].v*2; total+=v; if(v===2048)hit=true;
        tiles.push({id:nextId++,v:v,r:m[0].r,c:m[0].c,pop:true});
      });
      tiles.forEach(function(t){delete t.m;});
      if(total){score+=total;gain(total);try{navigator.vibrate&&navigator.vibrate(12);}catch(e){}}
      spawn();
      if(score>best){best=score;try{localStorage.setItem('best2048',String(best));}catch(e){}}
      busy=false; render();
      if(hit&&!won){won=true;showOverlay('You made 2048!','Keep going for a higher score, or start over.',true);}
      else if(!canMove()){showOverlay('Game over','Final score: '+score,false);}
    },140);
  }
  function start(){tiles=[];score=0;won=false;prev=null;busy=false;overlay.classList.remove('show');spawn();spawn();render();}
  function undo(){
    if(!prev||busy)return;
    tiles=prev.tiles.map(function(t){return{id:t.id,v:t.v,r:t.r,c:t.c};});
    score=prev.score;prev=null;overlay.classList.remove('show');render();
  }
  window.addEventListener('keydown',function(e){
    var map={ArrowLeft:0,ArrowUp:1,ArrowRight:2,ArrowDown:3,a:0,w:1,d:2,s:3,A:0,W:1,D:2,S:3};
    if(e.key in map&&!e.metaKey&&!e.ctrlKey){e.preventDefault();move(map[e.key]);}
  });
  // swipe anywhere on the page
  var sx=null,sy=null;
  window.addEventListener('pointerdown',function(e){
    if(e.target.closest('button')){sx=null;return;}
    sx=e.clientX;sy=e.clientY;
  });
  window.addEventListener('pointerup',function(e){
    if(sx===null)return;
    var dx=e.clientX-sx, dy=e.clientY-sy; sx=null;
    if(Math.max(Math.abs(dx),Math.abs(dy))<18)return;
    move(Math.abs(dx)>Math.abs(dy)?(dx<0?0:2):(dy<0?1:3));
  });
  window.addEventListener('pointercancel',function(){sx=null;});
  document.querySelectorAll('.dpad button').forEach(function(b){
    b.addEventListener('click',function(){move(parseInt(b.getAttribute('data-d'),10));});
  });
  document.getElementById('new').onclick=start;
  document.getElementById('again').onclick=start;
  keepBtn.onclick=function(){overlay.classList.remove('show');};
  undoBtn.onclick=undo;
  var arena=document.querySelector('.arena');
  try{ if(localStorage.getItem('side2048')==='left')arena.classList.add('left'); }catch(e){}
  document.getElementById('side').onclick=function(){
    var l=arena.classList.toggle('left');
    try{localStorage.setItem('side2048',l?'left':'right');}catch(e){}
  };
  start();
})();

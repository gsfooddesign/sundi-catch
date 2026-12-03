(function(root){
  const GOAL=2006, POINTS=50, MAX_HP=3, WIDTH=400, HEIGHT=500, PLAYER_HEIGHT=140;
  // Share dimensions with the renderer so the visible rim matches the catch area.
  const BOWL={offsetX:-53,y:408,halfWidth:50};
  // Allow Sundi's body off-screen; stop when the bowl's right edge reaches the arena edge.
  const LIMITS={left:106,right:WIDTH-BOWL.offsetX-BOWL.halfWidth};
  const STAGES=[
    {score:0,level:1,speed:127.05,interval:.90,count:1,candy:.10},
    {score:400,level:2,speed:167.475,interval:.75,count:1,candy:.10},
    {score:900,level:3,speed:213.675,interval:.63,count:2,candy:.10},
    {score:1400,level:4,speed:259.875,interval:.52,count:2,candy:.10},
    {score:1800,level:5,speed:311.85,interval:.43,count:3,candy:.10}
  ];
  function difficulty(score){return STAGES.reduce((current,next)=>score>=next.score?next:current,STAGES[0]);}
  function createGame(random=Math.random){return {random,height:HEIGHT,status:'ready',score:0,hp:MAX_HP,x:200,items:[],elapsed:0,spawnIn:.5,caught:0,serial:0};}
  function catchY(g){return g.height-HEIGHT+BOWL.y;}
  function start(g){Object.assign(g,{status:'playing',score:0,hp:MAX_HP,x:200,items:[],elapsed:0,spawnIn:.5,caught:0,serial:0});}
  function catchItem(g,kind){
    if(g.status!=='playing')return null;
    if(kind==='candy'){g.hp=Math.max(0,g.hp-1);if(!g.hp)g.status='lost';return {kind,points:0};}
    const points=Math.min(POINTS,GOAL-g.score);g.score+=points;g.caught++;
    if(g.score===GOAL)g.status='won';return {kind:'sundae',points};
  }
  function spawnWave(g,stage){
    const lanes=[30,102,174,246,318],batch=[];
    for(let i=0;i<stage.count;i++){
      const lane=lanes.splice(Math.min(lanes.length-1,Math.floor(g.random()*lanes.length)),1)[0];
      batch.push({id:g.serial++,kind:g.random()<stage.candy?'candy':'sundae',x:lane+(g.random()-.5)*10,y:-30,speed:stage.speed+g.random()*20.79,rotation:g.random()*6.28});
    }
    g.items.push(...batch);
  }
  function update(g,dt,direction){
    if(g.status!=='playing')return [];
    dt=Math.max(0,Math.min(dt,.05));const events=[];g.elapsed+=dt;
    g.x=Math.max(LIMITS.left,Math.min(LIMITS.right,g.x+direction*300*dt));
    g.spawnIn-=dt;const stage=difficulty(g.score);
    if(g.spawnIn<=0){spawnWave(g,stage);g.spawnIn=stage.interval;}
    const bowlX=g.x+BOWL.offsetX,bowlY=catchY(g);
    for(const item of g.items){
      const previous=item.y;item.y+=item.speed*dt;
      if(previous<=bowlY&&item.y>=bowlY&&Math.abs(item.x-bowlX)<=BOWL.halfWidth){
        item.remove=true;const event=catchItem(g,item.kind);
        if(event)events.push({...event,x:item.x,y:bowlY});
        if(g.status!=='playing')break;
      }
      if(item.y>g.height+25)item.remove=true;
    }
    g.items=g.items.filter(item=>!item.remove);return events;
  }
  const api={GOAL,POINTS,MAX_HP,WIDTH,HEIGHT,PLAYER_HEIGHT,BOWL,LIMITS,STAGES,difficulty,createGame,start,catchY,catchItem,update};
  if(typeof module!=='undefined')module.exports=api;else root.SundiEngine=api;
})(typeof window!=='undefined'?window:globalThis);

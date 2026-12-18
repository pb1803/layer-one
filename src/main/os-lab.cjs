'use strict';

/** All scheduling and page-replacement logic is authored here (not library algorithms). */
function normalizeJobs(input){
  if(!Array.isArray(input)||input.length<1||input.length>16)throw Error('Provide 1 to 16 processes');
  return input.map((job,i)=>{
    const arrival=Number(job.arrival),burst=Number(job.burst),priority=Number(job.priority??0);
    if(!Number.isInteger(arrival)||arrival<0||arrival>500||
       !Number.isInteger(burst)||burst<1||burst>100||
       !Number.isInteger(priority)||priority<0||priority>99)throw Error('Invalid arrival, burst or priority');
    return {id:'P'+(i+1),index:i,arrival,burst,priority,remaining:burst,completion:null};
  });
}
function schedule(input,algorithm='fcfs',quantum=2){
  if(!['fcfs','sjf','srtf','rr','priority'].includes(algorithm))throw Error('Invalid scheduling algorithm');
  if(!Number.isInteger(quantum)||quantum<1||quantum>30)throw Error('Quantum must be 1–30');
  const jobs=normalizeJobs(input);
  const timeline=[];
  function segment(id,start,end){
    if(end<=start)return;
    const prev=timeline[timeline.length-1];
    if(prev && prev.id===id && prev.end===start){prev.end=end;return;}
    timeline.push({id,start,end});
  }
  let time=0,finished=0;
  const total=jobs.reduce((s,j)=>s+j.burst,0);
  if(total>1600)throw Error('Total burst exceeds safe limit');
  const rrQueue=[],enqueued=new Set();
  const enqueueReady=(excludeId=null)=>{
    for(const j of jobs){
      if(j.remaining>0 && j.arrival<=time && j.id!==excludeId && !enqueued.has(j.id)){
        rrQueue.push(j);enqueued.add(j.id);
      }
    }
  };
  while(finished<jobs.length){
    const available=jobs.filter(j=>j.remaining>0 && j.arrival<=time);
    if(available.length===0){
      const next=Math.min(...jobs.filter(j=>j.remaining>0).map(j=>j.arrival));
      segment('idle',time,next);time=next;
      continue;
    }
    let chosen;
    if(algorithm==='rr'){
      enqueueReady();
      chosen=rrQueue.shift();
      enqueued.delete(chosen.id);
    }else if(algorithm==='fcfs'){
      chosen=available.sort((a,b)=>(a.arrival-b.arrival)||(a.index-b.index))[0];
    }else if(algorithm==='sjf'){
      chosen=available.sort((a,b)=>(a.burst-b.burst)||(a.arrival-b.arrival)||(a.index-b.index))[0];
    }else if(algorithm==='priority'){
      chosen=available.sort((a,b)=>(a.priority-b.priority)||(a.arrival-b.arrival)||(a.index-b.index))[0];
    }else{
      chosen=available.sort((a,b)=>(a.remaining-b.remaining)||(a.arrival-b.arrival)||(a.index-b.index))[0];
    }
    let duration;
    if(algorithm==='srtf')duration=1;
    else if(algorithm==='rr')duration=Math.min(quantum,chosen.remaining);
    else duration=chosen.remaining;
    segment(chosen.id,time,time+duration);
    chosen.remaining-=duration;time+=duration;
    if(chosen.remaining===0){chosen.completion=time;finished++;}
    if(algorithm==='rr'){
      // New arrivals are inserted ahead of a requeued quantum-expired process.
      enqueueReady(chosen.id);
      if(chosen.remaining>0){rrQueue.push(chosen);enqueued.add(chosen.id);}
    }
  }
  const results=jobs.map(j=>({
    id:j.id,arrival:j.arrival,burst:j.burst,priority:j.priority,
    completion:j.completion,turnaround:j.completion-j.arrival,
    waiting:j.completion-j.arrival-j.burst
  }));
  return {
    algorithm,quantum,timeline,results,
    averageWaiting:Number((results.reduce((s,j)=>s+j.waiting,0)/jobs.length).toFixed(2)),
    averageTurnaround:Number((results.reduce((s,j)=>s+j.turnaround,0)/jobs.length).toFixed(2)),
    makespan:time,utilizationPercent:Number((100*total/time).toFixed(2))
  };
}
function replacePages(input,frames=3,algorithm='lru'){
  if(!['fifo','lru','optimal'].includes(algorithm))throw Error('Invalid replacement algorithm');
  if(!Number.isInteger(frames)||frames<1||frames>10)throw Error('Frames must be 1–10');
  if(!Array.isArray(input)||input.length<1||input.length>80)throw Error('Provide 1–80 page references');
  if(input.some(x=>!Number.isInteger(x)||x<0||x>999))throw Error('Page numbers must be integers between 0 and 999');
  const memory=[],loadedAt=new Map(),usedAt=new Map(),steps=[];
  let hits=0,faults=0;
  input.forEach((page,i)=>{
    const hit=memory.includes(page);
    let evicted=null;
    if(hit)hits++;
    else{
      faults++;
      if(memory.length>=frames){
        let victim;
        if(algorithm==='fifo')victim=memory.reduce((a,b)=>loadedAt.get(a)<loadedAt.get(b)?a:b);
        else if(algorithm==='lru')victim=memory.reduce((a,b)=>usedAt.get(a)<usedAt.get(b)?a:b);
        else{
          const nextUse=p=>{const idx=input.indexOf(p,i+1);return idx===-1?Infinity:idx;};
          victim=memory.reduce((a,b)=>nextUse(a)>nextUse(b)?a:b);
        }
        evicted=victim;
        memory.splice(memory.indexOf(victim),1);
        loadedAt.delete(victim);usedAt.delete(victim);
      }
      memory.push(page);loadedAt.set(page,i);
    }
    usedAt.set(page,i);
    steps.push({index:i,page,hit,evicted,frames:[...memory]});
  });
  return {algorithm,capacity:frames,references:input,steps,hits,faults,hitRatio:Number((hits/input.length*100).toFixed(2))};
}
module.exports={schedule,replacePages};

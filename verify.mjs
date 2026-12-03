import fs from 'node:fs';
const data=JSON.parse(fs.readFileSync('src/experiments.json','utf8'));
import {sample,g} from './src/physics.js';
import {createExperimentModel} from './src/engine.js';
function assert(x,message){if(!x)throw Error(message)}
function near(a,b,tol=1e-8){assert(Math.abs(a-b)<tol,'Expected '+a+' ≈ '+b)}
function finite(value,path='sample'){if(typeof value==='number')assert(Number.isFinite(value),'Nonfinite '+path);else if(Array.isArray(value))value.forEach((v,i)=>finite(v,path+i));else if(value&&typeof value==='object')Object.entries(value).forEach(([k,v])=>finite(v,path+'.'+k))}
assert(data.length===39,'39 experiments expected');assert(new Set(data.map(d=>d.id)).size===data.length,'Unique IDs');assert(data.every(d=>d.lawGroup&&d.lawGroupName),'Every experiment classified by law');
let scenarios=0,updates=0;
for(const d of data){for(const v of [d.min,d.value,d.max]){const first=sample(d.id,v,0);assert(first.duration>0,'Positive duration');assert(first.metric&&first.formula&&first.status,'All readouts supplied');const model=createExperimentModel(d.id,v);assert(model.root.children.length,'3D objects required');for(const ratio of [0,.15,.4,.7,1]){const f=sample(d.id,v,first.duration*ratio);finite(f);model.update(f);model.root.updateMatrixWorld(true);model.root.traverse(o=>{finite(o.matrix.elements,'matrix '+d.id);if(o.geometry){const pos=o.geometry.attributes.position;if(pos)for(const number of pos.array)assert(Number.isFinite(number),'Invalid vertices: '+d.id)}});updates++}assert(sample(d.id,v,first.duration).finished,'Each run completes');const reset=sample(d.id,v,0);assert(!reset.finished,'Reset returns to start');near(reset.t,0);model.update(reset);model.dispose();scenarios++}console.log(d.id+': actual Three.js geometry and motion checked')}
near(Number(sample('pendulum',100).metric.split(' ')[0])/Number(sample('pendulum',25).metric.split(' ')[0]),2,.03);
assert(sample('friction',10).duration>sample('friction',80).duration,'Friction stops faster with mu');
near(sample('vessels',16,6).p.left,sample('vessels',16,6).p.right);
for(const v of [10,40,75]){const r=sample('reflection',v,2);near(r.p.alpha,r.p.beta);const q=sample('refraction',v,2);near(Math.sin(q.p.alpha),1.333*Math.sin(q.p.beta))}
for(const v of [50,100,300]){const f=sample('collision',v,3),m1=.1,m2=v/1000;near(m1*.8,m1*f.p.v1+m2*f.p.v2);near(.5*m1*.8**2,.5*m1*f.p.v1**2+.5*m2*f.p.v2**2)}
near(Number(sample('projectile',30).metric.split(' ')[0]),Number(sample('projectile',60).metric.split(' ')[0]));
assert(sample('ramp',5).p.a===0,'Static friction threshold');assert(sample('ramp',40,9).p.distance===1,'Ramp stop');
assert(sample('cooling',40,3).p.temperature>sample('cooling',40,6).p.temperature,'Monotonic cooling');
near(sample('circuit',60,1).p.current,2*sample('circuit',30,1).p.current);
assert(sample('domino',40,3).p.angles.slice(1).every(a=>a===0),'Disconnected domino chain');
console.log(scenarios+' parameter scenarios; '+updates+' Three.js geometry updates; physics invariants OK.');

for(const v of [10,50,90]){const e=v/100;const f=sample('bounce',v,0);assert(f.p.y===1.2,'Bounce starts at height');assert(Number.isFinite(sample('bounce',v,4).p.y),'Bounce remains finite')}
near(sample('hydraulic',8,3).p.stroke2*8,sample('hydraulic',8,3).p.stroke1);
near(sample('gas',50,4).p.pressure*sample('gas',50,4).p.volume,10100);
for(const v of [40,60,120]){const p=sample('lens',v).p;near(1/.3,1/p.object+1/p.image)}
for(const v of [20,50,100]){const f=sample('energy',v,0),end=sample('energy',v,f.duration);near(end.p.potential+end.p.kinetic,.2*9.81*v/100)}
near(sample('cart',5).p.force,.5*Number(sample('cart',5).metric.split(' ')[0]));
for(const speed of [.2,1.5,2]){const f=sample('friction',10,0,{speed,mass:2});near(sample('friction',10,f.duration,{speed,mass:2}).p.x,speed**2/(2*.1*9.81))}
console.log('Additional gas, energy, lens, hydraulic and custom-setup invariants OK');

assert(sample('bookbalance',49,2).p.stable && !sample('bookbalance',51,2).p.stable,'Book balance threshold');
assert(!sample('foilboat',279,2).p.sinks && sample('foilboat',281,2).p.sinks,'Boat capacity');
for(const v of [100,200,500]){const p=sample('springcarts',v,2).p;near(.2*p.v1+(v/1000)*p.v2,0)}
console.log('New experiments: balance, flotation and momentum invariants OK');

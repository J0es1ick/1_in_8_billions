import test from 'node:test';
import assert from 'node:assert/strict';
import {startLife,takeAction,nextYear,automaticChoice,answer,prepareLife} from '../game/lifeline.js';
import {age,annualBudget,baseIncome,worth,actions} from '../game/simulation.js';
import {setDirection,trainYear,DIRECTIONS} from '../game/directions.js';
import {previewChoice} from '../game/preview.js';
import {setCurrency,money,moneyText} from '../ui/money.js';
import {CURRENCIES} from '../data/currencies.js';
const game=()=>startLife({country:'IND',seed:123456,stamp:1_700_000_000});
function reach(s,goal){while(age(s)<goal){if(s.gate)automaticChoice(s);assert.ok(nextYear(s));}}
test('children see parental household income, get no salary and retain only the yearly surplus',()=>{
 const s=game();reach(s,4);
 const b=annualBudget(s);assert.equal(b.pay,0);assert.equal(b.adults.length,2);assert.ok(b.familyPay>0);
 assert.equal(b.income,b.adults.reduce((sum,p)=>sum+p.income,0));assert.equal(b.net,b.income-b.expenses);
 if(s.gate)automaticChoice(s);const before=s.cash;nextYear(s);
 assert.equal(s.cash-before,s.lastBudget.net);
 reach(s,18);if(s.gate)automaticChoice(s);
 assert.ok(annualBudget(s).adults.every(p=>!s.people[s.active].parents.includes(p.id)));
 for(let i=0;i<10&&!annualBudget(s).pay;i++){
   if(s.gate)automaticChoice(s);const job=actions(s).find(a=>a.vacancy&&!a.reason);if(job)takeAction(s,job.id);
   nextYear(s);if(s.gate)automaticChoice(s);
 }
 assert.ok(annualBudget(s).pay>0);
});
test('choice previews match committed effects and preserve time, RNG and original state',()=>{
 const s=game();const before=JSON.stringify(s),forecast=previewChoice(s,'choice',1);assert.equal(JSON.stringify(s),before);
 const edu=s.edu;assert.ok(answer(s,1));assert.equal(forecast.changes.find(x=>x.label==='Знания').value,s.edu-edu);
 reach(s,6);assert.equal(s.gate,'turn');const state=JSON.stringify(s);
 for(const i of [0,1]){const p=previewChoice(s,'turn',i);assert.ok(p.lines.length+p.changes.length);}
 assert.equal(JSON.stringify(s),state);
 s.gate='crossroad';s.crossroad={key:'research',city:'Delhi',odds:.7,base:baseIncome(s)};
 const rng=s.rng;const risk=previewChoice(s,'crossroad',1);assert.match(risk.lines[0],/70%/);assert.equal(rng,s.rng);
 assert.equal(s.gate,'crossroad');
});
test('directions unlock by age, coexist, rotate and only spend the remaining yearly actions',()=>{
 const s=game();assert.equal(setDirection(s,'curiosity'),false);reach(s,5);assert.equal(s.gate,'direction');
 assert.ok(setDirection(s,'curiosity'));assert.equal(s.gate,null);assert.equal(setDirection(s,'art'),false);
 assert.ok(setDirection(s,'people'));assert.ok(setDirection(s,'health'));assert.ok(takeAction(s,'rest'));
 const edu=s.edu;nextYear(s);assert.equal(s.lastTraining.performed.length,1);assert.equal(s.lastTraining.performed[0].direction,'Любознательность');assert.ok(s.edu>edu);
 if(s.gate)automaticChoice(s);nextYear(s);assert.deepEqual(s.lastTraining.performed.map(p=>p.direction),['Общение','Активная жизнь']);
 const loaded=prepareLife(JSON.parse(JSON.stringify(s)));assert.deepEqual(loaded.directions,s.directions);assert.equal(loaded.directionCursor,s.directionCursor);
 takeAction(s,'rest');takeAction(s,'study');trainYear(s,takeAction);assert.deepEqual(s.lastTraining.performed,[]);
 assert.ok(setDirection(s,'people'));assert.deepEqual(s.directions,['curiosity','health']);
 assert.ok(setDirection(s,'manual'));assert.deepEqual(s.directions,[]);assert.equal(DIRECTIONS.find(d=>d.id==='employment').age,16);
});
test('currency switch converts balances and existing receipts without modifying simulated wealth',()=>{
 const s=game(),total=worth(s);assert.equal(CURRENCIES.length,54);
 assert.ok(setCurrency('RUB'));assert.match(money(100),/8\s227\s₽/);assert.equal(moneyText('Уплачено 1 000 $.'),'Уплачено '+money(1000)+'.');
 assert.ok(setCurrency('JPY'));assert.equal(money(100).replace(/\D/g,''),'15934');
 assert.equal(setCurrency('???'),false);assert.equal(worth(s),total);setCurrency('USD');
});

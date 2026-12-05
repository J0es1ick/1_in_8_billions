import test from 'node:test';
import assert from 'node:assert/strict';
import {COUNTRIES} from '../data/countries.js';
import {age,annualBudget,birthPool,player,worth} from '../game/simulation.js';
import {prepareLife,startLife,takeAction,nextYear,automaticChoice,continueFamily,recordOf} from '../game/lifeline.js';
import {householdProfile,wealthPosition} from '../game/household.js';
import {residence} from '../game/birthplace.js';
import {citiesFor} from '../data/cities.js';

test('the animated and actual draw share the same odds in both modes and all epochs',()=>{
 for(const era of ['past','present','future'])for(const rule of ['population','births']){
   const pool=birthPool(era,null,rule),total=pool.reduce((n,x)=>n+x.weight,0);
   assert.ok(Math.abs(pool.reduce((n,x)=>n+x.chance,0)-1)<1e-12);
   const s=startLife({era,draw:rule,seed:35}),c=COUNTRIES.find(c=>c.code===s.country);
   assert.equal(player(s).birthDraw.chance,(era==='past'?c.past:c)[rule]/total);
   assert.equal(player(s).birthDraw.manual,false);
   const fixed=startLife({era,draw:rule,seed:35,country:'IND'});
   assert.equal(player(fixed).birthDraw.manual,true);
   assert.equal(player(fixed).birthDraw.chance,pool.find(e=>e.country.code==='IND').chance);
 }
});
test('birthplace is stable after migration, a legacy reload and inheritance',()=>{
 const s=startLife({country:'IND',seed:93}),original={...player(s)},city=s.city.name;
 assert.equal(original.birthArea,s.city.area);
 while(age(s)<20){if(s.gate)automaticChoice(s);nextYear(s);}
 if(s.gate)automaticChoice(s);
 s.cash=1e6;assert.ok(takeAction(s,'move','JPN'));assert.ok(takeAction(s,'child'));
 const child=Object.values(s.people).find(p=>p.parents.includes(s.active));
 assert.equal(child.birthCity,s.city.name);assert.equal(child.birthArea,s.city.area);
 assert.equal(player(s).birthArea,original.birthArea);assert.equal(recordOf(s).city,city);
 const old=structuredClone(s);delete player(old).birthArea;delete old.city.area;const seed=old.rng;
 prepareLife(old);const restored=JSON.stringify(old);prepareLife(old);
 assert.equal(JSON.stringify(old),restored);assert.equal(old.rng,seed);assert.equal(player(old).birthCity,city);
 assert.equal(player(old).birthplace,'IND');
 s.dead=true;player(s).died=s.year;assert.ok(continueFamily(s,child.id));assert.equal(recordOf(s).area,child.birthArea);
});
test('urban country rates do not label the geographic city itself as rural',()=>{
 const source=citiesFor('IND').find(c=>c.terrain==='urban');
 const places=Array.from({length:100},(_,seed)=>residence('IND','present',source,seed));
 assert.ok(places.some(c=>c.area==='rural'&&c.terrain==='plains'));
 assert.ok(places.some(c=>c.area==='urban'&&c.terrain==='urban'));assert.equal(source.area,undefined);
});
test('family comparisons use shared household members, independent income and wealth, including missing countries',()=>{
 const s=startLife({country:'IND',seed:4}),h=householdProfile(s),me=player(s);
 const children=Object.values(s.people).filter(p=>p.parents.some(id=>me.parents.includes(id))&&age(s,p)<18);
 assert.equal(h.size.people,h.size.adults+children.length);
 assert.equal(h.personal,annualBudget(s).income/h.size.people);assert.equal(h.perAdult,worth(s)/h.size.adults);
 s.cash+=1e7;const richer=householdProfile(s);assert.ok(richer.position.rank>h.position.rank);assert.equal(h.incomeRank,richer.incomeRank);
 assert.equal(wealthPosition(h.ref.median*h.ref.scale,h.ref).rank,50);
 s.cash=0;s.debt=100;assert.equal(householdProfile(s).position.rank,null);assert.ok(householdProfile(s).position.upper>0);
 for(const era of ['past','present','future']){const fallback=householdProfile(startLife({country:'AFG',era,seed:45}));assert.notEqual(fallback.ref.source,'country');assert.ok(Number.isFinite(fallback.position.rank));}
});

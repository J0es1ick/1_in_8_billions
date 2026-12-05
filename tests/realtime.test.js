import test from 'node:test';
import assert from 'node:assert/strict';
import {COUNTRIES} from '../data/countries.js';
import {citiesFor,drawCity} from '../data/cities.js';
import {newGame,age,player,descendants,worth} from '../game/simulation.js';
import {startLife,prepareLife,elapse,nextYear,yearsDuration,automaticChoice,chooseDream,chooseTurn,acceptOffer,chooseIndependence,takeAction,moneyAction,heirsFor,continueFamily,recordOf} from '../game/lifeline.js';

const game=(more={})=>startLife({country:'IND',seed:123456,stamp:1_700_000_000,...more});
function reach(s,a){
 while(age(s)<a&&!s.dead){if(s.gate)automaticChoice(s);assert.ok(nextYear(s));}
 assert.equal(age(s),a);
}
test('a real-time year and its four independent cohort clocks obey pause and speed',()=>{
 const s=game(),ms=yearsDuration(s);
 assert.equal(s.peers.length,4);assert.ok(s.peers.every(p=>p.instant===s.instant&&p.year===s.year));
 assert.equal(elapse(s,ms*.25),0);assert.equal(s.clock.fraction,.25);
 s.clock.paused=true;const frozen=JSON.stringify(s);assert.equal(elapse(s,ms*10),0);assert.equal(JSON.stringify(s),frozen);
 s.clock.paused=false;s.clock.speed=4;assert.equal(elapse(s,ms*.25),1);assert.ok(s.peers.every(p=>age(p)===1));
 const resumed=JSON.parse(JSON.stringify(s));elapse(s,ms*.5);elapse(resumed,ms*.5);assert.deepEqual(resumed,s);
 assert.ok(new Set(s.peers.map(p=>player(p).seed)).size===4);
});
test('mandatory decisions survive accelerated time, every player gets to choose a dream at 13',()=>{
 const s=game();s.clock.speed=16;
 elapse(s,yearsDuration(s)*4);assert.equal(s.gate,'choice');assert.equal(age(s),4);const year=s.year;
 elapse(s,999999);assert.equal(s.year,year);
 reach(s,6);assert.equal(s.turn,'school');assert.ok(chooseTurn(s,1));
 reach(s,13);assert.equal(s.gate,'dream');assert.ok(chooseDream(s,'company'));assert.equal(s.gate,null);assert.ok(!chooseDream(s,'home'));
 reach(s,18);assert.equal(s.gate,'adulthood');assert.ok(chooseIndependence(s,'own'));assert.equal(s.adulthood.pending,false);assert.equal(s.housing,'rent');
});
test('country and real city remain distinguishable through migration and archive',()=>{
 const s=game();const birth=s.city.name;assert.ok(citiesFor('IND').some(c=>c.name===birth));reach(s,19);
 s.cash=1e7;assert.ok(takeAction(s,'move','JPN'));
 assert.ok(citiesFor('JPN').some(c=>c.id===s.city.id));assert.equal(player(s).birthCity,birth);
 assert.equal(recordOf(s).city,birth);assert.equal(s.album.at(-1).model.terrain,s.city.terrain);
 for(const c of COUNTRIES){assert.ok(citiesFor(c.code).length);assert.ok(drawCity(c.code,()=>0).population>0);}
});
test('cash, investments, family will, memories and inheritance survive a full life',()=>{
 const s=game({country:'USA',seed:137});reach(s,20);if(s.gate)automaticChoice(s);
 assert.ok(takeAction(s,'child'));const heir=descendants(s)[0];
 s.cash=100000;const before=worth(s);assert.ok(moneyAction(s,'save'));assert.ok(moneyAction(s,'invest'));assert.equal(worth(s),before);
 assert.ok(moneyAction(s,'insurance'));assert.ok(moneyAction(s,'will',heir.id));
 while(!s.dead){if(s.gate)automaticChoice(s);nextYear(s);}
 const record=recordOf(s);assert.ok(record.album.length>=age(s)+1);assert.equal(record.end,s.year);
 const allowed=heirsFor(s);if(!s.people[heir.id].died)assert.deepEqual(allowed.map(p=>p.id),[heir.id]);
 assert.ok(allowed.length);const funds=s.savings+s.investment;
 assert.ok(continueFamily(s,allowed[0].id));assert.equal(s.generation,2);assert.equal(s.savings+s.investment,funds);
 assert.ok(s.peers.every(p=>p.dead||p.year===s.year));assert.notEqual(s.lifeId,record.id);
});
test('legacy saves retain existing identity and migrate once, with independent historical peers',()=>{
 const s=newGame({seed:123});const me=player(s),name=me.name,year=s.year;
 prepareLife(s);const json=JSON.stringify(s);prepareLife(s);assert.equal(JSON.stringify(s),json);
 assert.equal(player(s).name,name);assert.equal(s.year,year);assert.equal(s.peers.length,4);
 const past=game({era:'past',year:1978});assert.ok(past.peers.every(p=>player(p).born===1978));assert.equal(past.year,1978);
});

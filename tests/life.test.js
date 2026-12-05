import test from 'node:test';
import assert from 'node:assert/strict';
import {COUNTRIES} from '../data/countries.js';
import {STORIES} from '../data/stories.js';
import {resolveBusiness} from '../game/business.js';
import {random,addLog} from '../game/simulation.js';
import {fetchSnapshot} from '../game/world-data.js';
import {newGame,age,player,act,advance,decide,descendants,succeed,worth,baseIncome,statistics,worldLead,currentStory,actions} from '../game/simulation.js';

function reach(s,years){
 while(age(s)<years && !s.dead)advance(s,Math.min(5,years-age(s)));
 assert.equal(age(s),years);
}
test('each epoch samples births, uses its own income and preserves the saved random sequence',()=>{
 for(const era of ['past','present','future']){
   const s=newGame({era,country:'IND',seed:42});
   assert.equal(s.year,{past:1965,present:2026,future:2090}[era]);
   assert.equal(statistics(s).income,era==='past'?110:2550);
   assert.equal(baseIncome(s),era==='future'?4208:statistics(s).income);
   assert.ok(decide(s,0));assert.equal(decide(s,1),false);
   const restored=JSON.parse(JSON.stringify(s));advance(s);advance(restored);
   assert.deepEqual(s,restored);
 }
 let hits=0;
 for(let i=0;i<1500;i++){const s=newGame({seed:Math.imul(i,2654435761)});if(s.country==='IND')hits++;}
 assert.ok(hits>200&&hits<325);
});
test('personal actions respect age, turn budget, and block duplicate choices',()=>{
 const s=newGame({country:'IND',seed:212});
 assert.equal(act(s,'found'),false);assert.equal(act(s,'rest'),true);assert.equal(act(s,'rest'),false);
 assert.equal(act(s,'social'),true);assert.equal(s.actionsLeft,0);assert.equal(act(s,'social'),false);
 advance(s,3);assert.equal(s.actionsLeft,2);assert.ok(act(s,'study'));
});
test('a business can become the largest fortune and pass intact to a grandchild',()=>{
 const s=newGame({country:'USA',seed:3});while(age(s)<18)advance(s,1);
 Object.assign(s,{cash:baseIncome(s)*2,edu:95,rep:90,health:94,xp:18,market:'boom',marketUntil:s.year+200});
 assert.ok(act(s,'found',{name:'Северный ветер',sector:'engineering'}));assert.ok(act(s,'child'));
 let maximum=0;
 while(!s.dead){
   if(s.company.opportunity)resolveBusiness(s,'yes',random,addLog);
   if(s.health<93)act(s,'rest');act(s,'master');
   maximum=Math.max(maximum,worth(s));advance(s,1);
 }

 assert.ok(maximum>worldLead(s));assert.ok(s.champion);
 const heirs=descendants(s),grandchild=heirs.find(p=>!p.parents.includes(s.active));
 assert.ok(grandchild);
 const estate=[worth(s),s.debt,s.homeValue,structuredClone(s.company)],old=player(s).id;
 assert.ok(succeed(s,grandchild.id));assert.deepEqual([worth(s),s.debt,s.homeValue,s.company],estate);
 assert.equal(s.history[0].id,old);assert.equal(s.generation,2);assert.equal(s.dead,false);
 assert.ok(s.people[old].died);advance(s,1);assert.ok(s.log.some(e=>e.title==='Наследство принято'));
});
test('political career progresses from community work to a presidency',()=>{
 const s=newGame({country:'BRA',seed:2001});reach(s,9);
 while(age(s)<18){act(s,'community');advance(s,1);}
 assert.ok(act(s,'politics'));
 while(!s.dead&&s.rank<3){act(s,'election');if(s.rank===3)break;act(s,'community');advance(s,1);}
 assert.equal(s.rank,3);assert.ok(s.electionYear>s.year);
 while(s.year<s.electionYear && !s.dead)advance(s,1);
 assert.equal(s.rank,2);
});
test('street living, recovery, voluntary single life and extinction',()=>{
 const s=newGame({country:'RUS',seed:338});reach(s,18);
 assert.ok(act(s,'street'));assert.equal(s.housing,'street');const health=s.health;
 advance(s,3);assert.ok(s.health<health);assert.ok(act(s,'shelter'));assert.equal(s.housing,'rent');
 while(!s.dead)advance(s,5);
 assert.deepEqual(descendants(s),[]);assert.equal(succeed(s,s.active),false);assert.equal(advance(s),false);
});
test('migration changes local income and leaves an accurate birthplace in the biography',()=>{
 const s=newGame({country:'IND',seed:76});while(age(s)<16)advance(s,1);
 while(age(s)<21){const opening=actions(s).find(a=>a.vacancy&&!a.reason);if(s.career==='none'&&opening)act(s,opening.id);advance(s,1);}
 const cash=s.cash;assert.ok(cash>baseIncome(s)*.5);
 const originalIncome=baseIncome(s);assert.ok(act(s,'move','JPN'));assert.equal(player(s).birthplace,'IND');
 assert.equal(s.country,'JPN');assert.notEqual(baseIncome(s),originalIncome);assert.equal(s.housing,'rent');
 assert.ok(s.cash<cash);assert.ok(!act(s,'move','JPN'));
});
test('the catalog and life cycles remain coherent over many playthroughs',()=>{
 assert.equal(new Set(STORIES.map(e=>e.id)).size,STORIES.length);
 const found=new Set(),conditions=new Set();
 for(let n=1;n<=90;n++){
  const s=newGame({era:['past','present','future'][n%3],seed:Math.imul(65537,n)});
  let turns=0;
  while(!s.dead&&turns++<120){
   const e=currentStory(s);found.add(e.id);if(e.eras)assert.ok(e.eras.includes(s.era));
   if(e.require?.housing)assert.equal(s.housing,e.require.housing);
   if(e.require?.career)assert.equal(s.career,e.require.career);
   decide(s,n%e.options.length);
   const available=actions(s).filter(a=>!a.reason&&a.id!=='move');
   if(available.length)act(s,available[(n+turns)%available.length].id);
   advance(s,3);conditions.add(s.market);assert.ok(Number.isFinite(worth(s)));
  }
  assert.ok(s.dead);assert.ok(age(s)<=110);
 }
 assert.ok(found.size>=48);assert.equal(conditions.size,3);
});
test('a remote refresh requires paired birth observations and preserves offline fallbacks',async()=>{
 const fetcher=async url=>{
  const id=url.pathname.split('/').at(-1),rows=[];
  for(const c of COUNTRIES){
   const value={'SP.POP.TOTL':10000,'SP.DYN.CBRT.IN':20,'SP.DYN.LE00.IN':75,'NY.GNP.PCAP.CD':5200,'NY.GDP.MKTP.KD.ZG':3}[id];
   if(c.code==='IND'&&id==='SP.DYN.CBRT.IN')continue;
   rows.push({countryiso3code:c.code,date:'2025',value});
  }
  return {ok:true,json:async()=>[{pages:1},rows]};
 };
 const world=await fetchSnapshot(fetcher,2025);assert.equal(world.year,2025);
 assert.equal(world.countries.USA.births,200);assert.equal(world.countries.IND.years.population,2024);
 assert.equal(world.countries.IND.years.birthRate,2024);
 const s=newGame({world,country:'USA'});assert.equal(baseIncome(s),5200);
 const old=newGame({world,country:'USA',era:'past'});assert.equal(old.world,null);
 await assert.rejects(fetchSnapshot(async()=>({ok:false}),2025));
});


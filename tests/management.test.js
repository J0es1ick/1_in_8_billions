import test from 'node:test';
import assert from 'node:assert/strict';
import {startLife,nextYear,chooseIndependence,takeAction,acceptOffer,prepareLife,recordOf,automaticChoice,chooseBusiness,heirsFor,nameHeir,growFamily,continueFamily,sceneModel} from '../game/lifeline.js';
import {player,age,baseIncome,annualBudget,worth,addLog,actions,descendants} from '../game/simulation.js';
import {setSpending,applySpendingPlan,defaultPlan,aidTerms,decideIndependence,buyPurchase,purchaseQuote,healthLimit,ageWear,yearlyWellbeing} from '../game/living.js';
import {definition,vacancy,gradeSalary,employmentYear,qualifications,practice,startJob,resolvePromotion} from '../game/employment.js';
import {destinations,moveQuote,placeKind} from '../game/relocation.js';
import {runFirmYear,resolveBusiness,operatingFactors,payoutQuote,payOwner,businessProposal,firmInCity} from '../game/business.js';
import {hiringMarket} from '../game/employment.js';
import {SECTOR_STORIES} from '../game/business-events.js';
import {previewChoice} from '../game/preview.js';
const grow=(s,a)=>{while(age(s)<a){if(s.gate)automaticChoice(s);assert.ok(nextYear(s));}};
function adult(){
 const s=startLife({country:'IND',seed:385,gentle:true,stamp:10000});
 grow(s,18);if(s.career!=='none'){s.career='none';s.contract=null;}
 s.application=null;s.offer=null;
 assert.ok(chooseIndependence(s,'own'));s.directions=[];s.gate=null;s.edu=80;s.rep=70;s.cash=5*baseIncome(s);return s;
}
test('at majority parent money stays with parents and aid depends on consent, funds, employment and duration',()=>{
 const s=startLife({country:'IND',seed:13,gentle:true});grow(s,17);
 s.directions=[];s.application=null;s.career='none';s.contract=null;s.cash=20000;s.youthPay=1200;
 if(s.gate)automaticChoice(s);assert.ok(nextYear(s));assert.equal(s.gate,'adulthood');assert.equal(s.cash,1200);
 assert.equal(s.lastBudget.closingCash+s.adulthood.funds,s.lastBudget.openingCash+s.lastBudget.net);
 assert.equal(annualBudget(s).familyPay,0);
 for(const id of player(s).parents)s.people[id].bond=20;
 assert.equal(aidTerms(s,baseIncome(s)).chance,0);assert.equal(chooseIndependence(s,'help'),false);
 for(const id of player(s).parents)s.people[id].bond=95;
 const denied=structuredClone(s);assert.ok(decideIndependence(denied,'help',baseIncome(s),()=>.999,addLog));assert.equal(annualBudget(denied).support,0);
 const broke=structuredClone(s);broke.adulthood.funds=0;assert.equal(chooseIndependence(broke,'help'),false);
 const saved=prepareLife(structuredClone(s));assert.deepEqual(saved.adulthood,s.adulthood);
 s.rng=0;assert.ok(chooseIndependence(s,'help'));const funds=s.adulthood.funds,yearly=s.adulthood.annual;assert.ok(yearly>0);
 assert.ok(nextYear(s));assert.equal(s.lastBudget.support,yearly);assert.equal(s.adulthood.funds,funds-yearly);
 const term=structuredClone(s);grow(term,22);assert.equal(term.adulthood.paid,3*yearly);assert.equal(annualBudget(term).support,0);
 s.offer={...vacancy(s,definition('dispatcher')),benefit:'training'};assert.ok(acceptOffer(s,true));assert.equal(s.adulthood.annual,0);assert.equal(annualBudget(s).support,0);
});
test('spending is charged once, unfunded extras create no debt or benefits, and stats react to action and upkeep',()=>{
 const s=adult();s.health=60;s.edu=55;s.joy=60;s.rep=40;s.marketUntil=s.year+20;
 const simple=structuredClone(s),rich=structuredClone(s);assert.ok(setSpending(rich,'style','comfort'));
 for(const k of ['care','tech','rest','travel'])assert.ok(setSpending(rich,k,1));
 const cash=rich.cash;assert.equal(annualBudget(rich).income,0);assert.ok(annualBudget(rich).expenses>annualBudget(simple).expenses);assert.equal(rich.cash,cash);
 assert.ok(nextYear(simple));assert.ok(nextYear(rich));
 for(const st of ['health','joy','edu','rep'])assert.ok(simple[st]<s[st]);
 for(const st of ['health','joy','edu'])assert.ok(rich[st]>simple[st]);
 assert.equal(rich.cash,cash-rich.lastBudget.expenses);assert.equal(rich.debt,0);
 const broke=structuredClone(s);broke.cash=0;for(const k of ['care','tech','rest','travel'])setSpending(broke,k,2);
 assert.equal(Object.values(annualBudget(broke).categories).reduce((a,b)=>a+b),0);
 assert.ok(nextYear(broke));assert.equal(broke.cash,0);assert.equal(broke.debt,broke.lastBudget.essential);
 const acted=structuredClone(s);assert.ok(takeAction(acted,'rest'));nextYear(acted);assert.ok(acted.health>simple.health);
});
test('one click immediately accepts or rejects a profession using talent, practice and education',()=>{
 const s=adult(),role=definition('developer');s.edu=95;s.market='boom';
 const id='apply:developer',offer=vacancy(s,role),before=JSON.stringify(s);
 assert.ok(previewChoice(s,'act',id).lines.some(x=>x.includes('сразу')));assert.equal(JSON.stringify(s),before);
 const original=qualifications(s,role);
 practice(s,original.field,20);assert.ok(qualifications(s,role).chance>original.chance);
 const less=structuredClone(s);less.edu=role.minEdu;assert.ok(qualifications(less,role).chance<qualifications(s,role).chance);
 startJob(s,{...vacancy(s,definition('dispatcher')),benefit:'training'});s.rng=1960;
 assert.ok(takeAction(s,id));assert.match(s.lastAction,/Не прошёл/);assert.equal(s.contract.profession,'dispatcher');
 assert.equal(s.application??null,null);assert.equal(s.offer,null);
 const again=structuredClone(s);again.used=[];again.actionsLeft=2;again.rng=0;
 assert.ok(takeAction(again,id));assert.match(again.lastAction,/Принят/);assert.equal(again.contract.profession,'developer');
 assert.equal(again.year,s.year);assert.ok(annualBudget(again).pay>0);
 const company=again.contract.employer,base=baseIncome(again),pay=gradeSalary(base,again.contract);again.contract.gradeSince=again.year-4;again.contract.performance=94;
 employmentYear(again,()=>0,addLog);assert.ok(again.promotionOffer);assert.ok(resolvePromotion(again,true,addLog));assert.equal(again.contract.employer,company);assert.equal(again.contract.grade,1);assert.ok(gradeSalary(base,again.contract)>pay);
 again.contract.performance=20;again.market='slump';employmentYear(again,()=>0,addLog);assert.equal(again.contract,null);assert.equal(annualBudget(again).pay,0);assert.ok(again.log.some(x=>x.title==='Увольнение'));
});
test('dating, moving in, marriage and divorce change the household; children retain both parents',()=>{
 const s=adult();assert.ok(takeAction(s,'partner','f'));const mate=s.people[player(s).partner];assert.equal(mate.gender,'f');assert.equal(annualBudget(s).adults.length,0);
 assert.ok(takeAction(s,'cohabit'));assert.ok(annualBudget(s).adults.some(x=>x.id===mate.id));if(s.gate)automaticChoice(s);nextYear(s);
 mate.bond=99;s.rng=0;assert.ok(takeAction(s,'marry'));assert.equal(player(s).union,'married');assert.ok(takeAction(s,'child'));const child=Object.values(s.people).find(p=>p.parents.includes(s.active));
 if(s.gate)automaticChoice(s);nextYear(s);assert.ok(takeAction(s,'separate'));assert.equal(annualBudget(s).adults.length,0);assert.ok(child.parents.includes(mate.id));
});
test('business founding uses personal capital and an explicit plan; expansion costs cash and never credits household wealth on acceptance',()=>{
 const s=adult(),base=baseIncome(s),estate=worth(s);assert.equal(takeAction(s,'found'),false);
 const poor=structuredClone(s);poor.cash=0;assert.equal(takeAction(poor,'found',{name:'Линия',sector:'service'}),false);assert.equal(poor.debt,0);
 assert.ok(takeAction(s,'found',{name:'Линия',sector:'service'}));const c=s.company;assert.equal(c.founder,s.active);assert.equal(c.opened,s.year);assert.equal(c.capital,Math.round(base*.5));assert.equal(worth(s),estate);
 assert.equal(actions(s).some(a=>a.id==='scale'),false);assert.equal(chooseBusiness(s,'yes'),false);
 s.market='boom';c.orders=c.equipment*6;c.skill=.9;
 for(let n=0;n<2;n++){s.year++;runFirmYear(s,base,()=>.8,addLog);}
 assert.equal(c.opportunity.type,'expand');const cash=s.cash,equipment=c.equipment,oldWorth=worth(s),funds=c.funds,price=c.opportunity.price;
 assert.ok(resolveBusiness(s,'yes',()=>.5,addLog));assert.equal(c.funds,funds-price);assert.equal(c.equipment,equipment+price);assert.equal(worth(s),oldWorth);assert.equal(s.cash,cash);assert.equal(chooseBusiness(s,'yes'),false);
 assert.ok(c.history.every(y=>y.profit===y.revenue-y.costs));assert.ok(c.history.every(y=>y.payout<=Math.max(0,y.profit)));
 const weak=structuredClone(s);weak.edu=0;weak.rep=0;weak.xp=0;weak.health=20;weak.company.skill=0;assert.ok(operatingFactors(weak).quality<operatingFactors(s).quality);
 weak.market='slump';weak.company.orders=1;weak.company.funds=0;weak.year++;runFirmYear(weak,base,()=>0,addLog);assert.equal(weak.company.level,0);assert.equal(weak.closedCompanies[0].name,'Линия');assert.equal(weak.career,'none');
});
test('owners see business decisions by default and must explicitly choose employment; their firm survives a move',()=>{
 const s=adult();s.market='boom';assert.ok(takeAction(s,'found',{name:'Море',sector:'service'}));
 const c=s.company;assert.equal(actions(s).some(a=>a.vacancy),false);
 assert.ok(actions(s,true).some(a=>a.vacancy));assert.equal(takeAction(s,'employee'),false);
 c.level=10;c.value=1e12;s.offer={...vacancy(s,definition('baker')),salary:1000};s.gate='job';prepareLife(s);
 assert.equal(s.gate,null);assert.equal(s.offer,null);
 const birth=player(s).birthCity,metro=destinations('JPN','metro').find(c=>c.name==='Токио');
 const target={country:'JPN',cityId:metro.id,type:'metro'},quote=moveQuote(s,baseIncome(s),target),was=s.cash;
 assert.ok(takeAction(s,'move',target));assert.equal(s.cash,was-quote.cost);assert.equal(s.city.id,metro.id);assert.equal(placeKind(s.city),'metro');assert.equal(s.country,'JPN');assert.equal(player(s).birthCity,birth);assert.equal(s.company.name,'Море');assert.equal(s.company.value,1e12);assert.equal(s.company.hq,'IND');assert.ok(s.log.some(e=>e.year===s.year&&e.text.includes('Токио')));
});
test('domestic moves pick a real settlement and reject identical, invalid and unaffordable destinations without charging',()=>{
 const s=adult(),base=baseIncome(s),peerCountry=s.country;const current=s.city;
 const town=destinations(s.country,'town').find(c=>c.id!==current.id),target={country:s.country,cityId:town.id,type:'town'};
 const before=worth(s);assert.equal(takeAction(s,'move',{...target,cityId:'missing'}),false);assert.equal(worth(s),before);
 const poor=structuredClone(s);poor.cash=0;assert.equal(takeAction(poor,'move',target),false);assert.deepEqual(poor.city,current);
 const cost=moveQuote(s,base,target).cost;assert.ok(takeAction(s,'move',target));assert.equal(s.country,peerCountry);assert.equal(s.city.name,town.name);assert.equal(worth(s),before-cost);
 s.used=[];s.actionsLeft=2;assert.equal(takeAction(s,'move',target),false);assert.ok(takeAction(s,'move',{...target,type:'rural'}));assert.equal(placeKind(s.city),'rural');
});
test('chronicle keeps multiple same-year events, including complete archives and reloads',()=>{
 const s=adult();const n=s.log.length;assert.ok(takeAction(s,'rest'));assert.ok(takeAction(s,'social'));const same=s.log.filter(e=>e.year===s.year);
 assert.ok(same.length>=3);assert.equal(s.log.length,n+2);const stored=prepareLife(structuredClone(s));assert.deepEqual(stored.log,s.log);assert.deepEqual(recordOf(s).log,s.log.filter(x=>x.owner===s.active));assert.equal(new Set(s.log.map(e=>e.id)).size,s.log.length);
});

function workingFounder() {
  const s = adult(),
    base = baseIncome(s);
  startJob(s, vacancy(s, definition("developer")));
  s.contract.grade = 2;
  s.contract.performance = 91;
  const contract = structuredClone(s.contract);
  assert.ok(takeAction(s, "found", { name: "Линия", sector: "service" }));
  assert.deepEqual(s.contract, contract);
  assert.equal(s.career, contract.career);
  Object.assign(s.company, {
    share: 0.6,
    funds: base * 100,
    equipment: base * 30,
    orders: base * 150,
  });
  s.market = "boom";
  s.marketUntil = s.year + 10;
  s.cash = 0;
  return s;
}
test("an employed founder draws salary and annual dividends and pays debt before optional purchases", () => {
  const s = workingFounder(),
    base = baseIncome(s),
    c = s.company;
  s.debt = base * 15;
  for (const k of ["care", "tech", "rest", "travel"]) setSpending(s, k, 2);
  setSpending(s, "style", "luxury");
  const oldFunds = c.funds,
    before = JSON.stringify(s);
  annualBudget(s);
  annualBudget(s);
  assert.equal(JSON.stringify(s), before);
  assert.ok(nextYear(s));
  const b = s.lastBudget,
    result = c.history.at(-1);
  assert.ok(b.pay > b.essential);
  assert.ok(b.dividend > 0);
  assert.equal(result.year, b.year);
  assert.equal(result.ownerDividend, b.dividend);
  assert.equal(c.funds, oldFunds + result.profit - result.payout);
  assert.equal(b.dividend, Math.round(result.payout * c.share));
  assert.equal(b.dividendPayment, b.dividend);
  assert.equal(
    b.payment,
    b.dividendPayment +
      Math.round((b.openingCash + b.net - b.dividendPayment) * 0.32),
  );
  assert.equal(s.debt, b.openingDebt + b.interest - b.payment + b.borrowed);
  assert.ok(s.debt < b.openingDebt);
  assert.equal(s.cash, b.openingCash + b.net - b.payment);
  assert.equal(s.contract.profession, "developer");

  const poor = workingFounder();
  poor.contract = null;
  poor.career = "business";
  poor.debt = base;
  poor.company.equipment = base * 2;
  poor.company.funds = base * 5;
  poor.cash = 0;
  assert.ok(nextYear(poor));
  const low = poor.lastBudget;
  assert.ok(low.dividend > 0 && low.dividend < low.essential);
  assert.equal(low.dividendForBills, low.dividend);
  assert.equal(low.dividendPayment, 0);
  assert.equal(low.borrowed, low.essential - low.dividend);
  const broke = workingFounder();
  broke.company.orders = 1;
  broke.company.funds = 0;
  assert.ok(nextYear(broke));
  assert.equal(broke.company.level, 0);
  assert.equal(broke.contract.profession, "developer");
  assert.equal(broke.lastBudget.dividend, 0);
});
test("on-demand payouts preserve the operating reserve, respect ownership and settle personal debt immediately", () => {
  const s = workingFounder(),
    b = baseIncome(s),
    c = s.company;
  const all = payoutQuote(s, b);
  s.debt = Math.floor(all.owner * 0.7);
  c.value = c.funds + c.equipment;
  const oldWorth = worth(s),
    oldDebt = s.debt,
    oldCash = s.cash;
  const half = payoutQuote(s, b, 50);
  assert.ok(payOwner(s, b, 50, half.funds, addLog));
  assert.equal(s.debt, oldDebt - half.owner);
  assert.equal(s.cash, oldCash);
  assert.equal(payOwner(s, b, 50, half.funds, addLog), false);
  const rest = payoutQuote(s, b);
  assert.ok(payOwner(s, b, 100, rest.funds, addLog));
  assert.equal(s.debt, 0);
  assert.equal(s.cash, half.owner + rest.owner - oldDebt);
  assert.equal(c.funds, all.reserve);
  assert.equal(payoutQuote(s, b).owner, 0);
  assert.equal(c.share, 0.6);
  assert.ok(Math.abs(worth(s) - oldWorth) <= 2);
  assert.ok(s.log.some((x) => x.title === "Выплата из компании"));
  assert.equal(c.transfers.length, 2);
  const reloaded = prepareLife(structuredClone(s));
  assert.deepEqual(reloaded.company.transfers, c.transfers);
  assert.equal(reloaded.cash, s.cash);
  assert.equal(reloaded.debt, 0);
  assert.ok(nextYear(s));
  assert.equal(s.lastBudget.dividend, c.history.at(-1).ownerDividend);
});
test("direct household planning updates forecasts immediately and charges once at settlement", () => {
  const s = adult(),
    oldReceipt = structuredClone(s.lastBudget),
    cash = s.cash;
  const plan = { style: "comfort", care: 1, tech: 2, rest: 1, travel: 1 };
  const projected = annualBudget(s).expenses,
    event = structuredClone(s.yearEvent);
  assert.ok(applySpendingPlan(s, plan).length);
  assert.ok(annualBudget(s).expenses > projected);
  assert.equal(s.cash, cash);
  assert.deepEqual(s.lastBudget, oldReceipt);
  assert.deepEqual(s.yearEvent, event);
  assert.deepEqual(applySpendingPlan(s, plan), []);
  assert.equal(applySpendingPlan(s, { ...defaultPlan(), travel: 99 }), null);
  assert.deepEqual(s.spending, plan);
  const reload = prepareLife(structuredClone(s));
  assert.deepEqual(reload.spending, plan);
  assert.ok(nextYear(reload));
  assert.equal(reload.cash, cash - reload.lastBudget.expenses);
  assert.equal(applySpendingPlan(startLife({ seed: 11 }), plan), null);
});

test("one-off spending is immediate, uses only personal funds, caps gains and never recurs in the annual bill", () => {
  const s = adult();
  s.joy = 99.8;
  const base = baseIncome(s),
    quote = purchaseQuote(s, "concert", base),
    cash = s.cash,
    plan = structuredClone(s.spending);
  assert.equal(quote.gains.joy, 0.2);
  assert.ok(buyPurchase(s, "concert", base, addLog));
  assert.equal(s.joy, 100);
  assert.equal(s.cash, cash - quote.cost);
  assert.equal(s.purchases.length, 1);
  assert.deepEqual(s.spending, plan);
  assert.equal(buyPurchase(s, "concert", base, addLog), false);
  const next = prepareLife(structuredClone(s));
  assert.equal(buyPurchase(next, "concert", base, addLog), false);
  assert.ok(nextYear(next));
  assert.equal(next.cash, cash - quote.cost - next.lastBudget.expenses);
  next.cash = 0;
  next.health = 45;
  assert.equal(buyPurchase(next, "checkup", base, addLog), false);
  assert.equal(next.health, 45);
});
test("family selection can be changed or cleared while alive and governs the eventual succession", () => {
  const s = adult();
  s.actionsLeft = 0;
  const hero = s.active;
  assert.ok(growFamily(s));
  assert.equal(growFamily(s), false);
  s.gate = null;
  assert.ok(nextYear(s));
  assert.ok(growFamily(s));
  const [first, second] = descendants(s);
  assert.ok(nameHeir(s, first.id));
  assert.ok(nameHeir(s, second.id));
  assert.equal(continueFamily(s, second.id), false);
  assert.equal(s.active, hero);
  assert.equal(nameHeir(s, player(s).parents[0]), false);
  assert.ok(nameHeir(s, null));
  assert.equal(heirsFor(s).length, 2);
  assert.ok(nameHeir(s, second.id));
  const saved = prepareLife(structuredClone(s));
  assert.equal(saved.will, second.id);
  saved.dead = true;
  player(saved).died = saved.year;
  assert.equal(continueFamily(saved, first.id), false);
  assert.ok(continueFamily(saved, second.id));
  assert.equal(saved.active, second.id);
  assert.equal(saved.will, null);
});
test("old age increasingly reduces health even under maximum care and restored elderly saves use the same ceiling", () => {
  const s = adult();
  s.health = 100;
  player(s).born = s.year - 79;
  assert.equal(prepareLife(s).health, 81.4);
  assert.ok(ageWear(79) > ageWear(65));
  assert.ok(ageWear(90) > ageWear(79));
  for (let years = 79; years <= 99; years++) {
    s.year = player(s).born + years;
    s.cash = 1000000;
    for (const k of ["care", "rest"]) setSpending(s, k, 2);
    s.health = healthLimit(years);
    assert.equal(purchaseQuote(s, "checkup", baseIncome(s)).gains.health, 0);
    const budget = annualBudget(s);
    yearlyWellbeing(s, years, baseIncome(s), budget);
    assert.ok(s.health <= healthLimit(years));
    assert.ok(budget.healthFactors.care >= 0);
  }
  assert.ok(s.health < 45);
});
test("sector decisions offer distinct funded projects, affect real operating years and local hiring only in the headquarters city", () => {
  const s = workingFounder(),
    base = baseIncome(s),
    c = s.company,
    titles = new Set();
  for (const [sector, stories] of Object.entries(SECTOR_STORIES)) {
    c.sector = sector;
    for (let story = 0; story < stories.length; story++) {
      c.opportunity = {
        type: "sector",
        story,
        base,
        year: s.year,
        expires: s.year + 1,
      };
      const proposal = businessProposal(s);
      titles.add(proposal.title);
      assert.ok(proposal.options.length >= 3);
      assert.ok(proposal.options.every((o) => o.effect));
      assert.equal(proposal.options.at(-1).id, "no");
    }
  }
  assert.equal(titles.size, 8);
  assert.equal(c.sector, "engineering");
  const cash = s.cash,
    funds = c.funds,
    option = businessProposal(s).options.find((x) => x.id === "train");
  assert.ok(resolveBusiness(s, "train", () => 0, addLog));
  assert.equal(s.cash, cash);
  assert.equal(c.funds, funds - option.cost);
  const plain = structuredClone(s);
  plain.company.project = null;
  const level = c.skill;
  for (let y = 0; y < 2; y++) {
    s.year++;
    plain.year++;
    runFirmYear(s, base, () => 0.5, addLog);
    runFirmYear(plain, base, () => 0.5, addLog);
  }
  assert.equal(c.project, null);
  assert.ok(c.skill > level + 0.03);
  assert.equal(c.jobs, plain.company.jobs + 2);
  assert.equal(
    c.history.at(-1).costs - plain.company.history.at(-1).costs,
    option.stipend,
  );
  assert.ok(firmInCity(c, s));
  assert.equal(sceneModel(s).localFirm.jobs, c.jobs);
  const job = vacancy(s, definition("developer")),
    near = hiringMarket(s, job);
  s.city = { ...s.city, id: "another", name: "Другой город" };
  assert.equal(sceneModel(s).localFirm, null);
  assert.ok(hiringMarket(s, job).score < near.score);
  c.opportunity = {
    type: "sector",
    story: 0,
    base,
    year: s.year,
    expires: s.year + 1,
  };
  c.funds = 0;
  assert.equal(
    resolveBusiness(s, "contract", () => 0, addLog),
    false,
  );
  assert.ok(resolveBusiness(s, "no", () => 0, addLog));
});

/* Shared game rules: used by Investments, Upgrades and the AI snapshot. */
(() => {
 const names={savings:'Savings Account',indexFund:'Index Fund',realEstate:'Real Estate',crypto:'Crypto',jewelry:'Jewelry',gold:'Gold'};
 const base={savings:[.01,0],indexFund:[.03,.02],realEstate:[.04,.05],crypto:[.10,.25],jewelry:[.15,.30],gold:[.04,.03]};
 const money=n=>Number(n).toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2});
 function init(g){g.upgrades ||= {counts:{},job:false,hard:false,promotionMonth:null,trades:0,offerMonth:null,offers:[]};const u=g.upgrades;u.counts ||= {};u.trades ||= 0;u.offers ||= [];return u;}
 const count=(g,k)=>init(g).counts[k]||0;
 const rate=(g,k)=>1.1**count(g,'return:'+k);
 const vol=(g,k)=>.95**count(g,'vol:'+k);
 const stockGain=g=>1.08**count(g,'stocks');
 const stockVol=g=>.97**count(g,'stocks');
 const salary=g=>init(g).job?Math.round(800*1.1**count(g,'promotion')*(init(g).hard?1.5:1)*100)/100:0;
 const limit=g=>init(g).job?(init(g).hard?1:3)+count(g,'coffee'):Infinity;
 function cost(g,id){const n=count(g,id);if(id==='job'||id==='promotion')return 0;if(id==='coffee')return 20000*3**n;return Math.round((id.startsWith('return:')?1000:id.startsWith('vol:')?500:5000)*1.5**n);}
 function catalog(g){const u=init(g),a=[];if(!u.job)a.push({id:'job',name:'Get a job',text:'Earn $800 a month. Limit: 3 transactions a month.'});if(u.job&&g.completedMonths-u.promotionMonth>=24)a.push({id:'promotion',name:'Promotion',text:'Get a 10% permanent raise.'});a.push({id:'coffee',name:'Coffee machine',text:'Gain one extra transaction each month while employed.'});for(const [k,name] of Object.entries(names)){a.push({id:'return:'+k,name:name+' earnings',text:'Increase base monthly earnings by 10%.'});a.push({id:'vol:'+k,name:name+' stability',text:'Reduce monthly volatility by 5%.'});}a.push({id:'stocks',name:'Stock market upgrade',text:'Increase positive stock gains by 8% and reduce random volatility by 3%.'});return a.map(x=>({...x,cost:cost(g,x.id)}));}
 function offers(g,rng=Math.random){const u=init(g);if(u.offerMonth!==g.completedMonths){const pool=catalog(g);u.offers=[];for(let i=0;i<2&&pool.length;i++)u.offers.push({id:pool.splice(Math.floor(rng()*pool.length),1)[0].id,decision:null});u.offerMonth=g.completedMonths;}return u.offers;}
 function decide(g,id,accept){const u=init(g),offer=offers(g).find(o=>o.id===id&&!o.decision),item=catalog(g).find(x=>x.id===id);if(!offer||!item||g.ended||g.pendingChoice)return false;if(accept){if(g.cash<item.cost)return false;g.cash=Math.round((g.cash-item.cost)*100)/100;u.counts[id]=count(g,id)+1;if(id==='job'){u.job=true;u.promotionMonth=g.completedMonths;}if(id==='promotion')u.promotionMonth=g.completedMonths;}offer.decision=accept?'Accepted':'Denied';return true;}
 function label(id){if(id.startsWith('return:'))return names[id.split(':')[1]]+' earnings';if(id.startsWith('vol:'))return names[id.split(':')[1]]+' stability';return ({job:'Job',promotion:'Promotion',coffee:'Coffee machine',stocks:'Stock market upgrade'})[id]||id;}
 function snapshot(g){return {purchases:{...init(g).counts},employed:init(g).job,workHard:init(g).hard,monthlySalary:salary(g),transactionsUsed:init(g).trades,transactionLimit:Number.isFinite(limit(g))?limit(g):null,nextPromotionInMonths:init(g).job?Math.max(0,24-(g.completedMonths-init(g).promotionMonth)):null,assets:Object.fromEntries(Object.entries(base).map(([k,[r,v]])=>[k,{baseReturn:r*rate(g,k),volatility:v*vol(g,k)}])),stockGainMultiplier:stockGain(g),stockVolatilityMultiplier:stockVol(g),offers:offers(g).map(o=>({...o,name:label(o.id),cost:cost(g,o.id)}))};}
 window.Upgrades={init,count,rate,vol,stockGain,stockVol,salary,limit,cost,catalog,offers,decide,label,snapshot,money};
})();

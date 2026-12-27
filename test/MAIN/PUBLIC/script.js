"use strict";

// Fictional market simulator. Every turn represents one month.
const START_YEAR = 2000;
const START_MONTH = 1;
const STARTING_CASH = 10000;
const money = n => new Intl.NumberFormat("en-US", {style:"currency",currency:"USD",maximumFractionDigits:2}).format(n);
const clampMoney = n => Math.max(0, Math.round((n + Number.EPSILON) * 100) / 100);
const roundShares = n => Math.round(n * 1e8) / 1e8;
const $ = id => document.getElementById(id);

const investments = {
  savings: {name:"Savings Account",risk:"Low",baseReturn:.01,volatility:0,special:"Always grows 1% per month."},
  indexFund: {name:"Index Fund",risk:"Medium",baseReturn:.03,volatility:.02,special:"Diversified fund influenced by the broad stock market."},
  realEstate: {name:"Real Estate",risk:"Medium",baseReturn:.04,volatility:.05,lockTurns:5,special:"Each purchase is locked for five turns, except emergency liquidation."},
  crypto: {name:"Crypto",risk:"Very High",baseReturn:.10,volatility:.25,crashChance:.10,special:"10% chance of a -50% crash per month. Fictional asset available from 2000."},
  jewelry: {name:"Jewelry",risk:"Very High",baseReturn:.15,volatility:.30,special:"High-risk collectible assets, sensitive to gold and market swings."},
  gold: {name:"Gold",risk:"Medium",baseReturn:.04,volatility:.03,special:"Often moves opposite to broad stocks in this game."}
};

// Starting prices and future returns are fictional, not historical stock data.
// Companies unlock by game progress in this fictional timeline.
const companies = [
 ["AAPL","Apple","Technology",.25,2000], ["MSFT","Microsoft","Technology",.20,2000],
 ["JPM","JPMorgan Chase","Finance",.22,2000], ["GOOG","Alphabet (Google)","Technology",.25,2004],
 ["DODGE","Dodge Motors (fictional listing)","Automotive",.28,2000],
 ["NFLX","Netflix","Entertainment",.30,2002], ["WMT","Walmart","Retail",.10,2000],
 ["GHOSTBUSTERS","Ghostbusters Inc. (fictional)","Entertainment",.20,2000,1999],
 ["TSLA","Tesla","Automotive",.30,2010], ["XOM","ExxonMobil","Energy",.15,2000],
 ["LMT","Lockheed Martin","Aerospace",.25,2000], ["AMZN","Amazon","E-commerce",.25,2000],
 ["DAL","Delta Air Lines","Airlines",.20,2000], ["DIS","Disney","Entertainment",.18,2000],
 ["BA","Boeing","Aerospace",.25,2000], ["SP500","S&P 500 (fictional tracker)","Index",.12,2000],
 // 20 additional famous companies
 ["NVDA","NVIDIA","Technology",.32,2000], ["INTC","Intel","Technology",.23,2000],
 ["IBM","IBM","Technology",.16,2000], ["CSCO","Cisco","Technology",.25,2000],
 ["ORCL","Oracle","Technology",.22,2000], ["ADBE","Adobe","Technology",.24,2000],
 ["PYPL","PayPal","Finance",.27,2002], ["V","Visa","Finance",.16,2008],
 ["MA","Mastercard","Finance",.17,2006], ["BAC","Bank of America","Finance",.24,2000],
 ["KO","Coca-Cola","Consumer Goods",.12,2000], ["PEP","PepsiCo","Consumer Goods",.12,2000],
 ["MCD","McDonald's","Restaurants",.14,2000], ["NKE","Nike","Retail",.20,2000],
 ["HD","Home Depot","Retail",.18,2000], ["COST","Costco","Retail",.15,2000],
 ["PFE","Pfizer","Healthcare",.17,2000], ["JNJ","Johnson & Johnson","Healthcare",.13,2000],
 ["META","Meta (Facebook)","Technology",.29,2012], ["UBER","Uber","Transportation",.32,2019]
];
const companyData = Object.fromEntries(companies.map(([ticker,name,sector,volatility,availableYear,deathYear]) => [ticker,{
  ticker,name,sector,volatility,availableYear,deathYear:deathYear||null,currentPrice:100,
  prices:{"2000-01":100},events:{}
}]));
const unlockOrder = Object.values(companyData).filter(c=>!c.deathYear).sort((a,b)=>a.availableYear-b.availableYear);
function unlockedStocks(){return Object.values(companyData).filter(isAvailable);}
function eligibleCompanies(){
 const count=Math.min(unlockOrder.length,10+2*Math.floor(game.completedMonths/6));
 return unlockOrder.slice(0,count).filter(c=>!game.unlockedTickers.includes(c.ticker));
}
function companyPrice(){
 const n=game.companyPurchases||0;
 return n<4?[100,105,110,120][n]:Math.round(120*1.08**(n-3)/5)*5;
}
function updateUnlocks(){
 const previous=new Set(game.unlockedTickers||[]);
 game.unlockedTickers=[...new Set([...previous,...unlockOrder.slice(0,10).map(c=>c.ticker)])];
 for(const ticker of game.unlockedTickers){
  if(previous.has(ticker))continue;
  const c=companyData[ticker];c.currentPrice=100;c.prices={[simKey()]:100};
 }
 if(game.completedMonths>0 && game.completedMonths%6===0 && eligibleCompanies().length)logEvent("New companies are available to purchase in the stock list.");
}
function purchaseCompany(ticker){
 if(game.ended||game.pendingChoice||!eligibleCompanies().some(c=>c.ticker===ticker))return;
 const cost=companyPrice();
 if(game.cash<cost){notice("Not enough cash to unlock this company.");return;}
 game.cash=clampMoney(game.cash-cost);
 game.companyPurchases=(game.companyPurchases||0)+1;
 game.unlockedTickers.push(ticker);
 const c=companyData[ticker];c.currentPrice=100;c.prices={[simKey()]:100};
 // Preserve existing headlines; add at most one extra headline as the radar expands.
 const [min,max]=newsRange(unlockedStocks().length);
 if(game.news.length<max && (game.news.length<min || Math.random()<.5)){
  const options=headlines[ticker]||[`${c.name} reports strong earnings.`];
  game.news.push({ticker,text:options[Math.floor(Math.random()*options.length)],direction:1});
 }
 logEvent(`Unlocked ${c.name} for ${money(cost)}. You can now trade it and receive its news.`);
 clearNotice();if(!checkBankruptcy())updateUI();
}
function renderCompanyShop(){
 const list=$("companyShop");list.replaceChildren();
 const offers=eligibleCompanies();
 if(!offers.length){const p=document.createElement("p");p.textContent=unlockedStocks().length>=unlockOrder.length?"All companies unlocked.":`New companies available in ${6-game.completedMonths%6} month(s).`;list.append(p);return;}
 for(const c of offers){
  const card=document.createElement("div");card.className="company-offer";
  const text=document.createElement("p");text.textContent=`Buy ${c.ticker} — ${c.name}. This will add more events to your radar.`;
  const btn=document.createElement("button");btn.className="btn primary";btn.textContent=`Unlock for ${money(companyPrice())}`;btn.disabled=game.ended||game.pendingChoice||game.cash<companyPrice();
  btn.addEventListener("click",()=>purchaseCompany(c.ticker));card.append(text,btn);list.append(card);
 }
}
function newsRange(n){return [Math.min(3,Math.max(1,Math.floor(n/10))),Math.min(5,Math.max(2,Math.round(n/5)))];}
// Historical bankruptcy in original prototype: keep this fictional company unavailable.
companyData.GHOSTBUSTERS.currentPrice=0;
companyData.GHOSTBUSTERS.prices["2000-01"]=0;
function gameOver() { window.dispatchEvent(new Event("investment-game-over")); }//CREDITS RIGHT HERE BTW rannvi // nice alex
const investingQuotes = [
  {quote:"The stock market is a device for transferring money from the impatient to the patient.",by:"Commonly attributed to Warren Buffett"},
  {quote:"Know what you own, and know why you own it.",by:"Peter Lynch"},
  {quote:"The four most dangerous words in investing are: This time it's different.",by:"Commonly attributed to Sir John Templeton"},
  {quote:"Price is what you pay. Value is what you get.",by:"Warren Buffett"},
  {quote:"In investing, what is comfortable is rarely profitable.",by:"Robert Arnott"},
  {quote:"The individual investor should act consistently as an investor and not as a speculator.",by:"Benjamin Graham"},
  {quote:"Risk comes from not knowing what you're doing.",by:"Commonly attributed to Warren Buffett"},
  {quote:"The biggest risk of all is not taking one.",by:"Mellody Hobson"}
];

let game;
const SAVE_KEY = "investment-game-v1";
const headlines = {
 AAPL: ["Apple announces a new iPhone with improved features.", "Apple reports stronger demand for its devices."],
 MSFT: ["Microsoft announces a popular software update."],
 NVDA: ["NVIDIA announces a faster graphics chip."],
 AMZN: ["Amazon reports a surge in online orders."],
 DIS: ["Disney's new movie is a box office hit."],
 JPM: ["JPMorgan reports better than expected earnings."],
 WMT: ["Walmart reports record customer traffic."],
 XOM: ["ExxonMobil discovers a new oil reserve."],
 INTC: ["Intel announces a faster processor."],
 KO: ["Coca-Cola launches a popular new drink."],
 NKE: ["Nike's new shoe line sells out."],
 NFLX: ["Netflix reports a jump in subscriptions."],
 BA: ["Boeing receives a large commercial aircraft order."]
};
const negativeHeadlines = {
 "AAPL": [
  "Apple removes the charging port and calls it courage. Customers disagree.",
  "The new iPhone alarm only works on Tuesdays."
 ],
 "MSFT": [
  "Windows update gets stuck at 99% for three days."
 ],
 "JPM": [
  "JPMorgan accidentally charges its CEO an overdraft fee."
 ],
 "GOOG": [
  "Google Maps sends an entire town to a cornfield."
 ],
 "DODGE": [
  "New Dodge model gets six miles per gallon. Downhill."
 ],
 "NFLX": [
  "Netflix cancels its most popular show right before the finale."
 ],
 "WMT": [
  "Walmart self-checkout machines demand assistance from each other."
 ],
 "GHOSTBUSTERS": [
  "Ghostbusters accidentally releases every ghost it has ever caught."
 ],
 "TSLA": [
  "Tesla releases a software update that makes the horn sound like a duck."
 ],
 "XOM": [
  "ExxonMobil drills for oil and finds an underground swimming pool instead."
 ],
 "LMT": [
  "Lockheed Martin unveils a prototype that costs twice its budget and still needs assembly."
 ],
 "AMZN": [
  "Amazon delivers 10,000 garden gnomes to the wrong warehouse."
 ],
 "DAL": [
  "Delta loses the luggage of an entire marching band."
 ],
 "DIS": [
  "Disney releases Rapunzel 2. Critics say the plot is a tangled mess.",
  "Disney announces a live-action remake of a movie that was already live-action."
 ],
 "BA": [
  "A Boeing test plane crashes during an uncrewed test flight. Regulators ground the model.",
  "Boeing delays a new aircraft after engineers discover the instruction manual is upside down."
 ],
 "NVDA": [
  "NVIDIA launches a graphics card that needs its own air conditioner."
 ],
 "INTC": [
  "Intel unveils a processor that is slower than its presentation laptop."
 ],
 "IBM": [
  "IBM spends six months teaching its AI how to open a PDF."
 ],
 "CSCO": [
  "Cisco loses its internet connection during a networking conference."
 ],
 "ORCL": [
  "Oracle announces a licensing fee for reading its licensing agreement."
 ],
 "ADBE": [
  "Adobe introduces a subscription to cancel your subscription."
 ],
 "PYPL": [
  "PayPal accidentally invoices itself for a billion dollars."
 ],
 "V": [
  "Visa cards stop working during the biggest shopping weekend of the year."
 ],
 "MA": [
  "Mastercard payment terminals reject cards for being too rectangular."
 ],
 "BAC": [
  "Bank of America introduces a fee for checking how many fees you paid."
 ],
 "KO": [
  "Coca-Cola launches toothpaste-flavored soda. Nobody asked for it."
 ],
 "PEP": [
  "Pepsi launches a new flavor called Room Temperature."
 ],
 "MCD": [
  "McDonalds replaces fries with boiled potatoes. Customers revolt."
 ],
 "NKE": [
  "Nike releases shoes with the laces sold separately."
 ],
 "HD": [
  "Home Depot sells flat-pack sheds with one screw missing from every box."
 ],
 "COST": [
  "Costco accidentally orders a lifetime supply of mayonnaise."
 ],
 "PFE": [
  "Pfizer delays a product launch after a paperwork mix-up."
 ],
 "JNJ": [
  "Johnson & Johnson recalls a shampoo batch that smells like onions."
 ],
 "META": [
  "Meta spends billions on virtual offices where nobody wants to work."
 ],
 "UBER": [
  "Uber introduces surge pricing for trips across the parking lot."
 ],
 "SP500": [
  "The market panics after investors discover that stocks can go down."
 ]
};
const funnyPositiveHeadlines = {
 "DIS": [
  "Disney releases Rapunzel 2: The Hair Awakens. Somehow it breaks box office records."
 ],
 "BA": [
  "Boeing completes a flawless test flight. Even the engineers applaud."
 ],
 "AAPL": [
  "Apple adds a feature people actually asked for. The new iPhone sells out."
 ],
 "MSFT": [
  "Windows update finishes on time for once. Customers celebrate."
 ],
 "NFLX": [
  "Netflix renews a popular show instead of cancelling it. Subscribers celebrate."
 ],
 "WMT": [
  "Walmart opens more checkout lanes. Shoppers call it a miracle."
 ],
 "NVDA": [
  "NVIDIA releases a graphics card that can finally run everything."
 ],
 "AMZN": [
  "Amazon delivers packages before customers remember ordering them."
 ],
 "KO": [
  "Coca-Cola brings back a discontinued flavor. Fans buy entire shelves."
 ],
 "MCD": [
  "McDonalds fixes its ice cream machines nationwide. Sales soar."
 ],
 "GHOSTBUSTERS": [
  "Ghostbusters wins a huge contract after a haunted hotel opens downtown."
 ]
};
for (const [ticker, options] of Object.entries(funnyPositiveHeadlines)) {
 headlines[ticker] = [...(headlines[ticker] || []), ...options];
}
function generateNews() {
 const pool = Object.values(companyData).filter(isAvailable);
 const news = [];
 const [min,max]=newsRange(pool.length);
 const count=Math.min(pool.length,min+Math.floor(Math.random()*(max-min+1)));
 for(let i=0;i<count;i++) {
   const c = pool.splice(Math.floor(Math.random()*pool.length),1)[0];
   const good = i===0 || c.currentPrice<=.01 || Math.random()<.65;
   const options = headlines[c.ticker] || [`${c.name} reports strong earnings.`, `${c.name} announces a successful new business deal.`];
   const badOptions = negativeHeadlines[c.ticker] || [`${c.name} reports disappointing earnings and cuts its outlook.`];
   const choices = good ? options : badOptions;
   const text = choices[Math.floor(Math.random()*choices.length)];
   news.push({ticker:c.ticker,text, direction:good?1:-1});
 }
 game.news=news;
}
const tutorialRates = [.02,.04,.07];
function quotaLength(){return 6;}
function quotaRate(){
 if(game.quotaPeriod < 3)return tutorialRates[game.quotaPeriod];
 return (.10 + .007/.03) * 1.03 ** (game.quotaPeriod-3) - .007/.03;
}
function quotaLabel(){return game.quotaPeriod < 3 ? `Tutorial quota ${game.quotaPeriod+1}/3` : "Six-month profit quota";}
function quota(){return Math.max(50,Math.ceil(game.quotaStartWorth*quotaRate()/10 - 1e-9)*10);}
function saveGame(){
 try {localStorage.setItem(SAVE_KEY,JSON.stringify({game,upgradeSummary:Upgrades.snapshot(game),stocks:companyData,netWorth:netWorth(),date:simDate(),quota:quota(),quotaRate:quotaRate(),quotaLength:quotaLength(),quotaLabel:quotaLabel(),companyOffers:eligibleCompanies().map(c=>({ticker:c.ticker,name:c.name,cost:companyPrice()}))}));} catch(e){console.warn("Save unavailable",e);}
}
function restoreGame(){
 try {
  const saved=JSON.parse(localStorage.getItem(SAVE_KEY));
  if(!saved || !saved.game || !Array.isArray(saved.game.news))return false;
  game=saved.game;
  Upgrades.init(game);
  if(!Number.isInteger(game.companyPurchases))game.companyPurchases=0;
  if(game.quotaVersion!==2){
   if(game.completedMonths===0 && !game.pendingChoice){
    game.quotaPeriod=0;game.quotaMonths=0;game.quotaProfit=0;game.quotaStartWorth=saved.netWorth;
   }else if(Number.isInteger(game.quotaPeriod)){
    game.quotaPeriod+=3; // Keep an existing six-month period intact.
   }else{
    game.quotaPeriod=3;game.quotaMonths=0;game.quotaProfit=0;game.quotaStartWorth=saved.netWorth;
   }
   game.quotaVersion=2;
  }
  for(const t of Object.keys(companyData))Object.assign(companyData[t],saved.stocks[t]);
  $("eventLog").replaceChildren();
  for(const entry of (game.log||[])){const p=document.createElement("p");p.textContent=entry;$("eventLog").append(p);}
  if(!Array.isArray(game.unlockedTickers)){
   // Keep previously purchased shares tradable when upgrading an old save.
   game.unlockedTickers=Object.keys(game.holdings).filter(t=>game.holdings[t]>0);
   updateUnlocks();
   if(!game.ended&&!game.pendingChoice)generateNews();
  }
  if(game.ended)notice(game.endMessage||"Game over. Restart to play again.");
  if(game.pendingChoice){game.pendingChoice=false;personalEvent(game.choiceRoll,true);}
  updateUI();return true;
 }catch(e){console.warn("Could not restore save",e);return false;}
}
function resetState() {
  game={turn:1,completedMonths:0,year:START_YEAR,month:START_MONTH,cash:STARTING_CASH,
    holdings:Object.fromEntries(Object.keys(companyData).map(t=>[t,0])),
    portfolio:Object.fromEntries(Object.keys(investments).map(k=>[k,0])),
    realEstateLots:[],marketMood:"neutral",ended:false,pendingChoice:false,carBroken:false,quotaStartWorth:STARTING_CASH,quotaPeriod:0,quotaVersion:2,quotaMonths:0,quotaProfit:0,lastProfit:null,log:[],news:[]};
  Object.values(companyData).forEach(c=>{c.currentPrice=c.deathYear&&c.deathYear<=START_YEAR?0:100;c.prices={"2000-01":c.currentPrice};c.events={};});
 Upgrades.init(game);game.companyPurchases=0;game.unlockedTickers=[];updateUnlocks();generateNews();
}
const simKey=()=>`${game.year}-${String(game.month).padStart(2,"0")}`;
const simDate=()=>new Date(Date.UTC(game.year,game.month-1,1)).toLocaleString("en-US",{month:"long",year:"numeric",timeZone:"UTC"});
const isAvailable=c=>game.unlockedTickers.includes(c.ticker) && !c.deathYear && c.currentPrice>0;
const ownedStockValue=()=>Object.entries(game.holdings).reduce((sum,[t,shares])=>sum+shares*companyData[t].currentPrice,0);
const portfolioValue=()=>Object.values(game.portfolio).reduce((a,b)=>a+b,0)+ownedStockValue();
const netWorth=()=>game.cash+portfolioValue();
function logEvent(msg){const p=document.createElement("p");p.textContent=`${simDate()}: ${msg}`;game.log.unshift(p.textContent);game.log=game.log.slice(0,100);$("eventLog").prepend(p);while($("eventLog").children.length>100)$("eventLog").lastElementChild.remove();}
function notice(msg){$("notice").textContent=msg;$("notice").classList.remove("hidden");}
function clearNotice(){$("notice").classList.add("hidden");}
function updateUI(){
 const u=Upgrades.init(game), limit=Upgrades.limit(game);
 $("tradeStatus").textContent=u.job?`Job: ${money(Upgrades.salary(game))}/month · Transactions: ${u.trades}/${limit}`:"Transactions: unlimited";
 for(const [key,inv] of Object.entries(investments)){const card=document.querySelector(`[data-key="${key}"]`);if(card){card.querySelector(".effective-return").textContent=`Base return: ${(inv.baseReturn*Upgrades.rate(game,key)*100).toFixed(2)}% / month`;card.querySelector(".effective-vol").textContent=`Volatility: ±${(inv.volatility*Upgrades.vol(game,key)*100).toFixed(2)}%`;}}
 $("companyCount").textContent=`${unlockedStocks().length} companies available. ${unlockedStocks().length<unlockOrder.length?`Next offers in ${6-game.completedMonths%6} month(s).`:"All companies unlocked."}`;
 $("quota").textContent=money(quota())+` (${(quotaRate()*100).toFixed(2)}%)`;
 $("quotaProgress").textContent=money(game.quotaProfit);
 $("quotaMonths").textContent=String(Math.max(0,quotaLength()-game.quotaMonths));
 $("quotaLabel").textContent=quotaLabel();
 $("quotaHelp").textContent=game.quotaPeriod<3?"You have six months to meet each tutorial quota. After three tutorial periods, the regular quotas start at 10%.":"You have six months to meet Ethan’s quota. Each new rate is the previous rate times 1.03 plus 0.7 percentage points. Personal events do not count. Miss the deadline and you die.";
 $("lastProfit").textContent=game.lastProfit===null?"Not settled yet":money(game.lastProfit);
 $("monthlyNews").replaceChildren();
 for(const item of game.news){const li=document.createElement("li");li.textContent=`${item.ticker}: ${item.text}`;$("monthlyNews").append(li);}
 saveGame();
 $("gameDate").textContent=simDate();$("turn").textContent=`${game.completedMonths+1}`;
 $("cash").textContent=money(game.cash);$("portfolioValue").textContent=money(portfolioValue());$("netWorth").textContent=money(netWorth());
 $("marketMood").textContent=`Market mood: ${game.marketMood[0].toUpperCase()+game.marketMood.slice(1)}`;
 for(const [key,val] of Object.entries(game.portfolio)){const el=$("alloc-"+key);if(el)el.textContent=money(val);}
 $("nextTurnBtn").disabled=game.ended||game.pendingChoice;
 document.querySelectorAll(".trade-control").forEach(el=>el.disabled=game.ended||game.pendingChoice);
 if(!$("stocksPanel").classList.contains("hidden"))renderStocksList();
 renderCompanyShop();
}

function finishGame(message){game.endMessage=message;game.ended=true;game.pendingChoice=false;$("choicePanel").classList.add("hidden");notice(message);logEvent(message);updateUI();if(message.startsWith("GAME OVER")){window.dispatchEvent(new Event("investment-game-over"));}}
function checkBankruptcy(){if(netWorth()<=.005){game.cash=0;finishGame("GAME OVER — You have no remaining cash or investments.");return true;}return false;}
function validAmount(raw){const value=Number(raw);return Number.isFinite(value)&&value>0?Math.round(value*100)/100:0;}
function tradeAllowed(){if(Upgrades.init(game).trades>=Upgrades.limit(game)){notice("Monthly transaction limit reached.");return false;}return true;}
function recordTrade(){Upgrades.init(game).trades++;}
function invest(key,amt){
 if(game.ended||game.pendingChoice||!tradeAllowed())return;
 if(!investments[key]||amt<=0){notice("Enter a positive dollar amount.");return;}
 if(amt>game.cash+.001){notice("Not enough cash to make this investment.");return;}
 game.cash=clampMoney(game.cash-amt);game.portfolio[key]+=amt;
 if(key==="realEstate")game.realEstateLots.push({value:amt,unlockAfter:game.completedMonths+5});
 recordTrade();logEvent(`Invested ${money(amt)} in ${investments[key].name}.`);clearNotice();updateUI();
}
function sell(key,amt){
 if(game.ended||game.pendingChoice||!tradeAllowed())return;
 if(!investments[key]||amt<=0){notice("Enter a positive dollar amount.");return;}
 if(amt>game.portfolio[key]+.001){notice("You cannot sell more than you own.");return;}
 if(key==="realEstate"){
   if(game.realEstateLots.filter(l=>game.completedMonths>=l.unlockAfter).reduce((sum,l)=>sum+l.value,0)+.001<amt){notice("Not enough unlocked real estate.");return;}
   let remaining=amt;
   for(const lot of game.realEstateLots){if(game.completedMonths<lot.unlockAfter)continue;const taken=Math.min(lot.value,remaining);lot.value-=taken;remaining-=taken;if(remaining<=.001)break;}
   if(remaining>.001){notice("Not enough unlocked real estate. Each purchase is locked for five months.");return;}
   game.realEstateLots=game.realEstateLots.filter(l=>l.value>.001);
 }
 game.portfolio[key]=clampMoney(game.portfolio[key]-amt);game.cash=clampMoney(game.cash+amt);
 recordTrade();logEvent(`Sold ${money(amt)} of ${investments[key].name}.`);clearNotice();updateUI();
}
function buyStock(ticker,amount){
 if(game.ended||game.pendingChoice||!tradeAllowed())return;
 const c=companyData[ticker];if(!c||!isAvailable(c)){notice("That stock is not unlocked yet.");return;}
 if(!amount||amount>game.cash+.001){notice("Enter a valid amount no greater than your available cash.");return;}
 const shares=roundShares(amount/c.currentPrice);
 if(shares<=0){notice("Amount too small to purchase shares.");return;}
 game.cash=clampMoney(game.cash-amount);game.holdings[ticker]+=shares;
 recordTrade();logEvent(`Bought ${shares.toFixed(4)} shares of ${ticker} for ${money(amount)}.`);clearNotice();updateUI();
}
function sellStock(ticker,amount){
 if(game.ended||game.pendingChoice||!tradeAllowed())return;
 const c=companyData[ticker];const total=game.holdings[ticker]*c.currentPrice;
 if(!amount||!c.currentPrice||amount>total+.01){notice("You cannot sell more stock than you own.");return;}
 const shares=amount>=total-.01?game.holdings[ticker]:Math.min(game.holdings[ticker],roundShares(amount/c.currentPrice));
 game.holdings[ticker]=roundShares(game.holdings[ticker]-shares);game.cash=clampMoney(game.cash+shares*c.currentPrice);
 recordTrade();logEvent(`Sold ${shares.toFixed(4)} shares of ${ticker} for ${money(shares*c.currentPrice)}.`);clearNotice();updateUI();
}
function liquidateForExpense(amount){
 // Emergency expenses sell stock shares first, then funds, then locked real estate as a last resort.
 let need=Math.max(0,amount-game.cash);
 for(const [ticker,shares] of Object.entries(game.holdings)){
   if(need<=.001)break;const c=companyData[ticker];if(!shares||!c.currentPrice)continue;
   const saleShares=Math.min(shares,need/c.currentPrice+1e-7);
   const proceeds=saleShares*c.currentPrice;
   game.holdings[ticker]=roundShares(shares-saleShares);game.cash+=proceeds;need=Math.max(0,amount-game.cash);
   logEvent(`Emergency liquidation: sold ${ticker} for ${money(proceeds)}.`);
 }
 for(const key of ["indexFund","gold","savings","crypto","jewelry","realEstate"]){
   if(need<=.001)break;const taken=Math.min(game.portfolio[key],need);
   if(taken<=0)continue;game.portfolio[key]-=taken;game.cash+=taken;need=Math.max(0,amount-game.cash);
   if(key==="realEstate"){
     let rem=taken;for(const lot of game.realEstateLots){const n=Math.min(rem,lot.value);lot.value-=n;rem-=n;if(rem<=.001)break;}
     game.realEstateLots=game.realEstateLots.filter(l=>l.value>.001);
   }
   logEvent(`Emergency liquidation: sold ${money(taken)} of ${investments[key].name}${key==="realEstate"?" (lock waived)":""}.`);
 }
 if(game.cash+.001<amount){game.cash=0;finishGame(`GAME OVER — Could not pay an emergency expense of ${money(amount)}.`);return false;}
 game.cash=clampMoney(game.cash-amount);return true;
}
function decideMood(){
 const r=Math.random();game.marketMood=r<.10?"panic":r<.30?"bearish":r<.70?"neutral":r<.90?"bullish":"euphoria";
 return {panic:-.15,bearish:-.05,neutral:0,bullish:.05,euphoria:.12}[game.marketMood];
}
const randomSwing=v=>(Math.random()*2-1)*v;
function advanceCalendar(){game.month++;if(game.month>12){game.month=1;game.year++;}}
function applyMarketMonth(){
 const trend=decideMood(),indexChange=trend+randomSwing(.035);
 for(const [key,inv] of Object.entries(investments)){
   const value=game.portfolio[key];if(!value)continue;
   let rate=inv.baseReturn*Upgrades.rate(game,key)+randomSwing(inv.volatility*Upgrades.vol(game,key));
   if(key==="indexFund")rate+=indexChange;
   if(key==="gold")rate-=indexChange*.65;
   if(key==="jewelry")rate-=indexChange*.2;
   if(key==="crypto"&&Math.random()<inv.crashChance){rate=-.5;logEvent("Crypto crash: -50% this month!");}
   game.portfolio[key]=clampMoney(value*Math.max(0,1+rate));
 }
 // Keep individual real-estate purchase locks proportional as property values move.
 const lotTotal=game.realEstateLots.reduce((a,l)=>a+l.value,0);
 if(lotTotal>0){const scale=game.portfolio.realEstate/lotTotal;for(const lot of game.realEstateLots)lot.value*=scale;}
 for(const c of Object.values(companyData)){
   if(!isAvailable(c))continue;
   // Stocks first listed after 2000 enter at a fictional $100.
   if(c.currentPrice<=0)c.currentPrice=100;
   let priceTrend=c.ticker==="SP500"?trend+(indexChange-trend)*Upgrades.stockVol(game):trend+randomSwing(c.volatility*Upgrades.stockVol(game));
   const news=game.news.find(n=>n.ticker===c.ticker);
   if(news)priceTrend=news.direction*(.06+Math.random()*.08);
   if(priceTrend>0)priceTrend*=Upgrades.stockGain(game);
   const oldPrice=c.currentPrice;
   c.currentPrice=Math.max(.01,Math.round(oldPrice*Math.max(.05,1+priceTrend)*100)/100);
   if(news){c.currentPrice=news.direction>0?Math.max(oldPrice+.01,c.currentPrice):Math.max(.01,Math.min(oldPrice-.01,c.currentPrice));c.currentPrice=clampMoney(c.currentPrice);c.events[simKey()]=news.text;logEvent(`${c.ticker} moved ${((c.currentPrice/oldPrice-1)*100).toFixed(1)}% after last month's news.`);}
 }
 for(const c of Object.values(companyData))if(isAvailable(c))c.prices[simKey()]=c.currentPrice;
 logEvent(`Market moved (${game.marketMood}). Stock and investment values updated.`);
}
function showChoice(title,text,choices){
 game.pendingChoice=true;$("choiceTitle").textContent=title;$("choiceText").textContent=text;
 const buttons=$("choiceButtons");buttons.replaceChildren();
 for(const choice of choices){const btn=document.createElement("button");btn.className=`btn ${choice.style||"primary"}`;btn.textContent=choice.label;
 btn.addEventListener("click",()=>{if(!game.pendingChoice)return;game.pendingChoice=false;$("choicePanel").classList.add("hidden");choice.action();if(!game.ended&&!checkBankruptcy())finishMonth();updateUI();});buttons.append(btn);}
 $("choicePanel").classList.remove("hidden");updateUI();
}
function personalEvent(r=Math.random(), restoring=false){
 game.choiceRoll=r;
 if(r<.05){
   const cost=clampMoney(2000*Math.pow(1.03,game.year-2000));game.carBroken=true;
   if(!restoring)logEvent(`Car crash! Repairs cost ${money(cost)} (3% annual inflation since 2000).`);
   showChoice("Car crash!",`Your car is unusable until repaired. Pay ${money(cost)}. If necessary, investments will be sold automatically.`,[
     {label:`Repair car · ${money(cost)}`,action:()=>{if(liquidateForExpense(cost)){game.carBroken=false;logEvent("Your car has been repaired.");}}}
   ]);
 }else if(r<.15){game.cash+=1000;logEvent("A generous friend gave you $1,000!");}
 else if(r<.35){logEvent("You slipped on a banana peel. Medical costs: $500.");liquidateForExpense(500);}
 else if(r<.55){game.cash+=200;logEvent("A friend gave you $200!");}
 else if(r<.60){
   if(!restoring)logEvent("You were offered a $100 scratch-off ticket.");
   showChoice("Scratch-off lottery", "Pay $100 for a 50% chance to win $2,000, or decline. Investments can be sold to cover the ticket.",[
     {label:"Buy ticket · $100",action:()=>{if(!liquidateForExpense(100))return;if(Math.random()<.5){logEvent("Scratch-off: no prize.");}else{game.cash+=2000;logEvent("Scratch-off WIN! You received $2,000.");}}},
     {label:"No thanks",style:"secondary",action:()=>logEvent("You declined the scratch-off ticket.")}
   ]);
 }else if(r<.90){const q=investingQuotes[Math.floor(Math.random()*investingQuotes.length)];logEvent(`Found investing advice: “${q.quote}” — ${q.by}`);}
 else if(r<.99){logEvent("You broke your computer. Repair/replacement costs $1,500.");liquidateForExpense(1500);}
 else if(r<.999){game.cash+=100000;logEvent("LOTTERY WIN! You received $100,000!");}
 else{game.cash+=100000000;logEvent("JACKPOT!!! You won $100,000,000!");}
}
function finishMonth(){
 if(game.ended)return;

 if(game.quotaMonths===quotaLength()){
  game.quotaPeriod++;
  if(game.quotaPeriod===3)logEvent("Tutorial complete! Your first regular six-month quota is 10%.");
  game.quotaMonths=0;
  game.quotaProfit=0;
  game.quotaStartWorth=netWorth();
   logEvent(`Ethan: Your next six-month quota is ${money(quota())}.`);
 }
 updateUnlocks();generateNews();updateUI();
}
function nextTurn(){
 if(game.ended||game.pendingChoice)return;
 clearNotice();const target=quota();const before=netWorth();game.completedMonths++;
 advanceCalendar();applyMarketMonth();
 const pay=Upgrades.salary(game);if(pay){game.cash=clampMoney(game.cash+pay);logEvent(`Job income: ${money(pay)}.`);}Upgrades.init(game).trades=0;
 game.lastProfit=clampMoney(netWorth())-clampMoney(before);
 game.quotaMonths++;
 game.quotaProfit+=game.lastProfit;
 if(game.quotaMonths===quotaLength()){
  if(game.quotaProfit+.005<target){finishGame(`GAME OVER — Ethan's ${quotaLabel().toLowerCase()} was ${money(target)}, but you earned ${money(game.quotaProfit)}. You died.`);return;}
  logEvent(`${quotaLabel()} met: ${money(game.quotaProfit)} profit (target ${money(target)}).`);
 }
 personalEvent();
 if(!game.ended&&!game.pendingChoice&&!checkBankruptcy())finishMonth();
 updateUI();
}
function renderInvestments(){
 const list=$("investmentList");list.replaceChildren();
 for(const [key,inv] of Object.entries(investments)){
 const card=document.createElement("article");card.className="investment-card";card.dataset.key=key;
 card.innerHTML=`<h3>${inv.name}</h3><p class="risk ${inv.risk.toLowerCase().replaceAll(" ","-")}">Risk: ${inv.risk}</p><p class="effective-return">Base return: ${(inv.baseReturn*100).toFixed(0)}% / month</p><p class="effective-vol">Volatility: ±${(inv.volatility*100).toFixed(0)}%</p><p>${inv.special}</p><div class="allocation">Allocated: <strong id="alloc-${key}">$0.00</strong></div><div class="controls"><input class="trade-control" type="number" min="0.01" step="0.01" placeholder="Amount in dollars" aria-label="${inv.name} amount"><button class="btn invest trade-control">Invest</button><button class="btn sell trade-control">Sell</button></div>`;
 const input=card.querySelector("input");card.querySelector(".invest").addEventListener("click",()=>invest(key,validAmount(input.value)));
 card.querySelector(".sell").addEventListener("click",()=>sell(key,validAmount(input.value)));
 list.appendChild(card);
 }
}
function renderStocksList(){
 const query=$("stockSearch").value.trim().toLowerCase(),sector=$("stockFilter").value;
 const list=$("stocksList");list.replaceChildren();
 for(const c of unlockedStocks()){
  if(sector!=="all"&&c.sector!==sector)continue;
  if(!`${c.name} ${c.ticker}`.toLowerCase().includes(query))continue;
  const available=isAvailable(c),value=game.holdings[c.ticker]*c.currentPrice;
  const card=document.createElement("article");card.className="stock-item";
  const status="Tradable";
  card.innerHTML=`<h3></h3><p></p><div class="stock-price"></div><small></small><div class="stock-trade"><input class="trade-control" type="number" min="0.01" step="0.01" placeholder="Amount in dollars" aria-label="Trade amount for ${c.ticker}"><button class="btn invest trade-control">Buy</button><button class="btn sell trade-control">Sell</button></div>`;
  card.querySelector("h3").textContent=`${c.ticker} — ${c.name}`;
  card.querySelector("p").textContent=`${c.sector} · Monthly volatility ±${((c.ticker==="SP500"?.035:c.volatility)*Upgrades.stockVol(game)*100).toFixed(2)}% · ${status}`;
  card.querySelector(".stock-price").textContent=available?money(c.currentPrice):"Not tradable";
  card.querySelector("small").textContent=`Owned: ${game.holdings[c.ticker].toFixed(4)} shares (${money(value)})`;
  const input=card.querySelector("input"),buy=card.querySelector(".invest"),sell=card.querySelector(".sell");
  buy.disabled=!available||game.ended||game.pendingChoice;
  sell.disabled=!available||value<=0||game.ended||game.pendingChoice;
  input.disabled=game.ended||game.pendingChoice;
  buy.addEventListener("click",()=>buyStock(c.ticker,validAmount(input.value)));
  sell.addEventListener("click",()=>sellStock(c.ticker,validAmount(input.value)));
  list.appendChild(card);
 }
 if(!list.childElementCount){const p=document.createElement("p");p.textContent="No stocks match your search.";list.append(p);}
}
function restart(){localStorage.removeItem(SAVE_KEY);localStorage.removeItem("investment-game-credits-seen");document.querySelector(".game-over-screen")?.remove();resetState();$("eventLog").replaceChildren();logEvent("Welcome! You have $10,000. Advance one month at a time.");
 logEvent(`Ethan: Your first six-month quota is ${money(quota())}.`);
 $("stocksPanel").classList.add("hidden");$("choicePanel").classList.add("hidden");clearNotice();updateUI();}
function initialize(){
 renderInvestments();const sectorSelect=$("stockFilter");
 for(const sector of [...new Set(Object.values(companyData).map(c=>c.sector))].sort()){
  const option=document.createElement("option");option.value=sector;option.textContent=sector;sectorSelect.append(option);
 }
 $("nextTurnBtn").addEventListener("click",nextTurn);
 $("openStocksBtn").addEventListener("click",()=>{$("stocksPanel").classList.remove("hidden");renderStocksList();});
 $("closeStocksBtn").addEventListener("click",()=>$("stocksPanel").classList.add("hidden"));
 $("stockSearch").addEventListener("input",renderStocksList);
 $("stockFilter").addEventListener("change",renderStocksList);
 $("restartBtn").addEventListener("click",()=>{if(confirm("Restart the game and erase all progress?"))restart();});
 if(!restoreGame())restart();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initialize);else initialize();
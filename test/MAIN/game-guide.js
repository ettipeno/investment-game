(() => {
 const KEY='investment-game-guide-v2', SAVE='investment-game-v1';
 const page=location.pathname; const home=page==='/'||page==='/home.html';
 const ai=page.includes('/AI/'), messages=page.includes('/DIALOUGE/'), stocks=page.includes('/GRAPH/'), invest=page.includes('/PUBLIC/');
 const getSave=()=>{try{return JSON.parse(localStorage.getItem(SAVE))}catch{return null}};
 const money=n=>Number(n||0).toLocaleString('en-US',{style:'currency',currency:'USD'});
 const style=document.createElement('style');style.textContent=`.guide-focus{outline:4px solid #fbbf24!important;outline-offset:4px;box-shadow:0 0 16px #fbbf24!important}.guide-tip{position:fixed;bottom:16px;right:16px;z-index:2147483646;width:min(340px,calc(100vw - 32px));box-sizing:border-box;background:#172033;color:white;border:2px solid #fbbf24;border-radius:12px;padding:16px;font:15px/1.5 Arial;box-shadow:0 8px 30px #0007;text-align:left}.guide-tip button,.game-over-screen button{padding:9px 14px;border:0;border-radius:6px;margin:6px;background:#fbbf24;color:#111;cursor:pointer}.shared-log{background:#202938;color:white;border:1px solid #52617b;border-radius:12px;padding:16px;max-height:65vh;overflow:auto;text-align:left}.shared-log h2{font-size:20px}.shared-log p{font-size:14px;line-height:1.5}.game-over-screen{position:fixed;inset:0;z-index:2147483647;background:#101522;display:grid;place-content:center;text-align:center;padding:24px;color:white;font:18px/1.5 Arial}.game-over-screen h1{color:#ff6262;font-size:56px}.stats-grid{display:flex;flex-wrap:wrap;gap:12px;margin:15px 0}.stats-grid span{background:#202938;color:white;padding:12px;border-radius:8px}`;document.head.append(style);
 const el=(tag,text,parent)=>{const e=document.createElement(tag);e.textContent=text;if(parent)parent.append(e);return e};
 function logPanel(parent){parent.classList.add('shared-log');parent.replaceChildren();const s=getSave();el('h2','Monthly stock news',parent);if(!s){el('p','Start a game in Investments to see live news and logs.',parent);return}for(const n of s.game.news||[])el('p',`${n.ticker}: ${n.text}`,parent);el('h2','Events & Log',parent);for(const l of s.game.log||[])el('p',l,parent);el('h2','Previous stock news',parent);const history=[];for(const c of Object.values(s.stocks||{}))for(const [date,text] of Object.entries(c.events||{}))history.push({date,text,ticker:c.ticker});history.sort((a,b)=>b.date.localeCompare(a.date));for(const h of history.slice(0,100))el('p',`${h.date} · ${h.ticker}: ${h.text}`,parent);}
 if(messages){const panel=el('aside','',document.body);panel.id='message-log';document.body.style.flexWrap='wrap';document.body.style.gap='24px';document.body.style.height='auto';document.body.style.minHeight='100vh';panel.style.width='min(380px,90vw)';logPanel(panel);}
 if(stocks){const s=getSave(),panel=document.querySelector('#game-stats');panel.classList.add('stats-grid');if(s){const g=s.game;for(const [k,v] of Object.entries({'Net worth':money(s.netWorth),'Cash':money(g.cash),'Investments':money(s.netWorth-g.cash),'Current quota':money(s.quota),'Quota profit':money(g.quotaProfit),'Remaining profit':money(Math.max(0,s.quota-g.quotaProfit)),'Months remaining':Math.max(0,(s.quotaLength||6)-g.quotaMonths)}))el('span',`${k}: ${v}`,panel);}else el('span','Start a game in Investments to see your financial statistics.',panel);logPanel(document.querySelector('#stock-news-log'));}
 function gameOver(){const s=getSave();if(!s?.game?.ended||document.querySelector('.game-over-screen'))return;const panel=el('section','',document.body);panel.className='game-over-screen';panel.setAttribute('role','alertdialog');el('h1','GAME OVER',panel);el('p',s.game.endMessage||'Your game has ended.',panel);el('p',`Months survived: ${s.game.completedMonths} · Final net worth: ${money(s.netWorth)}`,panel);const restart=el('button','Play again',panel);restart.onclick=()=>{localStorage.removeItem(SAVE);location.href='/PUBLIC/index.html'};const back=el('button','Main menu',panel);back.onclick=()=>location.href='/home.html';}
 if(invest){window.addEventListener('investment-game-over',gameOver);gameOver();}
 const steps=[
 [ 'home','#menu-ai','Open your AI Assistant. Click this menu item to begin.','click'],
 [ 'ai','#prompt','Ask the assistant a question about the game. Type a question and press Send.','ask'],
 [ 'ai','.back-button','Return to the main menu.','click'],
 [ 'home','#menu-messages','Open Messages to meet Ethan.','click'],
 [ 'messages','.dialogue-box','Read Ethan’s messages. Use Next to see more dialogue.','next'],
 [ 'messages','#message-log','Read the monthly stock news and logs. These headlines determine the direction of affected stocks next month. Always check them before trading or advancing.','next'],
 [ 'messages','.back-button','Return to the main menu.','click'],
 [ 'home','#menu-stocks','Open Stock Changes.','click'],
 [ 'stocks','#game-stats','This is where your net worth, cash, quota and profit are displayed once you start investing.','next'],
 [ 'stocks','#stockList','Select stocks here to inspect their price history after starting a game.','next'],
 [ 'stocks','#stock-news-log','Read the same stock headlines and past events here. Compare them with price changes.','next'],
 [ 'stocks','.back-button','Return to the main menu.','click'],
 [ 'home','#menu-invest','Open Investments.','click'],
 [ 'invest','#investmentList','These are general investments. Compare returns, risk, and restrictions before investing.','next'],
 [ 'invest','#monthlyNews','Important: check the stock headlines before every month. Positive news causes a rise; negative news causes a fall.','next'],
 [ 'invest','#eventLog','Important: read the logs. They explain market movements, personal events, and Ethan’s requirements.','next'],
 [ 'invest','#openStocksBtn','Click Browse Stocks to inspect individual companies.','click'],
 [ 'invest','#stocksList','Individual stocks are especially important. Read company news and compare it with your holdings before buying or selling.','next'],
 [ 'invest','#closeStocksBtn','Close the stock list.','click'],
 [ 'invest','.quota-box',"There is a semi-annual quota based on the user's net worth which constantly grows.",'next'],
 [ 'invest','#nextTurnBtn','When you are ready, advance one month. Remember to check news and logs first.','finish']
 ];
 const here=home?'home':ai?'ai':messages?'messages':stocks?'stocks':invest?'invest':'';
 let tip,focus,cleanup=()=>{};let i=Number(localStorage.getItem(KEY)||0);
 function advance(){localStorage.setItem(KEY,String(++i));show();}
 function show(){cleanup();tip?.remove();focus?.classList.remove('guide-focus');if(i>=steps.length||document.querySelector('.game-over-screen'))return;const [where,selector,text,action]=steps[i];if(where!==here)return;focus=document.querySelector(selector);if(!focus)return;focus.classList.add('guide-focus');focus.scrollIntoView({block:'center',behavior:'smooth'});tip=el('section','',document.body);tip.className='guide-tip';el('strong',`Tutorial ${i+1}/${steps.length}`,tip);el('p',text,tip);const skip=el('button','Skip tutorial',tip);skip.onclick=()=>{i=steps.length;localStorage.setItem(KEY,String(i));show()};if(action==='next'||action==='finish'){const next=el('button',action==='finish'?'Finish tutorial':'Continue',tip);next.onclick=advance;}else{const target=action==='ask'?document.querySelector('button[onclick="askAI()"]'):focus;const fn=()=>{if(action==='ask'&&!document.querySelector('#prompt').value.trim())return;localStorage.setItem(KEY,String(++i));setTimeout(show,0);};target.addEventListener('click',fn);cleanup=()=>target.removeEventListener('click',fn);}}
 document.querySelector('#replay-guide')?.addEventListener('click',()=>{i=0;localStorage.setItem(KEY,'0');show()});show();
 //mate u forgot the gebid
 document.getElementById("replay-guide").addEventListener("click", () => {
        advance(); // Reset the tutorial progress
        show(); // Show the first step of the tutorial
    });
})();
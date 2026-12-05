window.addEventListener("DOMContentLoaded", () => {
    let save;
    try { save = JSON.parse(localStorage.getItem("investment-game-v1")); } catch {}
    if (!save) {
        document.getElementById("selectedStock").textContent = "Start a game in Invest first.";
        return;
    }
    document.getElementById("currentDate").textContent = save.date;
    const list = document.getElementById("stockList");
    if (typeof Chart === "undefined") {
        document.getElementById("selectedStock").textContent = "Chart library could not load.";
        return;
    }
    const chart = new Chart(document.getElementById("stockChart"), {
        type:"line", data:{labels:[], datasets:[{label:"Price",data:[],borderColor:"#2763a0",tension:0.1}]},
        options:{responsive:true, maintainAspectRatio:false}
    });
    function show(stock) {
        document.getElementById("selectedStock").textContent = `${stock.name} (${stock.ticker})`;
        const entries = Object.entries(stock.prices).filter(([date,price])=>price!==null).sort();
        chart.data.labels = entries.map(e=>e[0]);
        chart.data.datasets[0].data = entries.map(e=>e[1]);
        chart.data.datasets[0].label = stock.name;
        chart.update();
    }
    for (const stock of Object.values(save.stocks)) {
        if(stock.deathYear || !(save.game.unlockedTickers ? save.game.unlockedTickers.includes(stock.ticker) : stock.availableYear<=save.game.year)) continue;
        const button = document.createElement("button");
        button.className="btn btn-outline-primary mb-1 w-100";
        button.textContent=`${stock.ticker} — ${stock.name}`;
        button.onclick=()=>show(stock);
        list.append(button);
    }
    show(save.stocks.AAPL);
});
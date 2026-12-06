const achievements = [
    {
        name: "First Investment", 
        description: "Buy your first stock."
    },
    {
        name: "$100,000 Portfolio",
        description: "Reach a portfolio value of $100,000."
    },
    {
        name: "Millionaire",
        description: "Reach $1,000,000 net worth."
    },
    {
        name: "Market Expert",
        description: "Complete 50 successful trades."
    },
    {
        name: "Stock Master",
        description: "Own shares in 10 companies."
    },
    {
        name: "Financial Guru",
        description: "Achieve a net worth of $5,000,000."
    }
];

const lifeTimeStats = {
    totalTrades: 0,
    successfulTrades: 0,
    netWorth: 0
};

//hmmm
function updateAchievements() {
    const achievementProgress = document.getElementById("achievementProgress");

    if (!achievementProgress || !achievements || achievements.length === 0) {
        return;
    }

    const unlockedAchievements = achievements.filter(
        achievement => achievement.unlocked
    );

    const progressPercentage =
        (unlockedAchievements.length / achievements.length) * 100;

    achievementProgress.style.width = progressPercentage + "%";
    achievementProgress.textContent = Math.round(progressPercentage) + "%";
}

function updateLifeTimeStats() {
    const totalTradesElement = document.getElementById("totalTrades");
    const successfulTradesElement = document.getElementById("successfulTrades");
    const netWorthElement = document.getElementById("netWorth");

    if (!totalTradesElement || !successfulTradesElement || !netWorthElement) {
        return;
    }

    totalTradesElement.textContent = lifeTimeStats.totalTrades;
    successfulTradesElement.textContent = lifeTimeStats.successfulTrades;
    netWorthElement.textContent =
        "$" + lifeTimeStats.netWorth.toLocaleString();
}//credits here

document.getElementById("playVideoBtn").addEventListener("click", () => {
    const video = document.getElementById("endingVideo");

    video.style.display = "block";
    video.play();

    document.getElementById("playVideoBtn").style.display = "none";
});
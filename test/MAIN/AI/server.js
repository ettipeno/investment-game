import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { askAI } from "./ai.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(express.json());

// Serve only public game files, not server code or credentials.
const root = path.join(__dirname, "..");
for (const folder of ["PUBLIC", "GRAPH", "DIALOUGE", "ASSETS", "MUSIC", "NEWS", "SETTINGS", "UPGRADES"]) {
    app.use(`/${folder}`, express.static(path.join(root, folder), { dotfiles: "ignore" }));
}
app.get("/AI/index.html", (req, res) => res.sendFile(path.join(__dirname, "index.html")));
app.get(["/home.html", "/styles.css", "/back.css", "/game-guide.js", "/upgrades.js"], (req, res) => res.sendFile(path.join(root, req.path.slice(1))));

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "..", "home.html"));
});

app.post("/chat", async (req, res) => {
    try {
        const { prompt, state } = req.body;

        if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 8000) {
            return res.status(400).json({
                response: "No prompt provided."
            });
        }

        const response = await askAI(prompt, state);

        res.json({
            response
        });

    } catch (error) {
        console.error("AI request failed:", error.status, error.code, error.message);

        res.status(500).json({
            response: "AI request failed. Please try again or ask the game administrator to check the AI service."
        });
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
//do u need server acess?
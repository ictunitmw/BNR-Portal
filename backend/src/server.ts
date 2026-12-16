import express from "express";
import cors from "cors";
import dotenv from "dotenv";

dotenv.config();

const app = express();

app.use(
    cors({
        origin: true,
        credentials: true
    })
);

app.use(
    express.json({
        limit: "5mb"
    })
);

app.get("/api/health", (_req, res) => {
    res.json({
        status: "OK",
        system: "Manmunai West Business Registration System"
    });
});

const PORT = Number(process.env.PORT) || 5000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(
        `Server running on http://localhost:${PORT}`
    );
});
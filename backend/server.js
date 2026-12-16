require("dotenv").config();

const express = require("express");
const cors = require("cors");

const pool = require("./config/database");

const registrationRoutes =
    require("./routes/registrations");


const app = express();

const PORT =
    Number(process.env.PORT) || 5000;


// ============================================================
// MIDDLEWARE
// ============================================================

app.use(
    cors({
        origin: "https://brdsmw.netlify.app",
        credentials: true
    })
);

app.use(
    express.json({
        limit: "5mb"
    })
);


// ============================================================
// HOME
// ============================================================

app.get("/", (req, res) => {

    res.json({
        status: "OK",

        message:
            "Business Registration System Backend is running"
    });
});


// ============================================================
// HEALTH
// ============================================================

app.get(
    "/api/health",
    (req, res) => {

        res.json({

            status: "OK",

            system:
                "Manmunai West Business Registration System"
        });
    }
);


// ============================================================
// DATABASE TEST
// ============================================================

app.get(
    "/api/test-db",
    async (req, res) => {

        try {

            const result =
                await pool.query(
                    "SELECT NOW() AS current_time"
                );

            res.json({

                status: "OK",

                database:
                    "PostgreSQL",

                message:
                    "Database connection successful",

                time:
                    result.rows[0]
                        .current_time
            });

        } catch (error) {

            console.error(
                "Database test failed:",
                error
            );

            res.status(500).json({

                status: "ERROR",

                database:
                    "PostgreSQL",

                message:
                    "Database connection failed",

                error:
                    error.message
            });
        }
    }
);


// ============================================================
// REGISTRATION ROUTES
// ============================================================

app.use(
    "/api/registrations",
    registrationRoutes
);


// ============================================================
// START SERVER
// ============================================================

app.listen(
    PORT,
    "0.0.0.0",
    () => {

        console.log(
            `Server running on http://localhost:${PORT}`
        );
    }
);
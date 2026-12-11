import express from "express";
import 'dotenv/config';

const app = express();
import mysql from "mysql2/promise";
let connection = null;

// necessary twilio
const DARKNESS_LIMIT = 300;
const now = Date.now();
const ALERT_COOLDOWN = 5 * 60 * 1000;
let lastAlertTime = 0;
let alertInProgress = false;

import {sendTextMessage} from './twilio.js';

async function query(sql, params) {
    //Singleton DB connection
    if (null === connection) {
        connection = await mysql.createConnection({
            host: "student-databases.cvode4s4cwrc.us-west-2.rds.amazonaws.com",
            user: "ZOEHARMANING", //same as username for DB connection
            password: "1BoBpUpbcc8ow9oYDBAfmi7qRAplXLb1qZZ", //Same as password for logging in
            database: 'ZOEHARMANING' //same as database name for DB connection
        });
    }

    const [results,] = await connection.execute(sql, params);
    return results;
}

app.use(express.json());

// app.post("/api/sensor", async (req, res) => {
//     console.log("Received body:", req.body);

//     if (!req.body || req.body.lightLevel === undefined) {
//         return res.status(400).json({
//             message: "Missing light data",
//             received: req.body
//         });
//     }

//     const light = Number(req.body.lightLevel);

//     if (!Number.isFinite(light)) {
//         return res.status(400).json({
//             message: "Invalid light data"
//         });
//     }

//     const sql = `
//         INSERT INTO arduino_input
//         (light)
//         VALUES (?)
//     `;
app.post("/api/sensor", async (req, res) => {
    console.log("Received body:", req.body);

    // Check that all three values exist
    if (
        !req.body ||
        req.body.lightLevel === undefined ||
        req.body.temperatureC === undefined ||
        req.body.humidity === undefined
    ) {
        return res.status(400).json({
            message: "Missing sensor data",
            received: req.body
        });
    }

    // Extract the individual values
    const light = Number(req.body.lightLevel);
    const temperature = Number(req.body.temperatureC);
    const humidity = Number(req.body.humidity);

    // Validate the readings
    if (
        !Number.isFinite(light) ||
        !Number.isFinite(temperature) ||
        !Number.isFinite(humidity)
    ) {
        return res.status(400).json({
            message: "Invalid sensor data"
        });
    }

    console.log("Light:", light);
    console.log("Temperature:", temperature);
    console.log("Humidity:", humidity);
    console.log("Values:", [light, temperature, humidity]);

    // Insert all three readings
    const sql = `
        INSERT INTO arduino_input
        (light, temp, humidity)
        VALUES (?, ?, ?)
    `;

    // twilio bit
    // if (
    //     light < DARKNESS_LIMIT &&
    //     !alertInProgress &&
    //     now - lastAlertTime >= ALERT_COOLDOWN
    // ) {
    //     alertInProgress = true;

    //     try {
    //         await sendTextMessage();
    //         lastAlertTime = Date.now();
    //     } catch (error) {
    //         console.error("SMS error:", error.message);
    //     } finally {
    //         alertInProgress = false;
    //     }
    // }

    // Back to reading sensor data
    try {
        await query(sql, [light, temperature, humidity]);

        res.json({
            message: "Sensor data received",
            light: light,
            temperature: temperature,
            humidity: humidity
        });

    } catch (error) {
        console.error("DATABASE ERROR:", error);

        res.status(500).json({
            message: "Database error"
        });
    }
});

// Pulls data from the table
app.get("/api/light-data", async (req, res) => {
    try {
        const sql = `
            SELECT light, timestamp
            FROM arduino_input
            ORDER BY timestamp ASC
        `;

        const rows = await query(sql);

        res.json(rows);

    } catch (error) {
        console.error("Error retrieving light data:", error);
        res.status(500).json({ message: "Could not retrieve light data" });
    }
});

app.listen(3000, () => {
    console.log("Server running on port 3000");
});
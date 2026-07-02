require("dotenv").config();
const axios = require("axios");

const LOG_API = process.env.LOG_API || "http://4.224.186.213/evaluation-service/logs";

async function Log(stack, level, packageName, message) {
    try {
        console.log("Sending request...");

        const response = await axios.post(
            LOG_API,
            {
                stack,
                level,
                package: packageName,
                message,
            },
            {
                headers: {
                    Authorization: `Bearer ${process.env.ACCESS_TOKEN}`,
                    "Content-Type": "application/json",
                },
            }
        );

        console.log("Response received");

        return response.data;
    } catch (error) {
        console.log("Inside catch");

        if (error.response) {
            console.log(error.response.data);
        } else {
            console.log(error.message);
        }
    }
}

module.exports = {
    Log,
};
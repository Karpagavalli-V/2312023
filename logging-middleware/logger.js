const axios = require("axios");

const getEnv = (key) => {
    if (typeof process !== "undefined" && process.env && process.env[key]) {
        return process.env[key];
    }
    if (typeof window !== "undefined" && window.__ENV__ && window.__ENV__[key]) {
        return window.__ENV__[key];
    }
    return null;
};

const LOG_API = getEnv("LOG_API") || "http://4.224.186.213/evaluation-service/logs";

async function Log(stack, level, packageName, message) {
    try {
        console.log("Sending request...");

        const token = getEnv("ACCESS_TOKEN") || (typeof localStorage !== "undefined" ? localStorage.getItem("ACCESS_TOKEN") : "");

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
                    Authorization: `Bearer ${token}`,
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
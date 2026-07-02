const express = require("express");
const { Log } = require("../../logging-middleware/logger");

const router = express.Router();
const notificationController = require("../controllers/notificationController");

// Log every incoming route request
router.use(async (req, res, next) => {
    await Log("backend", "info", "route", `${req.method} ${req.originalUrl}`);
    next();
});

router.get("/", notificationController.getAllNotifications);

module.exports = router;

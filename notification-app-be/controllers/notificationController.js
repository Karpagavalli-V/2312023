const notificationService = require("../services/notificationService");
const { Log } = require("../../logging-middleware/logger");

exports.getAllNotifications = async (req, res) => {
    try {
        await Log("backend", "info", "controller", "getAllNotifications called");

        const { page = 1, limit = 20, notification_type = "" } = req.query;

        const notifications = await notificationService.fetchNotifications(
            Number(page),
            Number(limit),
            notification_type
        );

        await Log("backend", "info", "controller", `Fetched ${notifications.length} items`);

        res.status(200).json({
            success: true,
            notifications
        });
    } catch (error) {
        const errMsg = String(error.message).slice(0, 40);
        await Log("backend", "error", "controller", errMsg);
        res.status(500).json({ success: false, message: error.message });
    }
};

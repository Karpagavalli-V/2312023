import axios from "axios";
import { Log } from "logging-middleware";

const API_URL = "http://localhost:5000";

export const fetchNotifications = async (page = 1, limit = 20, type = "") => {
    try {
        Log("frontend", "info", "api", "Fetching notifications");

        const params = { page, limit };
        if (type) params.notification_type = type;

        const response = await axios.get(`${API_URL}/notifications`, { params });
        return response.data;
    } catch (error) {
        Log("frontend", "error", "api", "Fetch notifications failed");
        throw error;
    }
};

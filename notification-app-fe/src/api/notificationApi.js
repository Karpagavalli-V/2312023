import axios from "axios";
import { Log } from "logging-middleware";

const API_URL = "http://4.224.186.213/evaluation-service";

export const fetchNotifications = async (page = 1, limit = 50, type = "") => {
    try {
        Log("frontend", "info", "api", `Calling GET /notifications?page=${page}&type=${type}`);
        
        const token = typeof window !== "undefined" && window.__ENV__ ? window.__ENV__.ACCESS_TOKEN : "";
        
        const response = await axios.get(`${API_URL}/notifications`, {
            headers: {
                Authorization: `Bearer ${token}`
            },
            params: {
                page,
                limit,
                notification_type: type
            }
        });
        return response.data;
    } catch (error) {
        Log("frontend", "error", "api", `Failed to fetch notifications: ${error.message}`);
        throw error;
    }
};

export const createNotification = async (title, message) => {
    try {
        Log("frontend", "info", "api", "Calling POST /notifications");
        const response = await axios.post(`${API_URL}/notifications`, { title, message });
        return response.data;
    } catch (error) {
        Log("frontend", "error", "api", `Failed to create notification: ${error.message}`);
        throw error;
    }
};

export const markNotificationAsRead = async (id) => {
    try {
        Log("frontend", "info", "api", `Calling PATCH /notifications/${id}/read`);
        const response = await axios.patch(`${API_URL}/notifications/${id}/read`);
        return response.data;
    } catch (error) {
        Log("frontend", "error", "api", `Failed to mark notification ${id} as read: ${error.message}`);
        throw error;
    }
};

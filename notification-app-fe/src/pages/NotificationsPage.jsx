import { useEffect, useState } from "react";
import { fetchNotifications } from "../api/notificationApi";
import { Log } from "logging-middleware";
import "./NotificationsPage.css";

const typePriority = {
    "Placement": 3,
    "Result": 2,
    "Event": 1
};

const sortNotifications = (notifications) => {
    return notifications.sort((a, b) => {
        // Sort by type priority
        const priorityA = typePriority[a.Type] || 0;
        const priorityB = typePriority[b.Type] || 0;
        
        if (priorityA !== priorityB) {
            return priorityB - priorityA; // Higher priority first
        }
        
        // Break ties with newest timestamp
        return new Date(b.Timestamp).getTime() - new Date(a.Timestamp).getTime();
    });
};

const NotificationsPage = () => {
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filterType, setFilterType] = useState("");
    const [readIds, setReadIds] = useState(new Set());
    const [page, setPage] = useState(1);

    useEffect(() => {
        Log("frontend", "info", "page", "Notifications page loaded");
        loadNotifications();
    }, [page, filterType]);

    const loadNotifications = async () => {
        setLoading(true);
        try {
            const result = await fetchNotifications(page, 20, filterType);
            if (result && result.notifications) {
                const sorted = sortNotifications(result.notifications);
                setNotifications(sorted);
            } else {
                setNotifications([]);
            }
        } catch (error) {
            Log("frontend", "error", "page", "Failed to load notifications");
        } finally {
            setLoading(false);
        }
    };

    const handleFilterChange = (e) => {
        Log("frontend", "info", "component", "Notification filter changed");
        setFilterType(e.target.value);
        setPage(1);
    };

    const handleMarkAsRead = (id) => {
        Log("frontend", "info", "component", `Notification ${id} read`);
        setReadIds(new Set([...readIds, id]));
    };

    const topNotifications = notifications.slice(0, 10); // Display Top N Priority Notifications

    return (
        <div className="notifications-page">
            <div className="controls">
                <h2>Priority Notifications</h2>
                
                <div className="filters">
                    <label>Filter by Type: </label>
                    <select value={filterType} onChange={handleFilterChange}>
                        <option value="">All</option>
                        <option value="Placement">Placement</option>
                        <option value="Result">Result</option>
                        <option value="Event">Event</option>
                    </select>
                </div>
            </div>

            {loading ? (
                <div className="loading">Loading notifications...</div>
            ) : (
                <>
                    <div className="notifications-list">
                        {topNotifications.length === 0 ? (
                            <p>No notifications found.</p>
                        ) : (
                            topNotifications.map(notification => {
                                const isRead = readIds.has(notification.ID);
                                return (
                                    <div key={notification.ID} className={`notification-card ${isRead ? 'read' : 'unread'}`}>
                                        <div className="notification-content">
                                            <span className={`badge badge-${notification.Type.toLowerCase()}`}>{notification.Type}</span>
                                            <h3>{notification.Message}</h3>
                                            <small>{new Date(notification.Timestamp).toLocaleString()}</small>
                                        </div>
                                        {!isRead && (
                                            <button onClick={() => handleMarkAsRead(notification.ID)}>Mark as Read</button>
                                        )}
                                        {isRead && <span className="read-status">Viewed</span>}
                                    </div>
                                );
                            })
                        )}
                    </div>
                    
                    <div className="pagination">
                        <button 
                            disabled={page === 1} 
                            onClick={() => {
                                Log("frontend", "info", "component", "Prev page clicked");
                                setPage(p => p - 1);
                            }}
                        >
                            Previous
                        </button>
                        <span>Page {page}</span>
                        <button 
                            onClick={() => {
                                Log("frontend", "info", "component", "Next page clicked");
                                setPage(p => p + 1);
                            }}
                        >
                            Next
                        </button>
                    </div>
                </>
            )}
        </div>
    );
};

export default NotificationsPage;

import { useEffect, useState } from "react";
import { fetchNotifications } from "../api/notificationApi";
import { Log } from "logging-middleware";
import "./NotificationsPage.css";

const PRIORITY = { Placement: 3, Result: 2, Event: 1 };

const sortByPriority = (items) => {
    return [...items].sort((a, b) => {
        const pa = PRIORITY[a.Type] || 0;
        const pb = PRIORITY[b.Type] || 0;
        if (pa !== pb) return pb - pa;
        return new Date(b.Timestamp) - new Date(a.Timestamp);
    });
};

const NotificationsPage = () => {
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [filterType, setFilterType] = useState("");
    const [readIds, setReadIds] = useState(() => {
        const saved = localStorage.getItem("readIds");
        return saved ? new Set(JSON.parse(saved)) : new Set();
    });
    const [page, setPage] = useState(1);
    const [showPriorityOnly, setShowPriorityOnly] = useState(false);

    useEffect(() => {
        Log("frontend", "info", "page", "Notification page loaded");
    }, []);

    useEffect(() => {
        loadNotifications();
    }, [page, filterType]);

    const loadNotifications = async () => {
        setLoading(true);
        setError(null);
        try {
            const result = await fetchNotifications(page, 20, filterType);
            if (result && result.notifications) {
                setNotifications(result.notifications);
            } else {
                setNotifications([]);
            }
        } catch (err) {
            Log("frontend", "error", "page", "Load failed");
            setError("Could not load notifications. Is the backend running?");
        } finally {
            setLoading(false);
        }
    };

    const handleFilterChange = (type) => {
        Log("frontend", "info", "component", "Filter changed");
        setFilterType(type === filterType ? "" : type);
        setPage(1);
    };

    const handleMarkAsRead = (id) => {
        Log("frontend", "info", "component", `Read ${id}`);
        const newSet = new Set([...readIds, id]);
        setReadIds(newSet);
        localStorage.setItem("readIds", JSON.stringify([...newSet]));
    };

    const handleTogglePriority = () => {
        Log("frontend", "info", "component", "Priority toggle");
        setShowPriorityOnly(!showPriorityOnly);
    };

    let displayList = showPriorityOnly
        ? sortByPriority(notifications).slice(0, 10)
        : notifications;

    const unreadCount = displayList.filter(n => !readIds.has(n.ID)).length;
    const readCount = displayList.filter(n => readIds.has(n.ID)).length;

    return (
        <div className="notifications-page">
            {/* Stats Bar */}
            <div className="stats-bar">
                <div className="stat">
                    <span className="stat-number">{displayList.length}</span>
                    <span className="stat-label">Total</span>
                </div>
                <div className="stat unread-stat">
                    <span className="stat-number">{unreadCount}</span>
                    <span className="stat-label">Unread</span>
                </div>
                <div className="stat read-stat">
                    <span className="stat-number">{readCount}</span>
                    <span className="stat-label">Viewed</span>
                </div>
            </div>

            {/* Controls */}
            <div className="controls">
                <div className="filter-group">
                    <span className="filter-label">Filter:</span>
                    {["Placement", "Result", "Event"].map(type => (
                        <button
                            key={type}
                            className={`filter-btn filter-${type.toLowerCase()} ${filterType === type ? "active" : ""}`}
                            onClick={() => handleFilterChange(type)}
                        >
                            {type}
                        </button>
                    ))}
                    {filterType && (
                        <button className="filter-btn clear-btn" onClick={() => { setFilterType(""); setPage(1); }}>
                            ✕ Clear
                        </button>
                    )}
                </div>
                <button
                    className={`priority-toggle ${showPriorityOnly ? "active" : ""}`}
                    onClick={handleTogglePriority}
                >
                    ⭐ {showPriorityOnly ? "Showing Top 10" : "Show Priority"}
                </button>
            </div>

            {/* Content */}
            {loading ? (
                <div className="loading-container">
                    <div className="spinner"></div>
                    <p>Loading notifications...</p>
                </div>
            ) : error ? (
                <div className="error-container">
                    <p>⚠️ {error}</p>
                    <button onClick={loadNotifications}>Retry</button>
                </div>
            ) : displayList.length === 0 ? (
                <div className="empty-state">
                    <p>📭 No notifications found</p>
                </div>
            ) : (
                <div className="notifications-list">
                    {displayList.map((n, index) => {
                        const isRead = readIds.has(n.ID);
                        return (
                            <div
                                key={n.ID}
                                className={`notification-card ${isRead ? "read" : "unread"}`}
                                style={{ animationDelay: `${index * 0.05}s` }}
                            >
                                <div className="card-left">
                                    <span className={`type-badge type-${n.Type?.toLowerCase()}`}>
                                        {n.Type === "Placement" && "💼"}
                                        {n.Type === "Result" && "📊"}
                                        {n.Type === "Event" && "📅"}
                                        {" "}{n.Type}
                                    </span>
                                    <p className="message">{n.Message}</p>
                                    <span className="timestamp">
                                        {new Date(n.Timestamp).toLocaleString("en-IN", {
                                            day: "numeric", month: "short", year: "numeric",
                                            hour: "2-digit", minute: "2-digit"
                                        })}
                                    </span>
                                </div>
                                <div className="card-right">
                                    {isRead ? (
                                        <span className="viewed-badge">✓ Viewed</span>
                                    ) : (
                                        <button
                                            className="mark-read-btn"
                                            onClick={() => handleMarkAsRead(n.ID)}
                                        >
                                            Mark Read
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Pagination */}
            {!loading && !error && displayList.length > 0 && (
                <div className="pagination">
                    <button
                        disabled={page === 1}
                        onClick={() => {
                            Log("frontend", "info", "component", "Prev page");
                            setPage(p => p - 1);
                        }}
                    >
                        ← Previous
                    </button>
                    <span className="page-indicator">Page {page}</span>
                    <button
                        onClick={() => {
                            Log("frontend", "info", "component", "Next page");
                            setPage(p => p + 1);
                        }}
                    >
                        Next →
                    </button>
                </div>
            )}
        </div>
    );
};

export default NotificationsPage;

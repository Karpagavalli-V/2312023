import { Routes, Route, NavLink } from "react-router-dom";
import { useEffect } from "react";
import { Log } from "logging-middleware";
import NotificationsPage from "./pages/NotificationsPage";
import "./index.css";

function App() {
  useEffect(() => {
    Log("frontend", "info", "component", "App mounted");
  }, []);

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="header-content">
          <div className="logo">
            <span className="logo-icon">🔔</span>
            <h1>Campus Notifications</h1>
          </div>
          <nav className="nav-links">
            <NavLink to="/" className="nav-link" end>
              All Notifications
            </NavLink>
          </nav>
        </div>
      </header>
      <main className="main-content">
        <Routes>
          <Route path="/" element={<NotificationsPage />} />
        </Routes>
      </main>
      <footer className="app-footer">
        <p>Campus Notification System &copy; 2026</p>
      </footer>
    </div>
  );
}

export default App;
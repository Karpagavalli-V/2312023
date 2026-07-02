import { Routes, Route } from "react-router-dom";
import { useEffect } from "react";
import { Log } from "logging-middleware";
import NotificationsPage from "./pages/NotificationsPage";

function App() {
  useEffect(() => {
    Log("frontend", "info", "component", "App component mounted");
  }, []);

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>Campus Evaluation Notification System</h1>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<NotificationsPage />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;
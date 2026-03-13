import React from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import HomePage from './pages/HomePage';
import MonitorPage from './pages/MonitorPage';
import MapPage from './pages/MapPage';
import BadgesPage from './pages/BadgesPage';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <header className="app-header">
          <h1>🌍 Whereis @ Dimagi</h1>
          <p>Track field staff locations around the globe</p>
          <nav className="app-nav">
            <NavLink to="/" end>
              📍 Check In
            </NavLink>
            <NavLink to="/monitor">
              📋 Monitor
            </NavLink>
            <NavLink to="/map">
              🗺️ Map
            </NavLink>
            <NavLink to="/badges">
              🏆 Badges
            </NavLink>
          </nav>
        </header>

        <main className="app-main">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/monitor" element={<MonitorPage />} />
            <Route path="/map" element={<MapPage />} />
            <Route path="/badges" element={<BadgesPage />} />
          </Routes>
        </main>

        <footer className="app-footer">
          Whereis &middot; Dimagi
        </footer>
      </div>
    </BrowserRouter>
  );
}

export default App;

import React, { useState, useEffect, useCallback } from 'react';
import { fetchBadges } from '../services/api';

function BadgesPage() {
  const [badges, setBadges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadBadges = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchBadges();
      setBadges(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBadges();
  }, [loadBadges]);

  if (loading) {
    return (
      <div className="loading-state">
        <span className="spinner" /> Loading badges...
      </div>
    );
  }

  if (error) {
    return <div className="message error">⚠️ {error}</div>;
  }

  if (badges.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">🏆</div>
        <p>No badges yet.</p>
        <p className="empty-state-hint">Submit some check-ins to start earning badges!</p>
      </div>
    );
  }

  return (
    <div className="page-content">
      <div className="badges-header">
        <h2>🏆 Badges &amp; Awards</h2>
        <button className="btn-secondary btn-sm" onClick={loadBadges}>
          🔄 Refresh
        </button>
      </div>

      <div className="badges-grid">
        {badges.map((badge) => (
          <div
            key={badge.id}
            className={`badge-card ${badge.winner ? '' : 'badge-unclaimed'}`}
          >
            <div className="badge-icon">{badge.icon}</div>
            <div className="badge-info">
              <h3 className="badge-name">{badge.name}</h3>
              <p className="badge-desc">{badge.description}</p>
              {badge.winner ? (
                <>
                  <p className="badge-winner">{badge.winner}</p>
                  <p className="badge-stat">{badge.stat}</p>
                </>
              ) : (
                <p className="badge-unclaimed-text">No winner yet</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default BadgesPage;

import React, { useState, useEffect, useCallback } from 'react';
import CheckinForm from '../components/CheckinForm';
import { submitCheckin } from '../services/api';

function HomePage() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);
  const [resetKey, setResetKey] = useState(0);

  // Auto-dismiss success message after 5 seconds
  useEffect(() => {
    if (message?.type === 'success') {
      const timer = setTimeout(() => setMessage(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  const handleSubmit = useCallback(async ({ email, timestamp, location, selectedPlace }) => {
    setLoading(true);
    setMessage(null);

    try {
      const data = await submitCheckin({ email, timestamp, location, selectedPlace });

      setMessage({
        type: 'success',
        text: `${data.email} checked in at ${data.location_name}, ${data.country} (${data.latitude.toFixed(4)}, ${data.longitude.toFixed(4)})`,
      });

      // Reset form
      setResetKey((k) => k + 1);
    } catch (err) {
      setMessage({ type: 'error', text: err.message || 'Failed to connect to server. Please try again.' });
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <div className="page-content">
      <CheckinForm onSubmit={handleSubmit} loading={loading} resetKey={resetKey} />

      {message && (
        <div className={`message ${message.type} message-animate`}>
          {message.type === 'success' && <span className="message-icon">✅</span>}
          {message.type === 'error' && <span className="message-icon">⚠️</span>}
          <span>{message.text}</span>
          <button className="message-close" onClick={() => setMessage(null)} aria-label="Dismiss">×</button>
        </div>
      )}
    </div>
  );
}

export default HomePage;

import React from 'react';
import { formatDate } from '../utils/formatters';

function CheckinTable({ checkins }) {
  if (checkins.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">📭</div>
        <p>No check-ins recorded yet.</p>
        <p className="empty-state-hint">Submit a check-in from the home page to get started.</p>
      </div>
    );
  }

  return (
    <div className="checkin-table-wrapper">
      <div className="table-scroll">
        <table className="checkin-table">
          <thead>
            <tr>
              <th>Email</th>
              <th>Timestamp</th>
              <th>Location</th>
              <th>Country</th>
              <th>Lat</th>
              <th>Lng</th>
              <th>Recorded</th>
            </tr>
          </thead>
          <tbody>
            {checkins.map((c) => (
              <tr key={c.id}>
                <td>{c.email}</td>
                <td>{formatDate(c.timestamp)}</td>
                <td>{c.location_name}</td>
                <td>{c.country}</td>
                <td className="td-mono">{c.latitude.toFixed(4)}</td>
                <td className="td-mono">{c.longitude.toFixed(4)}</td>
                <td>{formatDate(c.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default CheckinTable;

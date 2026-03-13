import React, { useState, useEffect, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { fetchAllCheckins } from '../services/api';
import 'leaflet/dist/leaflet.css';

// Fix default marker icons (Leaflet + webpack issue)
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require('leaflet/dist/images/marker-icon-2x.png'),
  iconUrl: require('leaflet/dist/images/marker-icon.png'),
  shadowUrl: require('leaflet/dist/images/marker-shadow.png'),
});

const DEFAULT_CENTER = [20, 0];
const DEFAULT_ZOOM = 2;

function MapPage() {
  const [checkins, setCheckins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadCheckins = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAllCheckins();
      setCheckins(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCheckins();
  }, [loadCheckins]);

  if (loading) {
    return (
      <div className="loading-state">
        <span className="spinner" /> Loading map data...
      </div>
    );
  }

  if (error) {
    return <div className="message error">⚠️ {error}</div>;
  }

  return (
    <div className="page-content map-page">
      <div className="map-header">
        <h2>🗺️ Staff Locations</h2>
        <div className="map-actions">
          <span className="map-count">
            {checkins.length} location{checkins.length !== 1 ? 's' : ''}
          </span>
          <button className="btn-secondary btn-sm" onClick={loadCheckins}>
            🔄 Refresh
          </button>
        </div>
      </div>
      <div className="map-container">
        <MapContainer
          center={DEFAULT_CENTER}
          zoom={DEFAULT_ZOOM}
          scrollWheelZoom={true}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {checkins.map((c) => (
            <Marker key={c.id} position={[c.latitude, c.longitude]}>
              <Popup>
                <div className="map-popup">
                  <strong>{c.email}</strong>
                  <br />
                  📍 {c.location_name}, {c.country}
                  <br />
                  🕒 {c.timestamp}
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  );
}

export default MapPage;

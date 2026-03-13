import React, { useState, useRef, useEffect, useCallback } from 'react';
import { validateCheckinFields, MAX_LOCATION_LENGTH } from '../utils/validators';
import { searchLocations } from '../services/api';
import { formatPopulation, formatDistance } from '../utils/formatters';

const SORT_OPTIONS = [
  { value: 'relevance', icon: 'Aa', tooltip: 'Sort by relevance' },
  { value: 'population', icon: '👥', tooltip: 'Sort by population (largest first)' },
  { value: 'distance', icon: '📏', tooltip: 'Sort by distance from last location' },
];

function CheckinForm({ onSubmit, loading, resetKey }) {
  const [email, setEmail] = useState('');
  const [timestamp, setTimestamp] = useState('');
  const [locationQuery, setLocationQuery] = useState('');
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [searching, setSearching] = useState(false);
  const [sortMode, setSortMode] = useState('relevance');
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const emailRef = useRef(null);
  const dropdownRef = useRef(null);
  const debounceRef = useRef(null);

  // Reset form when resetKey changes (after successful submit)
  useEffect(() => {
    if (resetKey > 0) {
      setEmail('');
      setTimestamp('');
      setLocationQuery('');
      setSelectedPlace(null);
      setSuggestions([]);
      setErrors({});
      setTouched({});
      emailRef.current?.focus();
    }
  }, [resetKey]);

  // Auto-focus email field on mount
  useEffect(() => {
    emailRef.current?.focus();
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Re-search when sort mode changes (if there's an active query)
  useEffect(() => {
    if (locationQuery.trim().length >= 2 && !selectedPlace) {
      performSearch(locationQuery.trim());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sortMode]);

  const performSearch = useCallback(async (query) => {
    setSearching(true);
    try {
      const results = await searchLocations(query, {
        sort: sortMode,
        email: email.trim(),
      });
      setSuggestions(results);
      setShowDropdown(results.length > 0);
    } catch {
      setSuggestions([]);
    } finally {
      setSearching(false);
    }
  }, [sortMode, email]);

  // Debounced search
  const handleLocationChange = useCallback((value) => {
    setLocationQuery(value);
    setSelectedPlace(null);

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    if (value.trim().length < 2) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }

    debounceRef.current = setTimeout(() => {
      performSearch(value.trim());
    }, 300);
  }, [performSearch]);

  const handleSelectPlace = (place) => {
    setSelectedPlace(place);
    setLocationQuery(`${place.name}, ${place.country}`);
    setShowDropdown(false);
    setSuggestions([]);

    setErrors((prev) => {
      const next = { ...prev };
      delete next.location;
      return next;
    });
  };

  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const location = selectedPlace ? selectedPlace.name : locationQuery;
    const allErrors = validateCheckinFields({ email, timestamp, location });
    setErrors(allErrors);
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    setTouched({ email: true, timestamp: true, location: true });

    const location = selectedPlace ? selectedPlace.name : locationQuery;
    const allErrors = validateCheckinFields({ email, timestamp, location });
    setErrors(allErrors);

    if (Object.keys(allErrors).length > 0) {
      return;
    }

    if (selectedPlace) {
      onSubmit({ email: email.trim(), timestamp, selectedPlace });
    } else {
      onSubmit({ email: email.trim(), timestamp, location: locationQuery.trim() });
    }
  };

  const maxDatetime = new Date().toISOString().slice(0, 16);

  return (
    <form className="checkin-form" onSubmit={handleSubmit} noValidate>
      <h2>📍 Update Your Location</h2>

      <div className={`form-group ${touched.email && errors.email ? 'has-error' : ''}`}>
        <label htmlFor="email">Email</label>
        <input
          ref={emailRef}
          id="email"
          type="email"
          placeholder="nick@dimagi.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={() => handleBlur('email')}
          autoComplete="email"
        />
        {touched.email && errors.email && (
          <span className="field-error">{errors.email}</span>
        )}
      </div>

      <div className={`form-group ${touched.timestamp && errors.timestamp ? 'has-error' : ''}`}>
        <label htmlFor="timestamp">Date &amp; Time</label>
        <input
          id="timestamp"
          type="datetime-local"
          value={timestamp}
          onChange={(e) => setTimestamp(e.target.value)}
          onBlur={() => handleBlur('timestamp')}
          max={maxDatetime}
        />
        {touched.timestamp && errors.timestamp && (
          <span className="field-error">{errors.timestamp}</span>
        )}
      </div>

      <div
        className={`form-group ${touched.location && errors.location ? 'has-error' : ''}`}
        ref={dropdownRef}
      >
        <div className="location-label-row">
          <label htmlFor="location">Location</label>
          <div className="sort-toggle" role="group" aria-label="Sort results by">
            {SORT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={`sort-option ${sortMode === opt.value ? 'active' : ''}`}
                onClick={() => setSortMode(opt.value)}
                aria-label={opt.tooltip}
                data-tooltip={opt.tooltip}
              >
                {opt.icon}
              </button>
            ))}
          </div>
        </div>

        <div className="location-input-wrapper">
          <input
            id="location"
            type="text"
            placeholder="Start typing a city name..."
            value={locationQuery}
            onChange={(e) => handleLocationChange(e.target.value)}
            onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
            onBlur={() => handleBlur('location')}
            maxLength={MAX_LOCATION_LENGTH}
            autoComplete="off"
          />
          {searching && <span className="input-spinner"><span className="spinner spinner-dark" /></span>}
          {selectedPlace && !searching && <span className="input-check">✓</span>}
        </div>

        {showDropdown && (
          <ul className="location-dropdown">
            {suggestions.map((place) => (
              <li
                key={place.geonameId}
                className="dropdown-item"
                onMouseDown={() => handleSelectPlace(place)}
              >
                <div className="dropdown-item-main">
                  <span className="dropdown-item-name">{place.name}</span>
                  <span className="dropdown-item-country">{place.country}</span>
                </div>
                <div className="dropdown-item-meta">
                  <span>{place.latitude.toFixed(2)}, {place.longitude.toFixed(2)}</span>
                  {place.population > 0 && (
                    <span>👥 {formatPopulation(place.population)}</span>
                  )}
                  {place.distance != null && (
                    <span className="dropdown-item-distance">📏 {formatDistance(place.distance)}</span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}

        <span className="field-hint">
          {selectedPlace
            ? `📍 ${selectedPlace.name}, ${selectedPlace.country}`
            : sortMode === 'distance' && !email.trim()
              ? '⚠️ Enter email first for distance sorting'
              : 'Type to search — pick from results'}
        </span>
        {touched.location && errors.location && (
          <span className="field-error">{errors.location}</span>
        )}
      </div>

      <button type="submit" disabled={loading}>
        {loading && <span className="spinner" />}
        {loading ? 'Submitting...' : 'Submit Check-in'}
      </button>
    </form>
  );
}

export default CheckinForm;

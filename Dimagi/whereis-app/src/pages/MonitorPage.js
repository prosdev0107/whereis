import React, { useState, useEffect, useCallback, useRef } from 'react';
import CheckinTable from '../components/CheckinTable';
import { fetchCheckins as fetchCheckinsApi, getExportUrl } from '../services/api';

const PAGE_SIZE = 15;

function MonitorPage() {
  const [checkins, setCheckins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Search
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const debounceRef = useRef(null);

  const loadCheckins = useCallback(async (p, q) => {
    setLoading(true);
    setError(null);
    try {
      const result = await fetchCheckinsApi({ page: p, limit: PAGE_SIZE, search: q });
      setCheckins(result.data);
      setTotal(result.total);
      setTotalPages(result.totalPages);
      setPage(result.page);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Load on mount and when page or search changes
  useEffect(() => {
    loadCheckins(page, search);
  }, [page, search, loadCheckins]);

  // Debounced search input
  const handleSearchChange = (value) => {
    setSearchInput(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setPage(1); // reset to first page on new search
      setSearch(value.trim());
    }, 300);
  };

  const clearSearch = () => {
    setSearchInput('');
    setPage(1);
    setSearch('');
  };

  return (
    <div className="page-content">
      <div className="monitor-header">
        <h2>📋 Check-in Records</h2>
        <div className="monitor-actions">
          <button className="btn-secondary" onClick={() => loadCheckins(page, search)} disabled={loading}>
            {loading ? 'Refreshing...' : '🔄 Refresh'}
          </button>
          <a className="btn-secondary" href={getExportUrl()} download="checkins.csv">
            📥 Export CSV
          </a>
        </div>
      </div>

      {/* Search bar */}
      <div className="monitor-search">
        <div className="search-input-wrapper">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            placeholder="Search by email, location, or country..."
            value={searchInput}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="search-input"
          />
          {searchInput && (
            <button className="search-clear" onClick={clearSearch} aria-label="Clear search">×</button>
          )}
        </div>
        {search && (
          <span className="search-result-count">
            {total} result{total !== 1 ? 's' : ''} for "{search}"
          </span>
        )}
      </div>

      {error && (
        <div className="message error">⚠️ {error}</div>
      )}

      {loading ? (
        <div className="loading-state">
          <span className="spinner" /> Loading records...
        </div>
      ) : (
        <>
          <CheckinTable checkins={checkins} />

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="pagination">
              <button
                className="btn-secondary btn-sm"
                onClick={() => setPage(1)}
                disabled={page <= 1}
              >
                «
              </button>
              <button
                className="btn-secondary btn-sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
              >
                ‹ Prev
              </button>

              <span className="pagination-info">
                Page {page} of {totalPages}
                <span className="pagination-total"> ({total} records)</span>
              </span>

              <button
                className="btn-secondary btn-sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
              >
                Next ›
              </button>
              <button
                className="btn-secondary btn-sm"
                onClick={() => setPage(totalPages)}
                disabled={page >= totalPages}
              >
                »
              </button>
            </div>
          )}

          {totalPages <= 1 && !search && total > 0 && (
            <p className="record-count">{total} record{total !== 1 ? 's' : ''}</p>
          )}
        </>
      )}
    </div>
  );
}

export default MonitorPage;

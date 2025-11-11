import React, { useState, useEffect } from 'react';
import { getProgressLogs, deleteProgressLog } from '../../services/progressService';
import './ProgressHistory.css';

const ProgressHistory = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    workoutType: ''
  });

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const data = await getProgressLogs(filters);
      setLogs(data);
      setError('');
    } catch (err) {
      setError('Failed to load progress logs');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const applyFilters = (e) => {
    e.preventDefault();
    fetchLogs();
  };

  const resetFilters = () => {
    setFilters({
      startDate: '',
      endDate: '',
      workoutType: ''
    });
    // Fetch logs without filters
    getProgressLogs().then(data => {
      setLogs(data);
      setError('');
    }).catch(err => {
      setError('Failed to load progress logs');
      console.error(err);
    });
  };

  const handleDelete = async (logId) => {
    if (window.confirm('Are you sure you want to delete this log?')) {
      try {
        await deleteProgressLog(logId);
        setLogs(logs.filter(log => log._id !== logId));
      } catch (err) {
        setError('Failed to delete log');
        console.error(err);
      }
    }
  };

  const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  return (
    <div className="progress-history-container">
      <h2>Workout History</h2>
      
      <div className="filters-container">
        <form onSubmit={applyFilters}>
          <div className="filters-grid">
            <div className="filter-group">
              <label>Start Date</label>
              <input
                type="date"
                name="startDate"
                value={filters.startDate}
                onChange={handleFilterChange}
              />
            </div>
            
            <div className="filter-group">
              <label>End Date</label>
              <input
                type="date"
                name="endDate"
                value={filters.endDate}
                onChange={handleFilterChange}
              />
            </div>
            
            <div className="filter-group">
              <label>Workout Type</label>
              <select
                name="workoutType"
                value={filters.workoutType}
                onChange={handleFilterChange}
              >
                <option value="">All Types</option>
                <option value="strength">Strength</option>
                <option value="cardio">Cardio</option>
                <option value="flexibility">Flexibility</option>
                <option value="custom">Custom</option>
              </select>
            </div>
            
            <div className="filter-buttons">
              <button type="submit" className="apply-filters-btn">Apply Filters</button>
              <button type="button" className="reset-filters-btn" onClick={resetFilters}>Reset</button>
            </div>
          </div>
        </form>
      </div>
      
      {loading ? (
        <div className="loading">Loading workout history...</div>
      ) : error ? (
        <div className="error-message">{error}</div>
      ) : logs.length === 0 ? (
        <div className="no-logs">No workout logs found. Start tracking your progress!</div>
      ) : (
        <div className="logs-list">
          {logs.map(log => (
            <div key={log._id} className="log-card">
              <div className="log-header">
                <div className="log-date">{formatDate(log.date)}</div>
                <div className={`log-status ${log.workoutCompleted ? 'completed' : 'incomplete'}`}>
                  {log.workoutCompleted ? 'Completed' : 'Incomplete'}
                </div>
                <div className="log-type">{log.workoutType}</div>
              </div>
              
              <div className="log-body">
                {log.exercises && log.exercises.length > 0 ? (
                  <div className="log-exercises">
                    <h4>Exercises</h4>
                    <div className="exercises-table">
                      <div className="table-header">
                        <div className="col">Exercise</div>
                        <div className="col">Sets</div>
                        <div className="col">Reps</div>
                        <div className="col">Weight</div>
                      </div>
                      {log.exercises.map((exercise, idx) => (
                        <div key={idx} className="table-row">
                          <div className="col">{exercise.name}</div>
                          <div className="col">{exercise.sets}</div>
                          <div className="col">{exercise.reps}</div>
                          <div className="col">{exercise.weight} kg</div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="no-exercises">No exercises recorded</div>
                )}
                
                {log.bodyMetrics && (
                  <div className="log-metrics">
                    <h4>Body Metrics</h4>
                    <div className="metrics-grid">
                      {log.bodyMetrics.weight && (
                        <div className="metric">
                          <span className="metric-label">Weight:</span>
                          <span className="metric-value">{log.bodyMetrics.weight} kg</span>
                        </div>
                      )}
                      
                      {log.bodyMetrics.bodyFatPercentage && (
                        <div className="metric">
                          <span className="metric-label">Body Fat:</span>
                          <span className="metric-value">{log.bodyMetrics.bodyFatPercentage}%</span>
                        </div>
                      )}
                      
                      {log.bodyMetrics.caloriesBurned && (
                        <div className="metric">
                          <span className="metric-label">Calories Burned:</span>
                          <span className="metric-value">{log.bodyMetrics.caloriesBurned}</span>
                        </div>
                      )}
                      
                      {log.bodyMetrics.caloriesConsumed && (
                        <div className="metric">
                          <span className="metric-label">Calories Consumed:</span>
                          <span className="metric-value">{log.bodyMetrics.caloriesConsumed}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
                
                {log.notes && (
                  <div className="log-notes">
                    <h4>Notes</h4>
                    <p>{log.notes}</p>
                  </div>
                )}
              </div>
              
              <div className="log-actions">
                <button 
                  className="delete-btn" 
                  onClick={() => handleDelete(log._id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProgressHistory;
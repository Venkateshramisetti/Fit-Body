import React, { useState, useEffect } from 'react';
import { getProgressStats } from '../../services/progressService';
import ProgressTracker from './ProgressTracker';
import ProgressHistory from './ProgressHistory';
import './ProgressDashboard.css';

const ProgressDashboard = ({ workoutPlan }) => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('dashboard');

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const data = await getProgressStats();
      setStats(data);
      setError('');
    } catch (err) {
      setError('Failed to load progress statistics');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const renderDashboard = () => {
    if (loading) {
      return <div className="loading">Loading statistics...</div>;
    }

    if (error) {
      return <div className="error-message">{error}</div>;
    }

    if (!stats) {
      return <div className="no-stats">No progress data available yet. Start tracking your workouts!</div>;
    }

    return (
      <div className="stats-container">
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-title">Total Workouts</div>
            <div className="stat-value">{stats.totalWorkouts || 0}</div>
          </div>
          
          <div className="stat-card">
            <div className="stat-title">Completion Rate</div>
            <div className="stat-value">{stats.completionRate || 0}%</div>
            <div className="stat-progress">
              <div 
                className="progress-bar" 
                style={{ width: `${stats.completionRate || 0}%` }}
              ></div>
            </div>
          </div>
          
          {stats.weightProgress && (
            <div className="stat-card">
              <div className="stat-title">Weight Change</div>
              <div className="stat-value">
                {stats.weightProgress > 0 ? '+' : ''}
                {stats.weightProgress} kg
              </div>
              <div className="stat-detail">
                {stats.currentWeight ? `Current: ${stats.currentWeight} kg` : ''}
              </div>
            </div>
          )}
          
          {stats.bodyFatProgress && (
            <div className="stat-card">
              <div className="stat-title">Body Fat Change</div>
              <div className="stat-value">
                {stats.bodyFatProgress > 0 ? '+' : ''}
                {stats.bodyFatProgress}%
              </div>
              <div className="stat-detail">
                {stats.currentBodyFat ? `Current: ${stats.currentBodyFat}%` : ''}
              </div>
            </div>
          )}
        </div>
        
        <div className="recent-activity">
          <h3>Recent Activity</h3>
          {stats.recentWorkouts && stats.recentWorkouts.length > 0 ? (
            <div className="recent-workouts">
              {stats.recentWorkouts.map((workout, index) => (
                <div key={index} className="recent-workout-item">
                  <div className="workout-date">
                    {new Date(workout.date).toLocaleDateString()}
                  </div>
                  <div className="workout-type">{workout.workoutType}</div>
                  <div className={`workout-status ${workout.completed ? 'completed' : 'incomplete'}`}>
                    {workout.completed ? 'Completed' : 'Incomplete'}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="no-recent">No recent workouts</div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="progress-dashboard-container">
      <div className="tabs">
        <button 
          className={`tab ${activeTab === 'dashboard' ? 'active' : ''}`}
          onClick={() => setActiveTab('dashboard')}
        >
          Dashboard
        </button>
        <button 
          className={`tab ${activeTab === 'log' ? 'active' : ''}`}
          onClick={() => setActiveTab('log')}
        >
          Log Workout
        </button>
        <button 
          className={`tab ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          Workout History
        </button>
      </div>
      
      <div className="tab-content">
        {activeTab === 'dashboard' && renderDashboard()}
        {activeTab === 'log' && <ProgressTracker workoutType={workoutPlan?.goal || 'custom'} exercises={workoutPlan?.exercises || []} />}
        {activeTab === 'history' && <ProgressHistory />}
      </div>
    </div>
  );
};

export default ProgressDashboard;
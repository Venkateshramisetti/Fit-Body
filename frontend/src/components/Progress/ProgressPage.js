import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import axios from 'axios';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import './ProgressPage.css';

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const ProgressPage = () => {
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [progressSummary, setProgressSummary] = useState(null);
  const [progressHistory, setProgressHistory] = useState([]);
  const [workoutType, setWorkoutType] = useState('all');
  const [dateRange, setDateRange] = useState('30');

  useEffect(() => {
    if (currentUser) {
      fetchProgressData();
    }
  }, [currentUser, workoutType, dateRange]);

  const fetchProgressData = async () => {
    setLoading(true);
    try {
      // Get progress summary
      const summaryResponse = await axios.get(
        `${process.env.REACT_APP_API_URL}/api/ai-progress/summary/${currentUser.uid}`,
        { headers: { Authorization: `Bearer ${await currentUser.getIdToken()}` } }
      );

      setProgressSummary(summaryResponse.data.data);

      // Calculate date range
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - parseInt(dateRange));

      // Get progress history
      const historyResponse = await axios.get(
        `${process.env.REACT_APP_API_URL}/api/ai-progress/history/${currentUser.uid}`,
        {
          headers: { Authorization: `Bearer ${await currentUser.getIdToken()}` },
          params: {
            startDate: startDate.toISOString(),
            endDate: endDate.toISOString(),
            workoutType: workoutType !== 'all' ? workoutType : undefined
          }
        }
      );

      setProgressHistory(historyResponse.data.data);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching progress data:', err);
      setError('Failed to load progress data. Please try again later.');
      setLoading(false);
    }
  };

  // Prepare chart data
  const prepareChartData = () => {
    if (!progressSummary || !progressSummary.weightProgress) return null;

    const labels = progressSummary.weightProgress.map(entry => {
      const date = new Date(entry.date);
      return `${date.getMonth() + 1}/${date.getDate()}`;
    });

    const weights = progressSummary.weightProgress.map(entry => entry.weight);

    return {
      labels,
      datasets: [
        {
          label: 'Weight (kg)',
          data: weights,
          borderColor: 'rgb(75, 192, 192)',
          backgroundColor: 'rgba(75, 192, 192, 0.5)',
          tension: 0.1
        }
      ]
    };
  };

  const chartOptions = {
    responsive: true,
    plugins: {
      legend: {
        position: 'top',
      },
      title: {
        display: true,
        text: 'Weight Progress',
      },
    },
  };

  if (loading) return <div className="progress-page loading">Loading progress data...</div>;
  if (error) return <div className="progress-page error">{error}</div>;

  return (
    <div className="progress-page">
      <h1>Your Progress with Google Gemini AI</h1>
      
      <div className="filters">
        <div className="filter-group">
          <label>Workout Type:</label>
          <select value={workoutType} onChange={(e) => setWorkoutType(e.target.value)}>
            <option value="all">All</option>
            <option value="bulk">Bulk</option>
            <option value="cut">Cut</option>
            <option value="recomposition">Recomposition</option>
          </select>
        </div>
        
        <div className="filter-group">
          <label>Date Range:</label>
          <select value={dateRange} onChange={(e) => setDateRange(e.target.value)}>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
          </select>
        </div>
      </div>
      
      {progressSummary && (
        <div className="summary-cards">
          <div className="summary-card">
            <h3>Total Workouts</h3>
            <p className="stat">{progressSummary.totalWorkouts}</p>
          </div>
          
          <div className="summary-card">
            <h3>Completion Rate</h3>
            <p className="stat">{progressSummary.completionRate.toFixed(1)}%</p>
          </div>
          
          {progressSummary.latestMetrics && (
            <div className="summary-card">
              <h3>Current Weight</h3>
              <p className="stat">{progressSummary.latestMetrics.weight} kg</p>
            </div>
          )}
        </div>
      )}
      
      {progressSummary && progressSummary.weightProgress && progressSummary.weightProgress.length > 0 && (
        <div className="chart-container">
          <Line data={prepareChartData()} options={chartOptions} />
        </div>
      )}
      
      <div className="history-section">
        <h2>Workout History</h2>
        {progressHistory.length === 0 ? (
          <p>No workout history found for the selected filters.</p>
        ) : (
          <div className="history-list">
            {progressHistory.map((log) => (
              <div key={log._id} className="history-item">
                <div className="history-header">
                  <h3>{new Date(log.date).toLocaleDateString()}</h3>
                  <span className={`workout-type ${log.workoutType}`}>{log.workoutType}</span>
                </div>
                
                <div className="exercises">
                  <h4>Exercises Completed</h4>
                  <ul>
                    {log.exercises.map((exercise, index) => (
                      <li key={index}>
                        <strong>{exercise.name}</strong>: {exercise.sets} sets × {exercise.reps} reps @ {exercise.weight} kg
                        {exercise.notes && <span className="notes"> - {exercise.notes}</span>}
                      </li>
                    ))}
                  </ul>
                </div>
                
                {log.bodyMetrics && (
                  <div className="metrics">
                    <h4>Body Metrics</h4>
                    <p>Weight: {log.bodyMetrics.weight} kg</p>
                    {log.bodyMetrics.bodyFatPercentage && (
                      <p>Body Fat: {log.bodyMetrics.bodyFatPercentage}%</p>
                    )}
                    {log.bodyMetrics.caloriesBurned && (
                      <p>Calories Burned: {log.bodyMetrics.caloriesBurned}</p>
                    )}
                  </div>
                )}
                
                {log.notes && (
                  <div className="notes-section">
                    <h4>Notes</h4>
                    <p>{log.notes}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProgressPage;
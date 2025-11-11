import React, { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Link } from 'react-router-dom';
import './Meals.css';
import { getMyDietPlan } from '../../services/dietService';

const Meals = () => {
  const { currentUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dietData, setDietData] = useState(null);

  useEffect(() => {
    let mounted = true;
    const loadPlan = async () => {
      if (!currentUser) return;
      setLoading(true);
      setError('');
      try {
        const data = await getMyDietPlan();
        if (mounted) setDietData(data);
      } catch (e) {
        const respData = e?.response?.data;
        if (mounted && respData) setDietData(respData);
        if (mounted) setError(e?.response?.data?.message || 'Failed to load diet plan');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadPlan();
    return () => { mounted = false; };
  }, [currentUser]);

  if (!currentUser) {
    return (
      <div className="meals-container">
        <h2>Your Personalized Diet Plan</h2>
        <p>Please log in to access meal plans and nutrition guidance.</p>
        <div className="login-prompt">
          <Link to="/login" className="login-btn">Login</Link>
          <Link to="/signup" className="signup-btn">Sign Up</Link>
        </div>
      </div>
    );
  }

  const nutritionTips = [
    'Stay hydrated by drinking at least 8 glasses of water per day.',
    'Eat protein with every meal to help build and repair muscle.',
    'Include fiber-rich foods in your diet for better digestion.',
    'Limit processed foods and sugary snacks.',
    'Cook with healthy fats like olive oil and avocado oil.',
    'Plan your meals ahead of time to avoid unhealthy choices.'
  ];

  // Removed macros aggregation cards (daily calories/carbs/fats)
  const meals = Array.isArray(dietData?.diet?.meals) ? dietData.diet.meals : [];
  const proteinTotal = meals.reduce((sum, m) => sum + (typeof m.protein === 'number' ? m.protein : 0), 0);
  const planTitle = dietData?.diet?.title || (dietData?.type && dietData?.goal ? `${dietData.type} - ${dietData.goal} Plan` : 'Your Nutrition Plan');

  return (
    <div className="meals-container">
      <h2>Your Personalized Diet Plan</h2>
      <p className="meals-description">Personalized nutrition based on your questionnaire answers.</p>

      {dietData && (
        <div className="diet-summary">
          <div className="answers-row">
            <div className="answer-pill">{dietData?.answers?.dietPreferenceRaw || '—'}</div>
            <div className="answer-pill">{dietData?.answers?.goalRaw || '—'}</div>
          </div>
        </div>
      )}

      <div className="diet-plan-section">
        {loading ? (
          <div className="diet-loading">Loading your diet plan...</div>
        ) : error ? (
          <div className="diet-error">{error}</div>
        ) : dietData?.diet ? (
          <div className="diet-plan">
            <div className="diet-header">
              <div className="diet-cover" style={{ backgroundImage: dietData?.diet?.coverUrl ? `url(${dietData.diet.coverUrl})` : 'none' }} />
              <div className="diet-header-content">
                <h3>{planTitle}</h3>
                <div className="diet-subtitle">
                  <span className={`diet-badge goal-${(dietData?.goal || 'maintain').toLowerCase()}`}>{(dietData?.goal || 'Maintain').toUpperCase()}</span>
                  <span className="diet-sep">•</span>
                  <span className="diet-type">{(dietData?.type || 'Balanced').replace(/\b\w/g, c => c.toUpperCase())}</span>
                </div>
                {dietData?.diet?.description && (
                  <p className="diet-desc">{dietData.diet.description}</p>
                )}
                {/* Removed question/ID labels under header as requested */}
              </div>
            </div>

            {/* Macro grid simplified: show only daily protein aggregated from meals */}
            <div className="macro-grid">
              <div className="macro-card">
                <div className="macro-label">Daily Protein</div>
                <div className="macro-value">{proteinTotal > 0 ? `${proteinTotal} g` : '—'}</div>
              </div>
            </div>

            {meals.length > 0 && (
              <div className="meals-grid">
                {meals.map((meal, idx) => (
                  <div key={idx} className="meal-card">
                    {meal.imageUrl && <div className="meal-image" style={{ backgroundImage: `url(${meal.imageUrl})` }} />}
                    <div className="meal-content">
                      <h4 className="meal-name">{meal.name || `Meal ${idx + 1}`}</h4>
                      {meal.description && <p className="meal-desc">{meal.description}</p>}
                      <div className="meal-macros">
                        <span>{meal.calories ? `${meal.calories} kcal` : '—'}</span>
                        <span>{meal.protein ? `${meal.protein}g P` : ''}</span>
                        <span>{meal.carbs ? `${meal.carbs}g C` : ''}</span>
                        <span>{meal.fats ? `${meal.fats}g F` : ''}</span>
                      </div>
                      {meal.timeOfDay && <div className="meal-time">{meal.timeOfDay}</div>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="diet-empty">No diet plan found for your answers.</div>
        )}
      </div>

      <div className="nutrition-tips-section">
        <h3>Nutrition Tips</h3>
        <ul className="nutrition-tips-list">
          {nutritionTips.map((tip, index) => (
            <li key={index} className="nutrition-tip">
              <span className="tip-icon">•</span> {tip}
            </li>
          ))}
        </ul>
      </div>

      <div className="back-to-profile">
        <Link to="/home" className="back-btn">Back to Home</Link>
      </div>
    </div>
  );
};

export default Meals;
import React, { useMemo, useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import axios from 'axios';
import { FaEdit, FaSave, FaTimes } from 'react-icons/fa';

/**
 * BMI Calculator Widget
 * - Automatically fetches height and weight from user database
 * - Height from question ID: 68dbf610c6ca21b3aed485e9
 * - Weight from question ID: 68dbf610c6ca21b3aed485ea
 * - Formula: BMI = weight(kg) / (height(cm)/100)^2
 * - Color-coded scale with transitions at 18.5, 25.0, and 30.0
 * - Pointer moves based on calculated BMI
 * - Displays numeric BMI and status label
 * - Provides edit functionality for height and weight
 */
const BMI_SCALE_MIN = 12;
const BMI_SCALE_MAX = 40;

const toPercent = (value) => ((value - BMI_SCALE_MIN) / (BMI_SCALE_MAX - BMI_SCALE_MIN)) * 100;

const getBmiStatus = (bmi) => {
  if (!bmi || !isFinite(bmi)) return 'Unknown';
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal Weight';
  if (bmi < 30) return 'Overweight';
  return 'Obese';
};

export default function BMICalculator({ defaultHeightCm, defaultWeightKg }) {
  const { currentUser } = useAuth();
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [bmi, setBmi] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editMode, setEditMode] = useState(false);
  const [editedHeight, setEditedHeight] = useState('');
  const [editedWeight, setEditedWeight] = useState('');
  const [saving, setSaving] = useState(false);

  // Fetch user data on component mount
  useEffect(() => {
    const fetchUserData = async () => {
      if (!currentUser) {
        setLoading(false);
        return;
      }

      try {
        const baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
        
        // Fetch user profile and answers
        const response = await axios.get(`${baseUrl}/users/${currentUser.uid}/profile`, {
          headers: {
            'x-auth-token': localStorage.getItem('token')
          }
        });

        const { user, answers } = response.data;
        
        // Get height and weight from specific question IDs or fallback to user profile
        let height = null;
        let weight = null;

        // Check questionnaireAnswers from backend first (new format)
        if (user.questionnaireAnswers) {
          // Look for height and weight in questionnaireAnswers
          Object.keys(user.questionnaireAnswers).forEach(questionText => {
            const answer = user.questionnaireAnswers[questionText];
            if (questionText.toLowerCase().includes('height')) {
              height = Number(answer);
            } else if (questionText.toLowerCase().includes('weight')) {
              weight = Number(answer);
            }
          });
        }

        // If not found in questionnaireAnswers, try to get from answers array
        if ((!height || !weight) && answers) {
          // Find height answer (question ID: 68dbf610c6ca21b3aed485e9)
          const heightAnswer = Object.entries(answers).find(([key, value]) => 
            key.includes('height') || key.includes('Height')
          );
          if (heightAnswer && heightAnswer[1]) {
            height = Number(heightAnswer[1]);
          }

          // Find weight answer (question ID: 68dbf610c6ca21b3aed485ea)
          const weightAnswer = Object.entries(answers).find(([key, value]) => 
            key.includes('weight') || key.includes('Weight')
          );
          if (weightAnswer && weightAnswer[1]) {
            weight = Number(weightAnswer[1]);
          }
        }

        // Fallback to user profile data
        if (!height && user.height) {
          height = Number(user.height);
        }
        if (!weight && user.weight) {
          weight = Number(user.weight);
        }

        // Fallback to default props
        if (!height && defaultHeightCm) {
          height = Number(defaultHeightCm);
        }
        if (!weight && defaultWeightKg) {
          weight = Number(defaultWeightKg);
        }

        // Set the values
        const finalHeight = isFinite(height) && height > 0 ? height : '';
        const finalWeight = isFinite(weight) && weight > 0 ? weight : '';
        
        setHeightCm(finalHeight);
        setWeightKg(finalWeight);
        setEditedHeight(finalHeight);
        setEditedWeight(finalWeight);

        // Auto-calculate BMI if both values are available
        if (finalHeight && finalWeight) {
          const bmiValue = finalWeight / ((finalHeight / 100) ** 2);
          setBmi(Number(bmiValue.toFixed(1)));
        }

      } catch (error) {
        console.error('Error fetching user data:', error);
        
        // Fallback to default props on error
        const fallbackHeight = defaultHeightCm && Number(defaultHeightCm) > 0 ? Number(defaultHeightCm) : '';
        const fallbackWeight = defaultWeightKg && Number(defaultWeightKg) > 0 ? Number(defaultWeightKg) : '';
        
        setHeightCm(fallbackHeight);
        setWeightKg(fallbackWeight);
        setEditedHeight(fallbackHeight);
        setEditedWeight(fallbackWeight);

        if (fallbackHeight && fallbackWeight) {
          const bmiValue = fallbackWeight / ((fallbackHeight / 100) ** 2);
          setBmi(Number(bmiValue.toFixed(1)));
        }
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, [currentUser, defaultHeightCm, defaultWeightKg]);

  const gradientBackground = useMemo(() => {
    const underEnd = toPercent(18.5);
    const normalEnd = toPercent(25.0);
    const overweightEnd = toPercent(30.0);
    return `linear-gradient(to right,
      #3498db 0%,
      #38a169 ${underEnd}%,
      #ecc94b ${normalEnd}%,
      #e53e3e 100%
    )`;
  }, []);

  const pointerLeft = useMemo(() => {
    if (!bmi || !isFinite(bmi)) return 0;
    const clamped = Math.max(BMI_SCALE_MIN, Math.min(BMI_SCALE_MAX, Number(bmi)));
    return toPercent(clamped);
  }, [bmi]);

  const status = useMemo(() => getBmiStatus(bmi), [bmi]);

  const calculateBMI = (height, weight) => {
    const h = Number(height);
    const w = Number(weight);
    if (!h || !w || h <= 0 || w <= 0) {
      return null;
    }
    const bmiValue = w / ((h / 100) ** 2);
    return Number(bmiValue.toFixed(1));
  };

  const onCalculate = () => {
    const bmiValue = calculateBMI(heightCm, weightKg);
    setBmi(bmiValue);
  };

  const handleEdit = () => {
    setEditMode(true);
    setEditedHeight(heightCm);
    setEditedWeight(weightKg);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Update local state
      setHeightCm(editedHeight);
      setWeightKg(editedWeight);
      
      // Calculate new BMI
      const newBmi = calculateBMI(editedHeight, editedWeight);
      setBmi(newBmi);
      
      // Here you could also save to backend if needed
      // For now, we'll just update the local state
      
      setEditMode(false);
    } catch (error) {
      console.error('Error saving BMI data:', error);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditedHeight(heightCm);
    setEditedWeight(weightKg);
    setEditMode(false);
  };

  if (loading) {
    return (
      <div className="bmi-calculator">
        <h3>BMI Calculator</h3>
        <div className="loading-state">
          <p>Loading your BMI data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bmi-calculator">
      <div className="bmi-header">
        <h3>BMI Calculator</h3>
        {!editMode && (heightCm || weightKg) && (
          <button className="edit-btn" onClick={handleEdit}>
            <FaEdit /> Edit
          </button>
        )}
      </div>
      
      <div className="bmi-inputs">
        <div className="input-group">
          <label>Height (cm)</label>
          <input
            type="number"
            value={editMode ? editedHeight : heightCm}
            onChange={(e) => editMode ? setEditedHeight(e.target.value) : setHeightCm(e.target.value)}
            placeholder="Enter height in cm"
            disabled={!editMode && (heightCm || weightKg)}
          />
        </div>
        
        <div className="input-group">
          <label>Weight (kg)</label>
          <input
            type="number"
            value={editMode ? editedWeight : weightKg}
            onChange={(e) => editMode ? setEditedWeight(e.target.value) : setWeightKg(e.target.value)}
            placeholder="Enter weight in kg"
            disabled={!editMode && (heightCm || weightKg)}
          />
        </div>
      </div>
      
      <div className="bmi-actions">
        {editMode ? (
          <div className="edit-actions">
            <button 
              className="save-btn" 
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? <FaSave /> : <FaSave />} {saving ? 'Saving...' : 'Save'}
            </button>
            <button className="cancel-btn" onClick={handleCancel}>
              Cancel
            </button>
          </div>
        ) : (
          <button className="calculate-btn" onClick={onCalculate}>
            Calculate
          </button>
        )}
      </div>
      
      <div className="bmi-scale">
        <div 
          className="scale-bar" 
          style={{ background: gradientBackground }}
        >
          {bmi && (
            <div 
              className="bmi-pointer" 
              style={{ left: `${pointerLeft}%` }}
            />
          )}
        </div>
        
        <div className="scale-labels">
          <span>Underweight</span>
          <span>Normal</span>
          <span>Overweight</span>
          <span>Obese</span>
        </div>
      </div>
      
      {bmi && (
        <div className="bmi-result">
          <strong>BMI: {bmi}</strong>
          <span className={`status ${status.toLowerCase()}`}>
            Status: {status}
          </span>
        </div>
      )}
    </div>
  );
}
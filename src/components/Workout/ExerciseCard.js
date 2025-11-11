import React, { useState } from 'react';
import { FaCheckCircle, FaPlayCircle } from 'react-icons/fa';
import './ExerciseCard.css';

const ExerciseCard = ({ exercise, onComplete }) => {
  const [completed, setCompleted] = useState(false);
  const [showVideo, setShowVideo] = useState(false);

  const handleComplete = () => {
    setCompleted(!completed);
    if (onComplete) {
      onComplete(exercise, !completed);
    }
  };

  const toggleVideo = () => {
    setShowVideo(!showVideo);
  };

  // Extract YouTube video ID from URL
  const getYoutubeId = (url) => {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
  };

  const videoId = getYoutubeId(exercise.videoUrl);

  return (
    <div className={`exercise-card ${completed ? 'completed' : ''}`}>
      <div className="exercise-header">
        <h3>{exercise.name}</h3>
        <button 
          className={`complete-btn ${completed ? 'completed' : ''}`}
          onClick={handleComplete}
        >
          <FaCheckCircle /> {completed ? 'Completed' : 'Mark Complete'}
        </button>
      </div>
      
      <div className="exercise-details">
        <div className="exercise-info">
          <p><strong>Sets:</strong> {exercise.sets}</p>
          <p><strong>Reps:</strong> {exercise.reps}</p>
          <p><strong>Rest:</strong> {exercise.rest || '60-90 seconds'}</p>
        </div>
        
        {exercise.videoUrl && (
          <div className="video-section">
            <button className="video-toggle" onClick={toggleVideo}>
              <FaPlayCircle /> {showVideo ? 'Hide Video' : 'Show Video'}
            </button>
            
            {showVideo && videoId && (
              <div className="video-container">
                <iframe
                  width="100%"
                  height="200"
                  src={`https://www.youtube.com/embed/${videoId}`}
                  title={`${exercise.name} video`}
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                ></iframe>
              </div>
            )}
          </div>
        )}
      </div>
      
      {exercise.instructions && (
        <div className="instructions">
          <p><strong>Instructions:</strong> {exercise.instructions}</p>
        </div>
      )}
    </div>
  );
};

export default ExerciseCard;
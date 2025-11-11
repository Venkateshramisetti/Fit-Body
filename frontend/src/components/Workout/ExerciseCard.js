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

  const toggleDetails = () => {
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
        <h3 className={`exercise-name ${showVideo ? 'expanded' : ''}`} onClick={toggleDetails}>
          {exercise.name}
        </h3>
        <div className="exercise-actions">
          {videoId && (
            <button className="video-btn" onClick={toggleVideo}>
              <FaPlayCircle /> {showVideo ? 'Hide Video' : 'Show Video'}
            </button>
          )}
          <button 
            className={`complete-btn ${completed ? 'completed' : ''}`} 
            onClick={handleComplete}
          >
            <FaCheckCircle /> {completed ? 'Completed' : 'Mark Complete'}
          </button>
        </div>
      </div>
      
      <div className="exercise-details">
        <p><strong>Sets:</strong> {exercise.sets}</p>
        <p><strong>Reps:</strong> {exercise.reps}</p>
        {exercise.weight && <p><strong>Weight:</strong> {exercise.weight}</p>}
        {exercise.duration && <p><strong>Duration:</strong> {exercise.duration}</p>}
        {exercise.rest && <p><strong>Rest:</strong> {exercise.rest}</p>}
      </div>
      
      {exercise.instructions && (
        <div className="exercise-instructions">
          <h4>Instructions:</h4>
          <p>{exercise.instructions}</p>
        </div>
      )}
      
      {showVideo && videoId && (
        <div className="exercise-video">
          <iframe
            width="100%"
            height="200"
            src={`https://www.youtube.com/embed/${videoId}`}
            title={exercise.name}
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          ></iframe>
        </div>
      )}
    </div>
  );
};

export default ExerciseCard;
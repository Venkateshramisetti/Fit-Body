import React, { useState } from 'react';
import './WorkoutMedia.css';

const WorkoutMedia = ({ title = 'Workout Media' }) => {
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaFile, setMediaFile] = useState(null);
  const [description, setDescription] = useState('');

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setMediaFile(file);
    const url = URL.createObjectURL(file);
    setMediaUrl(url);
  };

  const handleUrlChange = (e) => {
    setMediaUrl(e.target.value);
  };

  return (
    <div className="workout-media">
      <h3 className="wm-title">{title}</h3>

      <div className="wm-inputs">
        <div className="wm-field">
          <label className="wm-label">Upload image/video</label>
          <input type="file" accept="image/*,video/*" onChange={handleFileChange} />
        </div>
        <div className="wm-field">
          <label className="wm-label">Or paste media URL</label>
          <input className="wm-text" type="url" placeholder="https://..." value={mediaUrl} onChange={handleUrlChange} />
        </div>
      </div>

      <div className="wm-preview">
        {mediaUrl ? (
          mediaUrl.match(/\.mp4|\.webm|video/) ? (
            <video controls src={mediaUrl} className="wm-media" />
          ) : (
            <img src={mediaUrl} alt="Workout" className="wm-media" />
          )
        ) : (
          <div className="wm-placeholder">No media selected</div>
        )}
      </div>

      <div className="wm-description">
        <label className="wm-label">Description</label>
        <textarea className="wm-textarea" placeholder="Describe this workout, steps, and tips..." value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
    </div>
  );
};

export default WorkoutMedia;
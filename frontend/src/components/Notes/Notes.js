import React, { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { Link } from 'react-router-dom';
import './Notes.css';
import AIAgent from '../AIAgent/AIAgent';
import { FaSave, FaTrash, FaEdit, FaPlus } from 'react-icons/fa';
import { getNotes, createNote, updateNote, deleteNote } from '../../services/noteService';

const Notes = () => {
  const { currentUser } = useAuth();
  const [notes, setNotes] = useState([]);
  const [currentNote, setCurrentNote] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  // AI chatbot assistance handler
  const handleChatbotAssist = (message) => {
    console.log('Chatbot assistance in notes:', message);
    // Additional logic can be added here based on chatbot responses
  };

  // Load notes from API on component mount
  useEffect(() => {
    if (currentUser) {
      const fetchNotes = async () => {
        try {
          // Try to get notes from API
          const fetchedNotes = await getNotes();
          // Backend already scopes to authenticated user; no client-side filter needed
          setNotes(fetchedNotes);
          // Save to localStorage as backup keyed by user id
          localStorage.setItem(`notes_${currentUser.id}`, JSON.stringify(fetchedNotes));
        } catch (error) {
          console.error('Failed to fetch notes:', error);
          // Fallback to localStorage if API fails
          const savedNotes = localStorage.getItem(`notes_${currentUser.id}`);
          if (savedNotes) {
            setNotes(JSON.parse(savedNotes));
          }
        }
      };
      
      fetchNotes();
    }
  }, [currentUser]);

  if (!currentUser) {
    // Redirect to login if user is not authenticated
    return (
      <div className="notes-container">
        <h2>My Notes</h2>
        <p>Please log in to create and manage your fitness notes.</p>
        <div className="login-prompt">
          <Link to="/login" className="login-btn">Login</Link>
          <Link to="/signup" className="signup-btn">Sign Up</Link>
        </div>
      </div>
    );
  }

  // Add a new note
  const handleAddNote = async () => {
    if (currentNote.trim()) {
      try {
        const noteData = {
          text: currentNote
        };
        const newNote = await createNote(noteData);
        setNotes([newNote, ...notes]);
        setCurrentNote('');
      } catch (error) {
        console.error('Failed to add note:', error);
        
        // Offline fallback - create temporary note with local ID
        const tempNote = {
          _id: `temp_${Date.now()}`,
          text: currentNote,
          date: new Date().toISOString(),
          userId: currentUser.id,
          isOffline: true
        };
        
        // Add to state and localStorage
        const updatedNotes = [tempNote, ...notes];
        setNotes(updatedNotes);
        localStorage.setItem(`notes_${currentUser.id}`, JSON.stringify(updatedNotes));
        setCurrentNote('');
      }
    }
  };

  // Start editing a note
  const handleEditStart = (id, text) => {
    setCurrentNote(text);
    setEditingId(id);
    // Focus the textarea after a small delay
    setTimeout(() => {
      document.getElementById('noteTextarea')?.focus();
    }, 100);
  };

  // Save edited note
  const handleSaveEdit = async () => {
    if (currentNote.trim() && editingId) {
      try {
        const noteData = {
          text: currentNote
        };
        const updatedNote = await updateNote(editingId, noteData);
        setNotes(notes.map(note => 
          note._id === editingId 
            ? updatedNote
            : note
        ));
        setCurrentNote('');
        setEditingId(null);
      } catch (error) {
        console.error('Failed to update note:', error);
        alert('Failed to update note. Please try again.');
      }
    }
  };

  // Delete a note
  const handleDeleteNote = async (id) => {
    if (window.confirm('Are you sure you want to delete this note?')) {
      try {
        await deleteNote(id);
        setNotes(notes.filter(note => note._id !== id));
      } catch (error) {
        console.error('Failed to delete note:', error);
        alert('Failed to delete note. Please try again.');
      }
    }
  };

  // Cancel editing
  const handleCancelEdit = () => {
    setCurrentNote('');
    setEditingId(null);
  };

  // Filter notes based on search term
  const filteredNotes = notes.filter(note =>
    note.text.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Handle Enter key press for adding/updating notes
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && e.ctrlKey) {
      editingId ? handleSaveEdit() : handleAddNote();
    }
  };

  return (
    <div className="notes-container">
      <h2>My Notes</h2>
      <p className="notes-description">
        Keep track of your fitness journey, progress, and any important information.
        Use this space to jot down workout ideas, nutrition tips, or personal goals.
      </p>

      {/* Note Editor */}
      <div className="note-editor">
        <textarea
          id="noteTextarea"
          value={currentNote}
          onChange={(e) => setCurrentNote(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder={editingId ? 'Edit your note...' : 'Write a new note...'}
          className="note-textarea"
          rows="4"
        />
        <div className="editor-actions">
          {editingId ? (
            <>
              <button 
                className="save-btn"
                onClick={handleSaveEdit}
                title="Save changes (Ctrl+Enter)"
              >
                <FaSave className="action-icon" /> Save
              </button>
              <button 
                className="cancel-btn"
                onClick={handleCancelEdit}
                title="Cancel editing"
              >
                Cancel
              </button>
            </>
          ) : (
            <button 
              className="add-btn"
              onClick={handleAddNote}
              title="Add note (Ctrl+Enter)"
            >
              <FaPlus className="action-icon" /> Add Note
            </button>
          )}
        </div>
      </div>

      {/* Search Bar */}
      {notes.length > 0 && (
        <div className="search-bar">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search notes..."
            className="search-input"
          />
        </div>
      )}

      {/* Notes List */}
      {filteredNotes.length > 0 ? (
        <div className="notes-list">
          <h3>Your Notes</h3>
          <div className="notes-grid">
            {filteredNotes.map(note => (
              <div key={note._id} className="note-card">
                <div className="note-content">
                  <p>{note.text}</p>
                </div>
                <div className="note-footer">
                  <span className="note-date">{new Date(note.date).toLocaleString()}</span>
                  <div className="note-actions">
                    <button 
                      className="edit-btn"
                      onClick={() => handleEditStart(note._id, note.text)}
                      title="Edit note"
                    >
                      <FaEdit className="action-icon" />
                    </button>
                    <button 
                      className="delete-btn"
                      onClick={() => handleDeleteNote(note._id)}
                      title="Delete note"
                    >
                      <FaTrash className="action-icon" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : notes.length === 0 ? (
        <div className="no-notes">
          <p>You haven't created any notes yet.</p>
          <p className="no-notes-hint">Start by writing your first note above!</p>
        </div>
      ) : (
        <div className="no-matches">
          <p>No notes match your search.</p>
          <button 
            className="clear-search-btn"
            onClick={() => setSearchTerm('')}
          >
            Clear search
          </button>
        </div>
      )}

      {/* Back to Profile button */}
      <div className="back-to-profile">
        <Link to="/home" className="back-btn">Back to Home</Link>
      </div>

      {/* AI Chatbot integration */}
      <AIAgent onAssist={handleChatbotAssist} />
    </div>
  );
};

export default Notes;
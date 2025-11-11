import axios from 'axios';

// Normalize API base URL to always include "/api"
const rawBase = process.env.REACT_APP_API_URL || 'http://localhost:5000';
const API_URL = rawBase.endsWith('/api') ? rawBase : `${rawBase}/api`;

// Create axios instance with auth token
const getAuthHeader = () => {
  const token = localStorage.getItem('token');
  return {
    headers: {
      'Content-Type': 'application/json',
      'x-auth-token': token
    }
  };
};

// Get all notes
export const getNotes = async () => {
  try {
    // Check if token exists
    if (!localStorage.getItem('token')) {
      throw new Error('No authentication token found');
    }
    
    const response = await axios.get(`${API_URL}/notes`, getAuthHeader());
    
    // Save to localStorage as backup
    if (response.data) {
      const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
      if (currentUser && (currentUser.id || currentUser.uid)) {
        const userId = currentUser.id || currentUser.uid;
        localStorage.setItem(`notes_${userId}`, JSON.stringify(response.data));
      }
    }
    
    return response.data;
  } catch (error) {
    console.error('Error fetching notes:', error);
    throw error;
  }
};

// Create a new note
export const createNote = async (noteData) => {
  try {
    const response = await axios.post(
      `${API_URL}/notes`, 
      noteData, 
      getAuthHeader()
    );
    
    // Update localStorage backup
    const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
    if (currentUser && (currentUser.id || currentUser.uid)) {
      const userId = currentUser.id || currentUser.uid;
      const existingNotes = JSON.parse(localStorage.getItem(`notes_${userId}`) || '[]');
      localStorage.setItem(`notes_${userId}`, JSON.stringify([response.data, ...existingNotes]));
    }
    
    return response.data;
  } catch (error) {
    console.error('Error creating note:', error);
    throw error;
  }
};

// Update a note
export const updateNote = async (id, noteData) => {
  try {
    const response = await axios.put(
      `${API_URL}/notes/${id}`, 
      noteData, 
      getAuthHeader()
    );
    
    // Update in localStorage
    const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
    if (currentUser && (currentUser.id || currentUser.uid)) {
      const userId = currentUser.id || currentUser.uid;
      const existingNotes = JSON.parse(localStorage.getItem(`notes_${userId}`) || '[]');
      const updatedNotes = existingNotes.map(note => 
        note._id === id ? response.data : note
      );
      localStorage.setItem(`notes_${userId}`, JSON.stringify(updatedNotes));
    }
    
    return response.data;
  } catch (error) {
    console.error('Error updating note:', error);
    throw error;
  }
};

// Delete a note
export const deleteNote = async (id) => {
  try {
    const response = await axios.delete(
      `${API_URL}/notes/${id}`, 
      getAuthHeader()
    );
    
    // Remove from localStorage
    const currentUser = JSON.parse(localStorage.getItem('user') || '{}');
    if (currentUser && (currentUser.id || currentUser.uid)) {
      const userId = currentUser.id || currentUser.uid;
      const existingNotes = JSON.parse(localStorage.getItem(`notes_${userId}`) || '[]');
      const filteredNotes = existingNotes.filter(note => note._id !== id);
      localStorage.setItem(`notes_${userId}`, JSON.stringify(filteredNotes));
    }
    
    return response.data;
  } catch (error) {
    console.error('Error deleting note:', error);
    throw error;
  }
};
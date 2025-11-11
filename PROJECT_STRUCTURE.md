# Fit Body Project Structure

This document outlines the key files and directories in the Fit Body project.

## Root Level
- `README.md` - Project overview and setup instructions
- `.gitignore` - Git ignore rules for the entire project
- `PROJECT_STRUCTURE.md` - This file, documenting the project structure

## Backend (Node.js/Express)

### Core Files
- `server.js` - Main entry point for the backend server
- `package.json` - Backend dependencies and scripts
- `package-lock.json` - Lockfile for backend dependencies
- `.env` - Environment variables configuration
- `.gitignore` - Git ignore rules specific to the backend
- `README.md` - Backend-specific documentation

### Directories
- `controllers/` - Request handlers for different routes
  - `authController.js` - Handles authentication logic (register, login)

- `middleware/` - Custom middleware functions
  - `auth.js` - JWT authentication middleware

- `models/` - Database models
  - `user.js` - User model definition

- `routes/` - API route definitions
  - `auth.js` - Authentication routes (register, login)

## Frontend (React)

### Core Files
- `package.json` - Frontend dependencies and scripts
- `package-lock.json` - Lockfile for frontend dependencies
- `.gitignore` - Git ignore rules specific to the frontend
- `README.md` - Frontend-specific documentation

### Directories
- `public/` - Static assets
  - `index.html` - Main HTML file
  - `favicon.ico` - Website icon
  - `manifest.json` - Web app manifest

- `src/` - Source code
  - `App.js` - Main application component with routing
  - `App.css` - Global styles
  - `index.js` - Entry point for React application
  - `index.css` - Global CSS reset and base styles
  
  - `components/` - React components
    - `auth/` - Authentication-related components
      - `Login.js` - Login form component
      - `Signup.js` - Signup form component
      - `ProtectedRoute.js` - Route protection component
      - `auth.css` - Styles for auth components
    - `DatabaseViewer.js` - Database viewer component
    - `DatabaseViewer.css` - Styles for database viewer
    - `Profile/` - User profile components
      - `Profile.js` - User profile component
      - `Profile.css` - Styles for profile component
    - `Layout/` - Layout components
      - `About.js` - About page component
      - `About.css` - Styles for about page
      - `Contact.js` - Contact page component
      - `Contact.css` - Styles for contact page
    - `Header/` - Header component
    - `Hero/` - Hero section component
    - `Footer/` - Footer component
    
  - `contexts/` - React Context API
    - `AuthContext.js` - Authentication context for managing user state
    
  - `assets/` - Images and other static assets
  - `hooks/` - Custom React hooks
  - `services/` - API service functions
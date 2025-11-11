# Fit Body Frontend

This is the frontend application for the Fit Body fitness tracking platform.

## Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm, yarn, or pnpm

### Installation
1. Navigate to the frontend directory
   ```bash
   cd frontend
   ```

2. Install dependencies
   ```bash
   npm install
   # or
   yarn install
   # or
   pnpm install
   ```

### Running the Development Server
```bash
npm start
# or
 yarn start
# or
 pnpm start
```

This will start the development server at http://localhost:3000.

### External Chatbot (aaaaa) Integration

To embed the external chatbot locally, ensure its dev server is running and set the environment variable in the frontend:

```
REACT_APP_EXTERNAL_CHAT_URL=http://localhost:5173
```

Navigate to `/external-chat` after login to view the embedded chatbot.

## Project Structure

```
frontend/
├── public/         # Static assets
├── src/            # Source code
│   ├── assets/     # Images and other assets
│   ├── components/ # React components
│   │   ├── auth/   # Authentication components (Login, Signup)
│   │   └── ...     # Other component directories
│   ├── contexts/   # React Contexts (AuthContext)
│   ├── hooks/      # Custom hooks
│   ├── services/   # API services
│   ├── App.js      # Main application component
│   ├── index.js    # Entry point
│   └── ...         # Other configuration files
├── package.json    # Project dependencies and scripts
└── .gitignore      # Git ignore rules
```

## Available Scripts

In the project directory, you can run:

### `npm start`
Runs the app in development mode.
Open http://localhost:3000 to view it in the browser.

### `npm test`
Runs the test watcher in an interactive mode.

### `npm run build`
Builds the app for production to the `build` folder.
It correctly bundles React in production mode and optimizes the build for the best performance.

### `npm run eject`
**Note: this is a one-way operation. Once you `eject`, you can't go back!**
If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time.

## Features
- User authentication (login, signup)
- Responsive design
- Protected routes
- Database viewer

## Dependencies
- React
- React Router
- Axios
- React Icons
- Firebase (optional for additional features)
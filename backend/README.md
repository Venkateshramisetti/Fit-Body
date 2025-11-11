# Fit Body Backend

This is the Node.js backend for the Fit Body application, built with Express and MongoDB.

## Getting Started

### Prerequisites
- Node.js (v14 or higher)
- MongoDB (running locally or remote instance)

### Installation

1. Install dependencies:
   ```
   npm install
   ```

2. Create a `.env` file in the root directory with the following variables:
   ```
   MONGO_URI=mongodb://localhost:27017/fitbody
   JWT_SECRET=your_jwt_secret_key_here
   PORT=5001
   ```
   Note: For production, use a secure JWT secret and a production-ready MongoDB URI.

### Running the Server

- Development mode (with nodemon for auto-reloading):
  ```
  npm run dev
  ```

- Production mode:
  ```
  npm start
  ```

The server will run on the port specified in the `.env` file (default: 5001).

## API Endpoints

### Authentication

- **POST /api/auth/register**: Register a new user
  - Body: `{ "name": "Your Name", "email": "your@email.com", "password": "yourpassword" }`
  - Response: `{ "token": "jwt_token" }`

- **POST /api/auth/login**: Login a user
  - Body: `{ "email": "your@email.com", "password": "yourpassword" }`
  - Response: `{ "token": "jwt_token" }`

## Project Structure

```
backend/
├── controllers/
│   └── authController.js     # Authentication controllers
├── middleware/
│   └── auth.js               # JWT authentication middleware
├── models/
│   └── user.js               # User model
├── routes/
│   └── auth.js               # Authentication routes
├── .env                      # Environment variables
├── package.json              # Project dependencies and scripts
├── package-lock.json         # Lockfile for dependencies
└── server.js                 # Main server file
```

## Features

- User registration with password hashing
- User login with JWT token generation
- JWT authentication for protected routes
- MongoDB integration for data storage
- Express.js for API routing and middleware

## Dependencies

- **express**: Web framework for Node.js
- **mongoose**: MongoDB object modeling for Node.js
- **bcryptjs**: Password hashing library
- **jsonwebtoken**: JWT token generation and verification
- **cors**: Cross-origin resource sharing middleware
- **dotenv**: Environment variable management
- **nodemon**: Development tool for auto-reloading (dev dependency)

## Production Considerations

- Use HTTPS in production
- Implement proper error handling and logging
- Add rate limiting to prevent brute force attacks
- Implement email verification for new users
- Add more API endpoints for user profile management and fitness data

## License

This project is licensed under the ISC License.
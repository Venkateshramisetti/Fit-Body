// Test file to simulate app structure and diagnose import issues
console.log('Testing app structure and imports');

// Try to import controllers and routes
console.log('Importing authController...');
try {
    const authController = require('./controllers/authController');
    console.log('authController imported successfully:', Object.keys(authController));
} catch (error) {
    console.error('Error importing authController:', error.message);
}

console.log('\nImporting auth routes...');
try {
    const authRoutes = require('./routes/auth');
    console.log('authRoutes imported successfully');
} catch (error) {
    console.error('Error importing authRoutes:', error.message);
}
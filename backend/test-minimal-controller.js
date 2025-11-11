// Test file for minimal controller
console.log('Testing minimal controller import');

// Try importing the minimal controller directly
console.log('Importing authController-minimal...');
try {
    const minimalController = require('./controllers/authController-minimal');
    console.log('minimalController imported successfully');
    console.log('Test result:', minimalController.test());
} catch (error) {
    console.error('Error importing minimalController:', error.message);
}
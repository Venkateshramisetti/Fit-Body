// Test file to isolate which module is causing the User duplicate declaration
console.log('Testing module isolation for User import issue');

// First import User directly
console.log('1. Importing User directly...');
try {
    const User = require('./models/user');
    console.log('   User imported successfully');
} catch (error) {
    console.error('   Error importing User:', error.message);
}

// Then try to import authController
console.log('2. Now importing authController...');
try {
    const authController = require('./controllers/authController');
    console.log('   authController imported successfully');
} catch (error) {
    console.error('   Error importing authController:', error.message);
}

console.log('\nTest completed');
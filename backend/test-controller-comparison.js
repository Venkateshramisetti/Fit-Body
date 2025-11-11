// Test file to compare original vs minimal controller
console.log('Testing controller comparison');

// First import the minimal controller
console.log('1. Importing authController-minimal...');
try {
    const minimalController = require('./controllers/authController-minimal');
    console.log('   minimalController imported successfully');
} catch (error) {
    console.error('   Error importing minimalController:', error.message);
}

// Then try importing the original controller
console.log('2. Now importing original authController...');
try {
    const authController = require('./controllers/authController');
    console.log('   authController imported successfully');
} catch (error) {
    console.error('   Error importing authController:', error.message);
}

console.log('\nTest completed');
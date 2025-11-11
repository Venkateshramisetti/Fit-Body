// Test file for patched controller
console.log('Testing patched controller');

console.log('1. Importing authController-patched...');
try {
    const patchedController = require('./controllers/authController-patched');
    console.log('   patchedController imported successfully');
    console.log('   Available methods:', Object.keys(patchedController));
} catch (error) {
    console.error('   Error importing patchedController:', error.message);
}
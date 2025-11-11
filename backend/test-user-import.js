// Simple test file to diagnose User import issue
console.log('Testing User model import');
const User = require('./models/user');
console.log('User model imported successfully:', typeof User);
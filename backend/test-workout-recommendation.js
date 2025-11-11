// Test script to verify workout plan recommendation functionality
const axios = require('axios');
require('dotenv').config();

const API_URL = process.env.API_URL || 'http://localhost:5002/api';

async function testWorkoutRecommendation() {
  try {
    console.log('Testing workout plan recommendation API...');
    
    // 1. Get a sample user token (you'll need to replace this with a valid token)
    const token = process.env.TEST_TOKEN || 'your-auth-token';
    
    // 2. Create test user data
    const userData = {
      userId: '123456', // Replace with a valid user ID
      goalType: 'bulk',
      height: 175,
      weight: 70,
      bodyFat: 15,
      age: 30,
      equipment: ['dumbbells', 'barbell']
    };
    
    console.log('Sending request with user data:', userData);
    
    // 3. Call the AI recommendation API
    const response = await axios.post(
      `${API_URL}/ai-recommendation/generate`,
      userData,
      {
        headers: {
          'Content-Type': 'application/json',
          'x-auth-token': token
        }
      }
    );
    
    // 4. Log the response
    console.log('\nAPI Response Status:', response.status);
    console.log('\nWorkout Plan Generated:');
    
    if (response.data && response.data.plan) {
      // Check if exercises were fetched from the database
      const plan = response.data.plan;
      console.log(`- Plan ID: ${plan._id || 'Not available'}`);
      console.log(`- Goal Type: ${plan.goalType || userData.goalType}`);
      
      // Check if the plan has exercises
      if (plan.weeklyPlan && Array.isArray(plan.weeklyPlan)) {
        console.log(`- Number of days: ${plan.weeklyPlan.length}`);
        
        // Check a sample day
        const sampleDay = plan.weeklyPlan[0];
        if (sampleDay && sampleDay.exercises) {
          console.log(`- Day 1 exercises: ${sampleDay.exercises.length}`);
          
          // List the first few exercises
          sampleDay.exercises.slice(0, 3).forEach((exercise, index) => {
            console.log(`  Exercise ${index + 1}: ${exercise.name} - ${exercise.sets} sets x ${exercise.reps} reps`);
          });
        }
      } else {
        console.log('- No weekly plan found in the response');
      }
    } else {
      console.log('No plan data in the response');
      console.log('Response data:', JSON.stringify(response.data, null, 2));
    }
    
    console.log('\nTest completed successfully!');
  } catch (error) {
    console.error('Test failed with error:');
    if (error.response) {
      console.error(`Status: ${error.response.status}`);
      console.error('Response data:', error.response.data);
    } else {
      console.error(error.message);
    }
  }
}

// Run the test
testWorkoutRecommendation();
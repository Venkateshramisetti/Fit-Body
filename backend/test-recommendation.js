// Simple demonstration of AI recommendation system
console.log('AI Workout Recommendation System Demo');
console.log('--------------------------------------');

// Sample user metrics
const userMetrics = {
  height: 175,
  weight: 70,
  age: 30,
  bodyFat: 15,
  goal: 'bulk',
  equipment: ['Dumbbells', 'Barbell']
};

// Calculate BMI
const heightInMeters = userMetrics.height / 100;
const bmi = userMetrics.weight / (heightInMeters * heightInMeters);

console.log('\nUser Metrics:');
console.log(`Height: ${userMetrics.height} cm`);
console.log(`Weight: ${userMetrics.weight} kg`);
console.log(`Age: ${userMetrics.age} years`);
console.log(`Body Fat: ${userMetrics.bodyFat}%`);
console.log(`Goal: ${userMetrics.goal}`);
console.log(`BMI: ${bmi.toFixed(2)}`);
console.log(`Available Equipment: ${userMetrics.equipment.join(', ')}`);

// Sample exercises from database
const exercises = [
  { exerciseName: 'Bench Press', targetMuscle: 'Chest', difficulty: 'medium', equipmentNeeded: 'Barbell' },
  { exerciseName: 'Squats', targetMuscle: 'Legs', difficulty: 'hard', equipmentNeeded: 'Barbell' },
  { exerciseName: 'Deadlift', targetMuscle: 'Back', difficulty: 'hard', equipmentNeeded: 'Barbell' },
  { exerciseName: 'Push-ups', targetMuscle: 'Chest', difficulty: 'easy', equipmentNeeded: 'None' },
  { exerciseName: 'Pull-ups', targetMuscle: 'Back', difficulty: 'medium', equipmentNeeded: 'None' },
  { exerciseName: 'Bicep Curls', targetMuscle: 'Arms', difficulty: 'easy', equipmentNeeded: 'Dumbbells' },
  { exerciseName: 'Shoulder Press', targetMuscle: 'Shoulders', difficulty: 'medium', equipmentNeeded: 'Dumbbells' },
  { exerciseName: 'Lunges', targetMuscle: 'Legs', difficulty: 'medium', equipmentNeeded: 'None' },
  { exerciseName: 'Tricep Extensions', targetMuscle: 'Arms', difficulty: 'easy', equipmentNeeded: 'Dumbbells' },
  { exerciseName: 'Lat Pulldowns', targetMuscle: 'Back', difficulty: 'medium', equipmentNeeded: 'Machine' }
];

// Filter exercises based on user equipment
const filteredExercises = exercises.filter(exercise => 
  userMetrics.equipment.includes(exercise.equipmentNeeded) || 
  exercise.equipmentNeeded === 'None'
);

console.log(`\nFiltered ${filteredExercises.length} exercises based on available equipment`);

// Generate a sample workout plan based on user metrics
console.log('\nGenerated 7-Day Workout Plan:');

// Sample workout plan structure
const workoutPlan = {
  day1: [
    { name: 'Bench Press', sets: '4', reps: '8-10', notes: 'Focus on chest activation' },
    { name: 'Push-ups', sets: '3', reps: '12-15', notes: 'Slow and controlled' },
    { name: 'Shoulder Press', sets: '3', reps: '10-12', notes: 'Moderate weight' },
    { name: 'Tricep Extensions', sets: '3', reps: '12-15', notes: 'Focus on mind-muscle connection' }
  ],
  day2: [
    { name: 'Squats', sets: '4', reps: '8-10', notes: 'Focus on form' },
    { name: 'Lunges', sets: '3', reps: '10-12 each leg', notes: 'Bodyweight to start' },
    { name: 'Deadlift', sets: '3', reps: '8-10', notes: 'Light weight to practice form' }
  ],
  day3: [
    { name: 'Pull-ups', sets: '3', reps: '8-10', notes: 'Use assistance if needed' },
    { name: 'Bicep Curls', sets: '3', reps: '12-15', notes: 'Slow eccentric phase' },
    { name: 'Push-ups', sets: '3', reps: '12-15', notes: 'Wide grip for chest focus' }
  ],
  day4: { name: 'Rest Day', notes: 'Active recovery, light stretching' },
  day5: [
    { name: 'Bench Press', sets: '4', reps: '6-8', notes: 'Heavier weight than Day 1' },
    { name: 'Shoulder Press', sets: '3', reps: '8-10', notes: 'Focus on full range of motion' },
    { name: 'Tricep Extensions', sets: '3', reps: '12-15', notes: 'Superset with Push-ups' },
    { name: 'Push-ups', sets: '3', reps: 'To failure', notes: 'Immediately after Tricep Extensions' }
  ],
  day6: [
    { name: 'Deadlift', sets: '4', reps: '6-8', notes: 'Focus on hip hinge' },
    { name: 'Squats', sets: '3', reps: '10-12', notes: 'Lighter weight, higher reps than Day 2' },
    { name: 'Lunges', sets: '3', reps: '12-15 each leg', notes: 'Add dumbbells if possible' }
  ],
  day7: { name: 'Rest Day', notes: 'Complete rest or light cardio' }
};

// Display the workout plan
for (let i = 1; i <= 7; i++) {
  const dayKey = `day${i}`;
  console.log(`\nDay ${i}:`);
  
  if (Array.isArray(workoutPlan[dayKey])) {
    workoutPlan[dayKey].forEach((exercise, index) => {
      console.log(`  ${index + 1}. ${exercise.name} - ${exercise.sets} sets x ${exercise.reps}`);
      if (exercise.notes) console.log(`     Note: ${exercise.notes}`);
    });
  } else if (workoutPlan[dayKey]) {
    console.log(`  ${workoutPlan[dayKey].name}`);
    if (workoutPlan[dayKey].notes) console.log(`     Note: ${workoutPlan[dayKey].notes}`);
  }
}

console.log('\nNutrition Recommendations:');
console.log('  • Caloric Surplus: 300-500 calories above maintenance');
console.log('  • Protein: 1.6-2.0g per kg of bodyweight (112-140g)');
console.log('  • Carbs: 4-7g per kg of bodyweight (280-490g)');
console.log('  • Fats: 0.5-1.0g per kg of bodyweight (35-70g)');
console.log('  • Meal Timing: 4-6 meals per day, including pre and post workout nutrition');
console.log('  • Hydration: 3-4 liters of water daily');

console.log('\nAI Recommendation System Demo Complete!');
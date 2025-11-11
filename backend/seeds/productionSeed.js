require('dotenv').config({ override: true });
const mongoose = require('mongoose');
const DaySplit = require('../models/daySplit');
const UserExercise = require('../models/userExercises');

async function run() {
  await mongoose.connect(process.env.MONGO_URI);

  // Upsert a 4-day split as example
  const fourDay = {
    name: '4-day',
    days: [
      { dayLabel: 'Day 1', muscleAreas: ['Chest', 'Back', 'Shoulders', 'Abs'] },
      { dayLabel: 'Day 2', muscleAreas: ['Legs', 'Glutes', 'Abs'] },
      { dayLabel: 'Day 3', muscleAreas: ['Chest', 'Arms', 'Shoulders'] },
      { dayLabel: 'Day 4', muscleAreas: ['Back', 'Arms', 'Core'] },
    ]
  };
  await DaySplit.findOneAndUpdate({ name: fourDay.name }, fourDay, { upsert: true });

  // Upsert a 3-day split as example
  const threeDay = {
    name: '3-day',
    days: [
      { dayLabel: 'Day 1', muscleAreas: ['Chest', 'Shoulders', 'Triceps'] },
      { dayLabel: 'Day 2', muscleAreas: ['Back', 'Biceps', 'Abs'] },
      { dayLabel: 'Day 3', muscleAreas: ['Legs', 'Glutes', 'Core'] },
    ]
  };
  await DaySplit.findOneAndUpdate({ name: threeDay.name }, threeDay, { upsert: true });

  // Upsert a 5-day split as example
  const fiveDay = {
    name: '5-day',
    days: [
      { dayLabel: 'Day 1', muscleAreas: ['Chest', 'Abs'] },
      { dayLabel: 'Day 2', muscleAreas: ['Back', 'Core'] },
      { dayLabel: 'Day 3', muscleAreas: ['Legs'] },
      { dayLabel: 'Day 4', muscleAreas: ['Shoulders', 'Arms'] },
      { dayLabel: 'Day 5', muscleAreas: ['Full Body'] },
    ]
  };
  await DaySplit.findOneAndUpdate({ name: fiveDay.name }, fiveDay, { upsert: true });

  // Seed a small set of exercises covering areas
  const samples = [
    { name: 'Incline Dumbbell Press', muscleArea: 'Chest', goalConfigs: { Bulk: { sets: 4, reps: 8 }, Cut: { sets: 3, reps: 12 }, Maintain: { sets: 3, reps: 10 } } },
    { name: 'Barbell Bench Press', muscleArea: 'Chest', goalConfigs: { Bulk: { sets: 5, reps: 6 }, Cut: { sets: 3, reps: 12 }, Maintain: { sets: 4, reps: 8 } } },
    { name: 'Lat Pulldown', muscleArea: 'Back', goalConfigs: { Bulk: { sets: 4, reps: 8 }, Cut: { sets: 3, reps: 12 }, Maintain: { sets: 3, reps: 10 } } },
    { name: 'Barbell Row', muscleArea: 'Back', goalConfigs: { Bulk: { sets: 5, reps: 8 }, Cut: { sets: 3, reps: 12 }, Maintain: { sets: 4, reps: 10 } } },
    { name: 'Lateral Raises', muscleArea: 'Shoulders', goalConfigs: { Bulk: { sets: 4, reps: 12 }, Cut: { sets: 3, reps: 15 }, Maintain: { sets: 3, reps: 12 } } },
    { name: 'Overhead Press', muscleArea: 'Shoulders', goalConfigs: { Bulk: { sets: 5, reps: 6 }, Cut: { sets: 3, reps: 12 }, Maintain: { sets: 4, reps: 8 } } },
    { name: 'Crunches', muscleArea: 'Abs', goalConfigs: { Bulk: { sets: 3, reps: 15 }, Cut: { sets: 4, reps: 20 }, Maintain: { sets: 3, reps: 15 } } },
    { name: 'Hanging Leg Raise', muscleArea: 'Abs', goalConfigs: { Bulk: { sets: 3, reps: 12 }, Cut: { sets: 4, reps: 15 }, Maintain: { sets: 3, reps: 12 } } },
    { name: 'Back Squat', muscleArea: 'Legs', goalConfigs: { Bulk: { sets: 5, reps: 5 }, Cut: { sets: 3, reps: 12 }, Maintain: { sets: 4, reps: 8 } } },
    { name: 'Leg Press', muscleArea: 'Legs', goalConfigs: { Bulk: { sets: 4, reps: 10 }, Cut: { sets: 3, reps: 15 }, Maintain: { sets: 3, reps: 12 } } },
    { name: 'Bicep Curls', muscleArea: 'Arms', goalConfigs: { Bulk: { sets: 4, reps: 8 }, Cut: { sets: 3, reps: 12 }, Maintain: { sets: 3, reps: 10 } } },
    { name: 'Tricep Pushdown', muscleArea: 'Arms', goalConfigs: { Bulk: { sets: 4, reps: 10 }, Cut: { sets: 3, reps: 12 }, Maintain: { sets: 3, reps: 10 } } },
    { name: 'Glute Bridge', muscleArea: 'Glutes', goalConfigs: { Bulk: { sets: 4, reps: 12 }, Cut: { sets: 3, reps: 15 }, Maintain: { sets: 3, reps: 12 } } },
    { name: 'Plank', muscleArea: 'Core', goalConfigs: { Bulk: { sets: 3, reps: 60 }, Cut: { sets: 3, reps: 90 }, Maintain: { sets: 3, reps: 60 } } },
    { name: 'Burpees', muscleArea: 'Full Body', goalConfigs: { Bulk: { sets: 3, reps: 10 }, Cut: { sets: 4, reps: 15 }, Maintain: { sets: 3, reps: 12 } } },
  ];

  for (const s of samples) {
    await UserExercise.findOneAndUpdate({ name: s.name, muscleArea: s.muscleArea }, s, { upsert: true });
  }

  console.log('Production seed complete');
  await mongoose.disconnect();
}

run().catch(err => {
  console.error('Seed error:', err);
  process.exit(1);
});
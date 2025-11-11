const mongoose = require('mongoose');
const Question = require('../models/questions');
require('dotenv').config();

// Sample questions data
const sampleQuestions = [
    {
        text: 'What is your gender?',
        type: 'select',
        options: ['Male', 'Female', 'Non-binary', 'Prefer not to say'],
        required: true,
        order: 1
    },
    {
        text: 'What is your age?',
        type: 'number',
        required: true,
        order: 2
    },
    {
        text: 'What is your height in centimeters?',
        type: 'number',
        required: true,
        order: 3
    },
    {
        text: 'What is your weight in kilograms?',
        type: 'number',
        required: true,
        order: 4
    },
    {
        text: 'What is your fitness goal?',
        type: 'select',
        options: ['Cut (lose fat)', 'Bulk (gain muscle)', 'Recomposition (maintain weight while changing body composition)'],
        required: true,
        order: 5
    },
    {
        text: 'Do you have any medical conditions we should be aware of?',
        type: 'text',
        required: false,
        order: 6
    },
    {
        text: 'What is your preferred workout time?',
        type: 'select',
        options: ['Morning', 'Afternoon', 'Evening'],
        required: true,
        order: 6
    },
    {
        text: 'What is your current activity level?',
        type: 'select',
        options: ['Sedentary', 'Lightly active', 'Moderately active', 'Very active'],
        required: true,
        order: 7
    },
    {
        text: 'What is your training experience level?',
        type: 'select',
        options: ['Beginner', 'Intermediate', 'Advanced'],
        required: true,
        order: 8
    },
    {
        text: 'What equipment do you have available?',
        type: 'select',
        options: ['None', 'Resistance bands', 'Dumbbells', 'Full gym access'],
        required: true,
        order: 9
    },
    {
        text: 'How many hours of sleep do you get on average?',
        type: 'number',
        required: true,
        order: 10
    },
    {
        text: 'What is your average daily steps?',
        type: 'number',
        required: false,
        order: 11
    },
    {
        text: 'Do you have a diet preference?',
        type: 'select',
        options: ['Balanced', 'High-protein', 'Low-carb', 'Vegetarian', 'Vegan'],
        required: false,
        order: 12
    },
    {
        text: 'How much water do you drink per day (liters)?',
        type: 'number',
        required: false,
        order: 13
    },
    {
        text: 'Any injuries or physical limitations?',
        type: 'text',
        required: false,
        order: 14
    },
    {
        text: 'What is your estimated body fat percentage?',
        type: 'number',
        required: true,
        order: 4
    },
    {
        text: 'What is your resting heart rate (bpm)?',
        type: 'number',
        required: false,
        order: 16
    },
    {
        text: 'How many days per week can you train?',
        type: 'select',
        options: ['3', '4', '5', '6'],
        required: true,
        order: 17
    },
    {
        text: 'Preferred training split?',
        type: 'select',
        options: ['Full body', 'Upper/Lower', 'Push/Pull/Legs'],
        required: false,
        order: 18
    },
    {
        text: 'Which areas would you like to focus on?',
        type: 'select',
        options: ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core'],
        required: false,
        order: 19
    },
    {
        text: 'What is your current stress level?',
        type: 'select',
        options: ['Low', 'Medium', 'High'],
        required: false,
        order: 20
    }
];

// Connect to MongoDB
async function seedQuestions() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Connected to MongoDB');

        // Delete existing questions
        await Question.deleteMany({});
        console.log('Deleted existing questions');

        // Insert sample questions
        await Question.insertMany(sampleQuestions);
        console.log('Successfully seeded questions');

    } catch (error) {
        console.error('Error seeding questions:', error);
    } finally {
        mongoose.connection.close();
    }
}

seedQuestions();
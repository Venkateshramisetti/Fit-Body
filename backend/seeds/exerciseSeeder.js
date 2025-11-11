const mongoose = require('mongoose');
const Exercise = require('../models/exercise');
require('dotenv').config();

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected for seeding exercises'))
  .catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

// Array of exercise data
const exercises = [
  // Chest Exercises
  {
    exerciseName: "Push-Up",
    targetMuscle: "Chest, Triceps, Shoulders",
    equipmentNeeded: "None",
    difficulty: "medium",
    instructions: "Start in a plank position with hands shoulder-width apart. Lower your chest to the ground and push back up.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=_l3ySVKYVJ8"
  },
  {
    exerciseName: "Bench Press",
    targetMuscle: "Chest, Triceps, Shoulders",
    equipmentNeeded: "Barbell, Bench",
    difficulty: "medium",
    instructions: "Lie on a bench, grip the barbell with hands slightly wider than shoulder-width. Lower the bar to your chest, then push it back up.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=rT7DgCr-3pg"
  },
  {
    exerciseName: "Incline Dumbbell Press",
    targetMuscle: "Upper Chest, Shoulders, Triceps",
    equipmentNeeded: "Dumbbells, Incline Bench",
    difficulty: "medium",
    instructions: "Lie on an incline bench holding dumbbells at shoulder level. Press the weights up until your arms are extended, then lower back down.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=8iPEnn-ltC8"
  },
  {
    exerciseName: "Decline Push-Up",
    targetMuscle: "Lower Chest, Triceps",
    equipmentNeeded: "Bench or Elevated Surface",
    difficulty: "hard",
    instructions: "Place your feet on a bench or elevated surface and hands on the floor. Lower your chest to the ground and push back up.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=SKPab1YWoFM"
  },
  {
    exerciseName: "Chest Fly",
    targetMuscle: "Chest, Shoulders",
    equipmentNeeded: "Dumbbells, Bench",
    difficulty: "medium",
    instructions: "Lie on a bench with dumbbells extended above your chest. Lower the weights out to the sides in an arc motion, then bring them back up.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=eozdVDA78K0"
  },

  // Back Exercises
  {
    exerciseName: "Pull-Up",
    targetMuscle: "Back, Biceps",
    equipmentNeeded: "Pull-Up Bar",
    difficulty: "hard",
    instructions: "Hang from a bar with palms facing away. Pull your body up until your chin is over the bar, then lower back down.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=eGo4IYlbE5g"
  },
  {
    exerciseName: "Bent-Over Row",
    targetMuscle: "Back, Biceps",
    equipmentNeeded: "Barbell",
    difficulty: "medium",
    instructions: "Bend at the hips with a slight knee bend, holding a barbell. Pull the barbell to your lower chest, then lower it back down.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=9efgcAjQe7E"
  },
  {
    exerciseName: "Lat Pulldown",
    targetMuscle: "Back, Biceps",
    equipmentNeeded: "Cable Machine",
    difficulty: "medium",
    instructions: "Sit at a lat pulldown machine, grip the bar with hands wider than shoulder-width. Pull the bar down to your chest, then control it back up.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=CAwf7n6Luuc"
  },
  {
    exerciseName: "Seated Row",
    targetMuscle: "Middle Back, Biceps",
    equipmentNeeded: "Cable Machine",
    difficulty: "medium",
    instructions: "Sit at a row machine with knees slightly bent, grab the handle. Pull the handle to your lower chest, then extend your arms back out.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=GZbfZ033f74"
  },
  {
    exerciseName: "Superman",
    targetMuscle: "Lower Back",
    equipmentNeeded: "None",
    difficulty: "easy",
    instructions: "Lie face down with arms extended in front of you. Lift your arms, chest, and legs off the ground simultaneously, hold, then lower.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=z6PJMT2y8GQ"
  },

  // Leg Exercises
  {
    exerciseName: "Squat",
    targetMuscle: "Quadriceps, Glutes, Hamstrings",
    equipmentNeeded: "None",
    difficulty: "medium",
    instructions: "Stand with feet shoulder-width apart. Bend your knees and lower your hips as if sitting in a chair, then return to standing.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=YaXPRqUwItQ"
  },
  {
    exerciseName: "Barbell Squat",
    targetMuscle: "Quadriceps, Glutes, Hamstrings",
    equipmentNeeded: "Barbell",
    difficulty: "hard",
    instructions: "Place a barbell on your upper back, feet shoulder-width apart. Bend your knees and lower your hips, then push back up to standing.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=1oed-UmAxFs"
  },
  {
    exerciseName: "Lunge",
    targetMuscle: "Quadriceps, Glutes, Hamstrings",
    equipmentNeeded: "None",
    difficulty: "medium",
    instructions: "Stand tall, step forward with one leg and lower your hips until both knees are bent at 90 degrees. Push back to starting position.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=QOVaHwm-Q6U"
  },
  {
    exerciseName: "Leg Press",
    targetMuscle: "Quadriceps, Glutes, Hamstrings",
    equipmentNeeded: "Leg Press Machine",
    difficulty: "medium",
    instructions: "Sit in the leg press machine with feet on the platform. Push the platform away by extending your legs, then bend your knees to return.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=IZxyjW7MPJQ"
  },
  {
    exerciseName: "Romanian Deadlift",
    targetMuscle: "Hamstrings, Glutes, Lower Back",
    equipmentNeeded: "Barbell",
    difficulty: "hard",
    instructions: "Hold a barbell in front of your thighs, feet hip-width apart. Hinge at the hips while keeping your back straight, then return to standing.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=JCXUYuzwNrM"
  },

  // Shoulder Exercises
  {
    exerciseName: "Overhead Press",
    targetMuscle: "Shoulders, Triceps",
    equipmentNeeded: "Barbell or Dumbbells",
    difficulty: "medium",
    instructions: "Stand with weights at shoulder level. Press the weights overhead until arms are extended, then lower back to shoulders.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=2yjwXTZQDDI"
  },
  {
    exerciseName: "Lateral Raise",
    targetMuscle: "Side Deltoids",
    equipmentNeeded: "Dumbbells",
    difficulty: "medium",
    instructions: "Stand holding dumbbells at your sides. Raise the weights out to the sides until arms are parallel to the floor, then lower.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=3VcKaXpzqRo"
  },
  {
    exerciseName: "Front Raise",
    targetMuscle: "Front Deltoids",
    equipmentNeeded: "Dumbbells",
    difficulty: "medium",
    instructions: "Stand holding dumbbells in front of your thighs. Raise the weights in front of you until arms are parallel to the floor, then lower.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=sOcYlBI85hc"
  },
  {
    exerciseName: "Reverse Fly",
    targetMuscle: "Rear Deltoids, Upper Back",
    equipmentNeeded: "Dumbbells",
    difficulty: "medium",
    instructions: "Bend forward at the hips holding dumbbells. Raise the weights out to the sides, squeezing your shoulder blades together, then lower.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=JoCRRZ3zRtI"
  },
  {
    exerciseName: "Shrugs",
    targetMuscle: "Trapezius",
    equipmentNeeded: "Dumbbells or Barbell",
    difficulty: "easy",
    instructions: "Stand holding weights at your sides. Lift your shoulders up toward your ears, hold briefly, then lower.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=cJRVVxmytaM"
  },

  // Arm Exercises
  {
    exerciseName: "Bicep Curl",
    targetMuscle: "Biceps",
    equipmentNeeded: "Dumbbells or Barbell",
    difficulty: "easy",
    instructions: "Stand holding weights with arms extended. Bend at the elbows to curl the weights toward your shoulders, then lower back down.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=ykJmrZ5v0Oo"
  },
  {
    exerciseName: "Hammer Curl",
    targetMuscle: "Biceps, Forearms",
    equipmentNeeded: "Dumbbells",
    difficulty: "easy",
    instructions: "Stand holding dumbbells with palms facing each other. Bend at the elbows to curl the weights toward your shoulders, then lower.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=zC3nLlEvin4"
  },
  {
    exerciseName: "Tricep Dip",
    targetMuscle: "Triceps",
    equipmentNeeded: "Parallel Bars or Bench",
    difficulty: "medium",
    instructions: "Support your body with arms extended on parallel bars or a bench. Lower your body by bending your elbows, then push back up.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=6kALZikXxLc"
  },
  {
    exerciseName: "Tricep Extension",
    targetMuscle: "Triceps",
    equipmentNeeded: "Dumbbell or Cable",
    difficulty: "easy",
    instructions: "Hold a weight behind your head with elbows bent. Extend your arms to raise the weight overhead, then lower back down.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=nRiJVZDpdL0"
  },
  {
    exerciseName: "Skull Crusher",
    targetMuscle: "Triceps",
    equipmentNeeded: "Barbell or Dumbbells, Bench",
    difficulty: "medium",
    instructions: "Lie on a bench holding weights above your chest. Bend your elbows to lower the weights toward your forehead, then extend back up.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=d_KZxkY_0cM"
  },

  // Core Exercises
  {
    exerciseName: "Crunch",
    targetMuscle: "Abdominals",
    equipmentNeeded: "None",
    difficulty: "easy",
    instructions: "Lie on your back with knees bent, hands behind your head. Lift your shoulders off the ground, then lower back down.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=Xyd_fa5zoEU"
  },
  {
    exerciseName: "Plank",
    targetMuscle: "Core, Shoulders",
    equipmentNeeded: "None",
    difficulty: "medium",
    instructions: "Start in a push-up position, then lower onto your forearms. Hold your body in a straight line from head to heels.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=pSHjTRCQxIw"
  },
  {
    exerciseName: "Russian Twist",
    targetMuscle: "Obliques, Core",
    equipmentNeeded: "Weight (Optional)",
    difficulty: "medium",
    instructions: "Sit with knees bent, feet off the ground. Twist your torso to the right, then to the left, touching the ground on each side.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=wkD8rjkodUI"
  },
  {
    exerciseName: "Leg Raise",
    targetMuscle: "Lower Abdominals, Hip Flexors",
    equipmentNeeded: "None",
    difficulty: "medium",
    instructions: "Lie on your back with legs extended. Lift your legs up toward the ceiling, then lower them back down without touching the floor.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=JB2oyawG9KI"
  },
  {
    exerciseName: "Mountain Climber",
    targetMuscle: "Core, Shoulders, Hip Flexors",
    equipmentNeeded: "None",
    difficulty: "medium",
    instructions: "Start in a plank position. Rapidly alternate bringing your knees toward your chest, as if running in place.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=nmwgirgXLYM"
  },

  // Cardio Exercises
  {
    exerciseName: "Jumping Jacks",
    targetMuscle: "Full Body, Cardiovascular",
    equipmentNeeded: "None",
    difficulty: "easy",
    instructions: "Stand with feet together, arms at sides. Jump while spreading legs and raising arms overhead, then jump back to starting position.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=c4DAnQ6DtF8"
  },
  {
    exerciseName: "Burpee",
    targetMuscle: "Full Body, Cardiovascular",
    equipmentNeeded: "None",
    difficulty: "hard",
    instructions: "Start standing, drop into a squat, kick feet back to plank, do a push-up, jump feet back to squat, then jump up with arms overhead.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=TU8QYVW0gDU"
  },
  {
    exerciseName: "High Knees",
    targetMuscle: "Cardiovascular, Hip Flexors",
    equipmentNeeded: "None",
    difficulty: "medium",
    instructions: "Run in place, lifting knees as high as possible toward your chest. Keep a quick pace.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=tx5rgpDAJRI"
  },
  {
    exerciseName: "Jump Rope",
    targetMuscle: "Cardiovascular, Calves",
    equipmentNeeded: "Jump Rope",
    difficulty: "medium",
    instructions: "Hold the handles of a jump rope, swing it over your head and under your feet, jumping to clear the rope as it passes.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=u3zgHI8QnqE"
  },
  {
    exerciseName: "Box Jump",
    targetMuscle: "Legs, Cardiovascular",
    equipmentNeeded: "Box or Bench",
    difficulty: "hard",
    instructions: "Stand in front of a sturdy box or bench. Jump up onto the box with both feet, then step or jump back down.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=52r_Ul5k03g"
  },

  // Flexibility Exercises
  {
    exerciseName: "Standing Hamstring Stretch",
    targetMuscle: "Hamstrings",
    equipmentNeeded: "None",
    difficulty: "easy",
    instructions: "Stand with one foot in front of you, heel on the ground, toes up. Bend your standing leg slightly and lean forward from the hips.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=7oByl993Fbo"
  },
  {
    exerciseName: "Quad Stretch",
    targetMuscle: "Quadriceps",
    equipmentNeeded: "None",
    difficulty: "easy",
    instructions: "Stand on one leg, grab your ankle and pull your heel toward your buttocks. Keep your knees close together.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=NZ-CGm8o6TA"
  },
  {
    exerciseName: "Child's Pose",
    targetMuscle: "Back, Shoulders",
    equipmentNeeded: "None",
    difficulty: "easy",
    instructions: "Kneel on the floor, sit back on your heels, then bend forward extending your arms in front of you, resting your forehead on the ground.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=2vJKSlfLX10"
  },
  {
    exerciseName: "Cobra Stretch",
    targetMuscle: "Abdominals, Chest",
    equipmentNeeded: "None",
    difficulty: "easy",
    instructions: "Lie face down with hands under shoulders. Push your chest up while keeping your hips on the ground.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=JDcdhTuycOI"
  },
  {
    exerciseName: "Butterfly Stretch",
    targetMuscle: "Inner Thighs, Hips",
    equipmentNeeded: "None",
    difficulty: "easy",
    instructions: "Sit with the soles of your feet together, knees out to the sides. Hold your feet and gently press your knees toward the floor.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=MdE_Cj6ChLo"
  },

  // Compound Exercises
  {
    exerciseName: "Deadlift",
    targetMuscle: "Back, Glutes, Hamstrings",
    equipmentNeeded: "Barbell",
    difficulty: "hard",
    instructions: "Stand with feet hip-width apart, barbell over mid-foot. Bend at the hips and knees to grip the bar, then stand up by extending hips and knees.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=op9kVnSso6Q"
  },
  {
    exerciseName: "Clean and Press",
    targetMuscle: "Full Body",
    equipmentNeeded: "Barbell or Dumbbells",
    difficulty: "hard",
    instructions: "Start with weight on the floor. In one motion, pull it up to your shoulders, then press it overhead. Return to starting position.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=5ym-lnqIe6o"
  },
  {
    exerciseName: "Thruster",
    targetMuscle: "Legs, Shoulders, Core",
    equipmentNeeded: "Barbell or Dumbbells",
    difficulty: "hard",
    instructions: "Hold weights at shoulder level, squat down, then as you stand, press the weights overhead in one fluid motion.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=L219ltL15zk"
  },
  {
    exerciseName: "Turkish Get-Up",
    targetMuscle: "Full Body, Core, Shoulders",
    equipmentNeeded: "Kettlebell or Dumbbell",
    difficulty: "hard",
    instructions: "Lie on your back holding a weight above one shoulder. Rise to a standing position while keeping the weight overhead, then reverse to return.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=jFK8FOiLa_M"
  },
  {
    exerciseName: "Kettlebell Swing",
    targetMuscle: "Glutes, Hamstrings, Core",
    equipmentNeeded: "Kettlebell",
    difficulty: "medium",
    instructions: "Stand with feet shoulder-width apart, kettlebell between feet. Hinge at the hips to swing the kettlebell between your legs, then thrust hips forward to swing it up to chest height.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=YSxHifyI6s8"
  },

  // Resistance Band Exercises
  {
    exerciseName: "Resistance Band Pull-Apart",
    targetMuscle: "Upper Back, Shoulders",
    equipmentNeeded: "Resistance Band",
    difficulty: "easy",
    instructions: "Hold a resistance band with both hands at shoulder height. Pull the band apart by moving your hands away from each other, then slowly return.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=G-0KMV0gFvY"
  },
  {
    exerciseName: "Resistance Band Squat",
    targetMuscle: "Legs, Glutes",
    equipmentNeeded: "Resistance Band",
    difficulty: "medium",
    instructions: "Stand on a resistance band with feet shoulder-width apart, holding the handles at shoulder level. Perform a squat, then return to standing.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=UY6-vKh5uRk"
  },
  {
    exerciseName: "Resistance Band Row",
    targetMuscle: "Back, Biceps",
    equipmentNeeded: "Resistance Band",
    difficulty: "medium",
    instructions: "Secure a resistance band at chest height. Hold the handles with arms extended, then pull the band toward your chest, squeezing your shoulder blades together.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=1LKzAIlF26o"
  },
  {
    exerciseName: "Resistance Band Chest Press",
    targetMuscle: "Chest, Triceps",
    equipmentNeeded: "Resistance Band",
    difficulty: "medium",
    instructions: "Wrap a resistance band around your back, holding the ends at chest level. Push forward, extending your arms in front of you, then return.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=xaTGgbZ0ECw"
  },
  {
    exerciseName: "Resistance Band Lateral Walk",
    targetMuscle: "Glutes, Hip Abductors",
    equipmentNeeded: "Resistance Band",
    difficulty: "medium",
    instructions: "Place a resistance band around your ankles or just above your knees. Step sideways while maintaining tension on the band, then step with the other foot.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=wx8YL1XWVCI"
  },

  // Bodyweight Exercises
  {
    exerciseName: "Bodyweight Squat",
    targetMuscle: "Quadriceps, Glutes",
    equipmentNeeded: "None",
    difficulty: "easy",
    instructions: "Stand with feet shoulder-width apart. Bend your knees and lower your hips as if sitting in a chair, keeping your chest up, then return to standing.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=aclHkVaku9U"
  },
  {
    exerciseName: "Glute Bridge",
    targetMuscle: "Glutes, Lower Back",
    equipmentNeeded: "None",
    difficulty: "easy",
    instructions: "Lie on your back with knees bent, feet flat on the floor. Lift your hips toward the ceiling, squeezing your glutes at the top, then lower back down.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=wPM8icPu6H8"
  },
  {
    exerciseName: "Bodyweight Calf Raise",
    targetMuscle: "Calves",
    equipmentNeeded: "None",
    difficulty: "easy",
    instructions: "Stand with feet hip-width apart. Rise up onto the balls of your feet, then lower your heels back down.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=gwLzBJYoWlI"
  },
  {
    exerciseName: "Pike Push-Up",
    targetMuscle: "Shoulders, Triceps",
    equipmentNeeded: "None",
    difficulty: "hard",
    instructions: "Start in a downward dog position with hips high. Bend your elbows to lower your head toward the ground, then push back up.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=sposDXWEB0A"
  },
  {
    exerciseName: "Inverted Row",
    targetMuscle: "Back, Biceps",
    equipmentNeeded: "Bar or Table",
    difficulty: "medium",
    instructions: "Position yourself under a bar or table, gripping it with hands. Pull your chest up to the bar, keeping your body straight, then lower back down.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=hXTc1mDnZCw"
  },

  // Mobility Exercises
  {
    exerciseName: "Hip Circles",
    targetMuscle: "Hip Mobility",
    equipmentNeeded: "None",
    difficulty: "easy",
    instructions: "Stand on one leg, raise the other knee to hip height. Move your raised knee in circles, then switch directions and legs.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=Lwy-oy2-jGk"
  },
  {
    exerciseName: "Shoulder Circles",
    targetMuscle: "Shoulder Mobility",
    equipmentNeeded: "None",
    difficulty: "easy",
    instructions: "Stand with arms at your sides. Roll your shoulders forward in circles, then backward.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=JaCy-IbG5jc"
  },
  {
    exerciseName: "Ankle Mobility",
    targetMuscle: "Ankle Mobility",
    equipmentNeeded: "None",
    difficulty: "easy",
    instructions: "Stand with one foot forward in a lunge position. Bend your front knee forward over your toes while keeping your heel on the ground.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=IikP_teeLkI"
  },
  {
    exerciseName: "Thoracic Spine Rotation",
    targetMuscle: "Upper Back Mobility",
    equipmentNeeded: "None",
    difficulty: "easy",
    instructions: "Get on all fours. Place one hand behind your head, rotate your upper body to that side, then rotate back down.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=Gwg8qZtYSY8"
  },
  {
    exerciseName: "World's Greatest Stretch",
    targetMuscle: "Full Body Mobility",
    equipmentNeeded: "None",
    difficulty: "medium",
    instructions: "Start in a lunge position. Place the hand opposite to your front leg on the ground, rotate your other arm toward the ceiling, then return to lunge and switch sides.",
    youtubeDemoLink: "https://www.youtube.com/watch?v=7oJnb2JXUwg"
  }
];

// Delete existing exercises
const seedDB = async () => {
  try {
    // Delete existing exercises
    await Exercise.deleteMany({});
    console.log('Deleted all existing exercises');

    // Insert new exercises
    await Exercise.insertMany(exercises);
    console.log(`Successfully seeded ${exercises.length} exercises`);
    
    // Disconnect from MongoDB
    mongoose.disconnect();
    console.log('MongoDB disconnected after seeding');
  } catch (err) {
    console.error('Error seeding database:', err);
    mongoose.disconnect();
    process.exit(1);
  }
};

// Run the seeding function
seedDB();
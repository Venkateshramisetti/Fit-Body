import React from 'react';

// Curated guide videos for exercises (YouTube embeds)
const videoMap = {
  'push-ups': 'https://www.youtube.com/embed/_l3ySVKYVJ8',
  'incline push-ups': 'https://www.youtube.com/embed/5VpZBzZHd1g',
  'bodyweight squats': 'https://www.youtube.com/embed/aclHkVaku9U',
  'squats': 'https://www.youtube.com/embed/aclHkVaku9U',
  'jump squats': 'https://www.youtube.com/embed/A-cFYW3q9fY',
  'romanian deadlifts': 'https://www.youtube.com/embed/2SHsk9AzdjA',
  'deadlifts': 'https://www.youtube.com/embed/op9kVnSso6Q',
  'bent over rows': 'https://www.youtube.com/embed/3GDAsFwbyA4',
  'dumbbell rows': 'https://www.youtube.com/embed/pYcpY20QaE8',
  'rows': 'https://www.youtube.com/embed/3GDAsFwbyA4',
  'lat pulldowns': 'https://www.youtube.com/embed/CAwf7n6Luuc',
  'pull-ups': 'https://www.youtube.com/embed/eGo4IYlbE5g',
  'shoulder press': 'https://www.youtube.com/embed/B-aVuyhvLHU',
  'overhead press': 'https://www.youtube.com/embed/B-aVuyhvLHU',
  'lateral raises': 'https://www.youtube.com/embed/3VcKaXpzqRo',
  'front raises': 'https://www.youtube.com/embed/0Z3IJ2M2a4A',
  'bicep curls': 'https://www.youtube.com/embed/ykJmrZ5v0Oo',
  'hammer curls': 'https://www.youtube.com/embed/ykJmrZ5v0Oo',
  'tricep dips': 'https://www.youtube.com/embed/dqQ95obgV-k',
  'tricep pushdowns': 'https://www.youtube.com/embed/vB5OHsJ3EME',
  'bench press': 'https://www.youtube.com/embed/rT7DgCr-3pg',
  'incline press': 'https://www.youtube.com/embed/aEbU8byWKfY',
  'dumbbell fly': 'https://www.youtube.com/embed/e6Pj0eVYV70',
  'chest fly': 'https://www.youtube.com/embed/e6Pj0eVYV70',
  'plank': 'https://www.youtube.com/embed/pSHjTRCQxIw',
  'plank with shoulder taps': 'https://www.youtube.com/embed/FSTfQ-VIsdM',
  'weighted plank': 'https://www.youtube.com/embed/pSHjTRCQxIw',
  'plank jacks': 'https://www.youtube.com/embed/KgE1OIi9Ehw',
  'russian twists': 'https://www.youtube.com/embed/wkD8rjkodUI',
  'mountain climbers': 'https://www.youtube.com/embed/cnyJqPZ3Rwg',
  'burpees': 'https://www.youtube.com/embed/auBLPXO8Fww',
  'lunges': 'https://www.youtube.com/embed/COKYKgQ8KR0',
  'step-ups': 'https://www.youtube.com/embed/QOVaHwm-Q6U',
  'glute bridges': 'https://www.youtube.com/embed/8bbE64NuDTU',
  'calf raises': 'https://www.youtube.com/embed/YbX7Wd8jQ-Q',
  'leg raises': 'https://www.youtube.com/embed/JJyo8zQkKvM',
  'wall sit': 'https://www.youtube.com/embed/yRXmG1QlnFU',
  'box jumps': 'https://www.youtube.com/embed/Up8eKuvbX7Q',
  'sprints': 'https://www.youtube.com/embed/zy-etU3H1Es',
  'jumping jacks': 'https://www.youtube.com/embed/iSSAk4XCsRA',
  'walking': 'https://www.youtube.com/embed/EZdKE6GzFco',
  'gentle walk': 'https://www.youtube.com/embed/EZdKE6GzFco',
  'yoga': 'https://www.youtube.com/embed/v7AYKMP6rOE',
  'yoga stretching': 'https://www.youtube.com/embed/v7AYKMP6rOE',
  'mobility drills': 'https://www.youtube.com/embed/o5o1SbzfUds',
  'foam rolling': 'https://www.youtube.com/embed/CZarrDodvoM',
  'cardio': 'https://www.youtube.com/embed/fFrs0cYf7Ta',
  'clean and press': 'https://www.youtube.com/embed/bvC_9E2l-M4',
  'push press': 'https://www.youtube.com/embed/6PvH3y7BkIs',
  "farmer's carry": 'https://www.youtube.com/embed/ePN2gqTnG30',
  'leg press': 'https://www.youtube.com/embed/ZFYfYfxM0W4'
};

const normalize = (name) => name?.toLowerCase()
  .replace(/[()]/g, '')
  .replace(/[^a-z0-9]+/g, ' ')
  .trim();

const pickVideoSrc = (exerciseName) => {
  const norm = normalize(exerciseName);
  if (!norm) return null;
  if (videoMap[norm]) return videoMap[norm];
  const matchKey = Object.keys(videoMap).find((k) => norm.includes(k));
  return matchKey ? videoMap[matchKey] : null;
};

const ExerciseMedia = ({ exerciseName }) => {
  const src = pickVideoSrc(exerciseName);
  return (
    <div className="rounded-lg border border-yellow-300 p-3 bg-gray-900 text-yellow-300">
      <div className="flex items-center justify-between mb-2">
        <span className="font-semibold">{exerciseName}</span>
        <span className="text-xs">Guide video</span>
      </div>
      {src ? (
        <div className="relative pt-[56.25%] rounded-lg overflow-hidden">
          <iframe
            className="absolute top-0 left-0 w-full h-full rounded-lg"
            src={src}
            title={`${exerciseName} guide`}
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      ) : (
        <div className="bg-gray-800 border border-yellow-300 rounded-lg p-6 text-center">
          <div className="text-2xl">▶️</div>
          <p className="mt-2 text-sm">Video coming soon</p>
        </div>
      )}
    </div>
  );
};

export default ExerciseMedia;
const cron = require('node-cron');
const { scheduleWeeklyRegeneration } = require('../controllers/planRegenerationController');

// Schedule the job to run every Sunday at midnight
const schedulePlanRegeneration = () => {
  console.log('Setting up weekly plan regeneration cron job');
  
  // Run every Sunday at 00:00 (midnight)
  cron.schedule('0 0 * * 0', async () => {
    console.log('Running weekly plan regeneration job');
    try {
      await scheduleWeeklyRegeneration();
      console.log('Weekly plan regeneration completed successfully');
    } catch (error) {
      console.error('Error in weekly plan regeneration job:', error);
    }
  });
};

module.exports = { schedulePlanRegeneration };
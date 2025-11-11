const cron = require('node-cron');
const planController = require('../controllers/planController');

// Schedule the job to run at midnight every day
// This will check for plans that are about to expire and regenerate them
const scheduleAutoRegeneration = () => {
  cron.schedule('0 0 * * *', async () => {
    console.log('Running auto-regeneration of workout plans...');
    try {
      const result = await planController.autoRegeneratePlans();
      console.log(`Auto-regeneration complete. ${result.count} plans processed.`);
    } catch (error) {
      console.error('Error in auto-regeneration cron job:', error);
    }
  });
  
  console.log('Auto-regeneration cron job scheduled');
};

module.exports = { scheduleAutoRegeneration };
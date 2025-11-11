const ProgressLog = require('../models/progressLog');
const UserProfile = require('../models/userProfile');
const WorkoutPlan = require('../models/workoutPlan');

// Log progress for AI workout plan
exports.logAIWorkoutProgress = async (req, res) => {
  try {
    const { userId, workoutType, exercises, bodyMetrics, notes } = req.body;

    // Create new progress log
    const progressLog = new ProgressLog({
      userId,
      workoutType,
      exercises,
      bodyMetrics,
      notes,
      workoutCompleted: true
    });

    await progressLog.save();

    // Update user profile with latest metrics
    if (bodyMetrics && bodyMetrics.weight) {
      await UserProfile.findOneAndUpdate(
        { userId },
        { 
          weight: bodyMetrics.weight,
          ...(bodyMetrics.bodyFatPercentage && { bodyFat: bodyMetrics.bodyFatPercentage })
        },
        { new: true }
      );
    }

    res.status(201).json({ 
      success: true, 
      message: 'Progress logged successfully', 
      data: progressLog 
    });
  } catch (error) {
    console.error('Error logging progress:', error);
    res.status(500).json({ success: false, message: 'Failed to log progress', error: error.message });
  }
};

// Get progress history for a user
exports.getProgressHistory = async (req, res) => {
  try {
    const { userId } = req.params;
    const { startDate, endDate, workoutType } = req.query;
    
    const query = { userId };
    
    // Add date range filter if provided
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }
    
    // Add workout type filter if provided
    if (workoutType) {
      query.workoutType = workoutType;
    }
    
    const progressLogs = await ProgressLog.find(query)
      .sort({ date: -1 })
      .limit(30);
      
    res.status(200).json({ 
      success: true, 
      count: progressLogs.length,
      data: progressLogs 
    });
  } catch (error) {
    console.error('Error fetching progress history:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch progress history', error: error.message });
  }
};

// Get progress summary for a user
exports.getProgressSummary = async (req, res) => {
  try {
    const { userId } = req.params;
    
    // Get latest progress log
    const latestLog = await ProgressLog.findOne({ userId })
      .sort({ date: -1 });
      
    // Get total workouts completed
    const totalWorkouts = await ProgressLog.countDocuments({ 
      userId, 
      workoutCompleted: true 
    });
    
    // Get workout plan completion rate
    const userPlans = await WorkoutPlan.find({ userId });
    const planIds = userPlans.map(plan => plan._id);
    
    const completedWorkouts = await ProgressLog.countDocuments({
      userId,
      workoutCompleted: true,
      planId: { $in: planIds }
    });
    
    const completionRate = userPlans.length > 0 
      ? (completedWorkouts / userPlans.length) * 100 
      : 0;
    
    // Get weight progress (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const weightLogs = await ProgressLog.find({
      userId,
      date: { $gte: thirtyDaysAgo },
      'bodyMetrics.weight': { $exists: true }
    }).sort({ date: 1 });
    
    const weightProgress = weightLogs.map(log => ({
      date: log.date,
      weight: log.bodyMetrics.weight
    }));
    
    res.status(200).json({
      success: true,
      data: {
        latestMetrics: latestLog?.bodyMetrics || {},
        totalWorkouts,
        completionRate,
        weightProgress
      }
    });
  } catch (error) {
    console.error('Error fetching progress summary:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch progress summary', error: error.message });
  }
};
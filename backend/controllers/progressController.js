const ProgressLog = require('../models/progressLog');

// Create a new progress log
exports.createProgressLog = async (req, res) => {
  try {
    const userId = req.user.id;
    const { workoutType, exercises, bodyMetrics, notes, workoutCompleted } = req.body;

    const newProgressLog = new ProgressLog({
      userId,
      workoutType,
      exercises,
      bodyMetrics,
      notes,
      workoutCompleted
    });

    await newProgressLog.save();
    return res.status(201).json(newProgressLog);
  } catch (error) {
    console.error('Error creating progress log:', error);
    return res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get all progress logs for a user
exports.getProgressLogs = async (req, res) => {
  try {
    const userId = req.user.id;
    const { startDate, endDate, workoutType, limit = 30 } = req.query;
    
    const query = { userId };
    
    // Add date range filter if provided
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }
    
    // Add workout type filter if provided
    if (workoutType) query.workoutType = workoutType;
    
    const progressLogs = await ProgressLog.find(query)
      .sort({ date: -1 })
      .limit(parseInt(limit));
      
    return res.status(200).json(progressLogs);
  } catch (error) {
    console.error('Error fetching progress logs:', error);
    return res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get a specific progress log
exports.getProgressLog = async (req, res) => {
  try {
    const userId = req.user.id;
    const logId = req.params.id;
    
    const progressLog = await ProgressLog.findOne({ _id: logId, userId });
    
    if (!progressLog) {
      return res.status(404).json({ message: 'Progress log not found' });
    }
    
    return res.status(200).json(progressLog);
  } catch (error) {
    console.error('Error fetching progress log:', error);
    return res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Update a progress log
exports.updateProgressLog = async (req, res) => {
  try {
    const userId = req.user.id;
    const logId = req.params.id;
    const { workoutType, exercises, bodyMetrics, notes, workoutCompleted } = req.body;
    
    const progressLog = await ProgressLog.findOne({ _id: logId, userId });
    
    if (!progressLog) {
      return res.status(404).json({ message: 'Progress log not found' });
    }
    
    // Update fields
    if (workoutType) progressLog.workoutType = workoutType;
    if (exercises) progressLog.exercises = exercises;
    if (bodyMetrics) progressLog.bodyMetrics = bodyMetrics;
    if (notes !== undefined) progressLog.notes = notes;
    if (workoutCompleted !== undefined) progressLog.workoutCompleted = workoutCompleted;
    
    await progressLog.save();
    return res.status(200).json(progressLog);
  } catch (error) {
    console.error('Error updating progress log:', error);
    return res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Delete a progress log
exports.deleteProgressLog = async (req, res) => {
  try {
    const userId = req.user.id;
    const logId = req.params.id;
    
    const progressLog = await ProgressLog.findOne({ _id: logId, userId });
    
    if (!progressLog) {
      return res.status(404).json({ message: 'Progress log not found' });
    }
    
    await ProgressLog.deleteOne({ _id: logId });
    return res.status(200).json({ message: 'Progress log deleted successfully' });
  } catch (error) {
    console.error('Error deleting progress log:', error);
    return res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get progress statistics
exports.getProgressStats = async (req, res) => {
  try {
    const userId = req.user.id;
    const { startDate, endDate, workoutType } = req.query;
    
    const query = { userId };
    
    // Add date range filter if provided
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }
    
    // Add workout type filter if provided
    if (workoutType) query.workoutType = workoutType;
    
    // Get all logs for the period
    const progressLogs = await ProgressLog.find(query).sort({ date: 1 });
    
    if (progressLogs.length === 0) {
      return res.status(200).json({
        totalWorkouts: 0,
        completedWorkouts: 0,
        completionRate: 0,
        weightProgress: [],
        bodyFatProgress: []
      });
    }
    
    // Calculate statistics
    const totalWorkouts = progressLogs.length;
    const completedWorkouts = progressLogs.filter(log => log.workoutCompleted).length;
    const completionRate = (completedWorkouts / totalWorkouts) * 100;
    
    // Extract weight and body fat data for charts
    const weightProgress = progressLogs.map(log => ({
      date: log.date,
      value: log.bodyMetrics.weight
    }));
    
    const bodyFatProgress = progressLogs
      .filter(log => log.bodyMetrics.bodyFatPercentage)
      .map(log => ({
        date: log.date,
        value: log.bodyMetrics.bodyFatPercentage
      }));
    
    return res.status(200).json({
      totalWorkouts,
      completedWorkouts,
      completionRate,
      weightProgress,
      bodyFatProgress
    });
  } catch (error) {
    console.error('Error fetching progress statistics:', error);
    return res.status(500).json({ message: 'Server error', error: error.message });
  }
};
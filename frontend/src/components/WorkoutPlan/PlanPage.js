import React from 'react';
import { useParams } from 'react-router-dom';
import PersonalizedWorkoutPlan from './PersonalizedWorkoutPlan';

const PlanPage = () => {
  const { goalType } = useParams();
  return <PersonalizedWorkoutPlan goalType={goalType} />;
};

export default PlanPage;
import React from 'react';
import { FaArrowRight, FaUtensils, FaSpa, FaStickyNote } from 'react-icons/fa';
import { useNavigate, Link } from 'react-router-dom';
import { useQuestionnaire } from '../../contexts/QuestionnaireContext';
import { useAuth } from '../../contexts/AuthContext';

const Hero = () => {
  const { startQuestionnaire } = useQuestionnaire();
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const handleStartFreeTrial = () => {
    // Direct to workouts/goal selection page
    navigate('/goals');
  };

  const handleContinueClick = () => {
    if (!currentUser) {
      navigate('/signup');
    } else {
      if (currentUser?.isFirstLogin) {
        startQuestionnaire();
      } else {
        navigate('/');
      }
    }
  };

  return (
    <section className="min-h-screen bg-dark text-white w-full">
      {/* Hero Banner */}
      <div className="w-full px-6 pt-12">
        <div className="relative overflow-hidden rounded-2xl bg-black border border-[#222] shadow-soft">
          {/* Decorative red overlay shapes (not images) */}
          <div className="pointer-events-none absolute inset-0 z-0">
            <div className="absolute -left-24 -top-24 w-96 h-96 rounded-[40px] rotate-12 bg-gradient-to-tr from-red-700/60 via-red-600/50 to-red-500/40 blur-3xl"></div>
            <div className="absolute left-20 top-10 w-72 h-72 rounded-[32px] -rotate-6 bg-gradient-to-br from-red-600/40 to-red-500/30 blur-2xl"></div>
            <div className="absolute right-24 -bottom-12 w-80 h-80 rounded-[36px] rotate-6 bg-gradient-to-tr from-red-700/50 via-red-600/40 to-red-500/30 blur-2xl"></div>
            <div className="absolute right-6 top-6 w-48 h-48 rounded-2xl rotate-45 bg-gradient-to-tr from-red-600/40 to-red-500/30 blur-xl"></div>
          </div>

          <div className="relative z-10 grid md:grid-cols-2 gap-8 items-center p-10 md:p-16">
            {/* Left: copy and buttons */}
            <div className="space-y-6">
              <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight">YOUR JOURNEY<br/>STARTS HERE</h1>
              <div className="flex flex-wrap gap-4 pt-2">
                <button onClick={handleStartFreeTrial} className="px-7 py-3.5 rounded-md bg-red-600 hover:bg-red-700 text-white font-semibold shadow-md">
                  START WORKOUT
                </button>
                <Link to="/about" className="px-7 py-3.5 rounded-md border border-red-500 text-white hover:bg-[#1a1a1a]">
                  LEARN MORE
                </Link>
              </div>
            </div>

            {/* Right: empty space after removing runner image */}
            <div className="min-h-[360px]"></div>
          </div>
        </div>
      </div>

      {/* Feature Cards */}
      <div className="w-full px-6 py-12">
        <div className="grid md:grid-cols-3 gap-8">
          {/* Diet Plans */}
          <Link to="/meals" className="group">
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-red-600 via-red-500 to-[#0b0b0b] p-8 border border-[#222] shadow-soft min-h-[240px] md:min-h-[280px]">
              <div className="flex items-center justify-center text-white text-4xl mb-4"><FaUtensils /></div>
              <h3 className="text-xl font-bold text-white">DIET PLANS</h3>
              <p className="text-gray-300">Nutritious meals, personalized</p>
              {/* Bottom-center red glow */}
              <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 w-32 h-10 bg-red-500 rounded-full blur-[24px] opacity-70"></div>
            </div>
          </Link>
          {/* Yoga */}
          <Link to="/yoga" className="group">
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-red-600 via-red-500 to-[#0b0b0b] p-8 border border-[#222] shadow-soft min-h-[240px] md:min-h-[280px]">
              <div className="flex items-center justify-center text-white text-4xl mb-4"><FaSpa /></div>
              <h3 className="text-xl font-bold text-white">YOGA</h3>
              <p className="text-gray-300">Mindfulness and flexibility</p>
              {/* Bottom-center red glow */}
              <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 w-32 h-10 bg-red-500 rounded-full blur-[24px] opacity-70"></div>
            </div>
          </Link>
          {/* Notes */}
          <Link to="/notes" className="group">
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-red-600 via-red-500 to-[#0b0b0b] p-8 border border-[#222] shadow-soft min-h-[240px] md:min-h-[280px]">
              <div className="flex items-center justify-center text-white text-4xl mb-4"><FaStickyNote /></div>
              <h3 className="text-xl font-bold text-white">NOTES</h3>
              <p className="text-gray-300">Mindfulness and flexibility</p>
              {/* Bottom-center red glow */}
              <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 w-32 h-10 bg-red-500 rounded-full blur-[24px] opacity-70"></div>
            </div>
          </Link>
        </div>
      </div>

      {/* Hidden button for continue flow (kept for existing logic) */}
      <div className="sr-only">
        <button onClick={handleContinueClick} className="px-4 py-2 bg-red-600">Continue</button>
      </div>
    </section>
  );
};

export default Hero;
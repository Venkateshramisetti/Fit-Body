import React from 'react';
import { Link } from 'react-router-dom';
import { FaDumbbell, FaHeartbeat, FaChartLine, FaUserFriends } from 'react-icons/fa';
import { useAuth } from '../../contexts/AuthContext';

const About = () => {
  const { currentUser } = useAuth();

  return (
    <div className="min-h-screen text-white" style={{ backgroundColor: '#131313' }}>
      {/* Hero */}
      <section className="text-white py-24 border-b border-[#222]" style={{ backgroundColor: '#131313' }}>
        <div className="max-w-7xl mx-auto px-6 text-center">
          <h1 className="text-4xl md:text-5xl font-bold">About FitBody</h1>
          <p className="mt-4 text-lg md:text-xl max-w-3xl mx-auto text-gray-300">
            FitBody is your trusted companion on the journey to a healthier, stronger you. Track progress, stay motivated, and achieve goals with personalized tools and insights.
          </p>
        </div>
      </section>

      {/* Mission */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
            <div>
              <h2 className="text-3xl font-bold">Our Mission</h2>
              <p className="mt-4 text-gray-300">
                We empower individuals to live healthy, active lives by providing motivating tools, personalized routines, and easy-to-follow plans. Whether you're just getting started or aiming for new personal bests, FitBody is with you at every step.
              </p>
            </div>
            <div className="bg-[#0f0f0f] border border-[#222] rounded-lg p-6 shadow-soft">
              <div className="flex items-start gap-4">
                <FaHeartbeat className="text-3xl" style={{ color: '#c51212' }} />
                <div>
                  <h3 className="text-xl font-semibold">Wellness First</h3>
                  <p className="text-gray-400">Your health and well-being are at the center of everything we build.</p>
                </div>
              </div>
              <div className="flex items-start gap-4 mt-6">
                <FaDumbbell className="text-3xl" style={{ color: '#c51212' }} />
                <div>
                  <h3 className="text-xl font-semibold">Strong Foundations</h3>
                  <p className="text-gray-400">We use proven methods to help you build lasting results.</p>
                </div>
              </div>
              <div className="flex items-start gap-4 mt-6">
                <FaChartLine className="text-3xl" style={{ color: '#c51212' }} />
                <div>
                  <h3 className="text-xl font-semibold">Progress You Can See</h3>
                  <p className="text-gray-400">Track your progress and stay motivated with smart analytics.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="text-3xl font-bold text-center">Why Choose FitBody</h2>
          <p className="mt-4 text-center text-gray-300 max-w-2xl mx-auto">
            Everything you need to stay on track, make progress, and enjoy the journey.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-10">
            <div className="bg-[#0f0f0f] border border-[#222] rounded-lg p-6 text-center shadow-soft">
              <FaDumbbell className="mx-auto text-4xl" style={{ color: '#c51212' }} />
              <h3 className="mt-4 text-xl font-semibold">Personalized Workouts</h3>
              <p className="mt-2 text-gray-400">Tailored routines that match your goals and fitness level.</p>
            </div>
            <div className="bg-[#0f0f0f] border border-[#222] rounded-lg p-6 text-center shadow-soft">
              <FaChartLine className="mx-auto text-4xl" style={{ color: '#c51212' }} />
              <h3 className="mt-4 text-xl font-semibold">Progress Tracking</h3>
              <p className="mt-2 text-gray-400">Visualize improvements over time with clear charts.</p>
            </div>
            <div className="bg-[#0f0f0f] border border-[#222] rounded-lg p-6 text-center shadow-soft">
              <FaUserFriends className="mx-auto text-4xl" style={{ color: '#c51212' }} />
              <h3 className="mt-4 text-xl font-semibold">Supportive Community</h3>
              <p className="mt-2 text-gray-400">Connect with people who share your goals and stay motivated.</p>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="text-3xl font-bold text-center">How It Works</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-10">
            <div className="bg-[#0f0f0f] border border-[#222] rounded-lg p-6">
              <h3 className="text-xl font-semibold">1. Set Your Goals</h3>
              <p className="mt-2 text-gray-400">Choose your fitness objectives and let FitBody guide your journey.</p>
            </div>
            <div className="bg-[#0f0f0f] border border-[#222] rounded-lg p-6">
              <h3 className="text-xl font-semibold">2. Follow a Plan</h3>
              <p className="mt-2 text-gray-400">Get structured routines crafted around your goals and schedule.</p>
            </div>
            <div className="bg-[#0f0f0f] border border-[#222] rounded-lg p-6">
              <h3 className="text-xl font-semibold">3. Track and Improve</h3>
              <p className="mt-2 text-gray-400">Measure progress and optimize with insights tailored to you.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-black text-white py-16 border-t border-[#222]">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <h2 className="text-3xl font-bold">Ready to Start Your Fitness Journey?</h2>
          <p className="mt-4 text-lg text-gray-300">Join FitBody today and take the first step toward a healthier you.</p>
          <div className="mt-6 flex items-center justify-center gap-4">
            {!currentUser && (
              <Link to="/signup" className="px-6 py-3 rounded-md text-white transition" style={{ backgroundColor: '#c51212' }} onMouseEnter={(e) => e.target.style.backgroundColor = '#a30f0f'} onMouseLeave={(e) => e.target.style.backgroundColor = '#c51212'}>Get Started</Link>
            )}
            <Link to="/contact" className="px-6 py-3 rounded-md border transition" style={{ borderColor: '#c51212', color: '#c51212' }} onMouseEnter={(e) => e.target.style.backgroundColor = '#1a1a1a'} onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}>Contact Us</Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default About;
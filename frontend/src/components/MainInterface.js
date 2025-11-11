import React from 'react';
import { useNavigate } from 'react-router-dom';
import { FaChevronRight } from 'react-icons/fa';

const MainInterface = () => {
  const navigate = useNavigate();

  const containers = [
    {
      id: 'cut-body',
      title: 'Cut Body',
      description: 'Achieve your weight loss goals with our specialized cutting program. Burn fat while maintaining muscle mass through targeted workouts and nutrition guidance.',
      image: 'https://images.unsplash.com/photo-1534430480872-3498386e7856?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
      gradient: 'from-green-900 to-black',
      textColor: 'text-green-400'
    },
    {
      id: 'bulk-body',
      title: 'Bulk Body',
      description: 'Build muscle mass and strength with our comprehensive bulking program. Pack on lean muscle through strategic training and nutrition planning.',
      image: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
      gradient: 'from-red-900 to-black',
      textColor: 'text-red-400'
    },
    {
      id: 'recomposition-body',
      title: 'Recomposition Body',
      description: 'Transform your body by simultaneously building muscle and losing fat. Our recomposition program is designed for those looking to improve body composition without extreme changes in weight.',
      image: 'https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?ixlib=rb-4.0.3&auto=format&fit=crop&w=500&q=80',
      gradient: 'from-yellow-900 to-black',
      textColor: 'text-yellow-400'
    }
  ];

  const handleContainerClick = (containerId) => {
    navigate(`/${containerId}`);
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white pt-16 pb-16">
      <div className="container mx-auto px-4">
        <h1 className="text-4xl font-bold text-center mb-8">Choose Your Fitness Goal</h1>

        {/* Scroll-snap stacked sections */}
        <div className="snap-y snap-mandatory overflow-y-auto h-[calc(100vh-12rem)] space-y-0">
          {containers.map((container, index) => (
            <section
              key={container.id}
              className={`relative overflow-hidden rounded-2xl snap-start min-h-[80vh] flex items-center transition-all duration-500 ease-in-out hover:shadow-xl hover:shadow-${container.id.split('-')[0]}-500/20`}
              style={{ animationDelay: `${index * 300}ms` }}
            >
              <div className={`absolute inset-0 bg-gradient-to-r ${container.gradient} opacity-90`}></div>

              <div className="grid grid-cols-1 md:grid-cols-2 items-center p-8 md:p-12 relative z-10 w-full">
                <div className="order-2 md:order-1 md:pr-8">
                  <h2 className={`text-3xl md:text-4xl font-bold mb-4 ${container.textColor}`}>{container.title}</h2>
                  <p className="text-gray-300 mb-6 text-lg md:text-xl">{container.description}</p>
                  <button
                    onClick={() => handleContainerClick(container.id)}
                    className={`flex items-center px-6 py-3 rounded-full bg-${container.id.split('-')[0]}-600 hover:bg-${container.id.split('-')[0]}-500 transition-colors duration-300 font-medium`}
                  >
                    Explore Program <FaChevronRight className="ml-2" size={18} />
                  </button>
                </div>

                <div className="order-1 md:order-2">
                  <div className="rounded-xl overflow-hidden shadow-2xl transform transition-transform duration-500 hover:scale-105">
                    <img
                      src={container.image}
                      alt={container.title}
                      className="w-full h-64 md:h-[55vh] object-cover object-center"
                    />
                  </div>
                </div>
              </div>
            </section>
          ))}
        </div>

        {/* Quick grid shortcuts */}
        <div className="mt-10">
          <h2 className="text-2xl font-semibold mb-4 text-center">Quick Access</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-gray-800 rounded-xl p-6 shadow-lg hover:shadow-gray-700/30 transition">
              <h3 className="text-xl font-bold mb-2 text-indigo-400">Yoga Sessions</h3>
              <p className="text-gray-300 mb-4">Stretch, breathe, and recover with curated yoga flows.</p>
              <button onClick={() => navigate('/yoga')} className="px-5 py-2 rounded-full bg-indigo-600 hover:bg-indigo-500">Go to Yoga</button>
            </div>
            <div className="bg-gray-800 rounded-xl p-6 shadow-lg hover:shadow-gray-700/30 transition">
              <h3 className="text-xl font-bold mb-2 text-emerald-400">Diet & Meals</h3>
              <p className="text-gray-300 mb-4">Balanced meal plans tailored to your fitness goals.</p>
              <button onClick={() => navigate('/meals')} className="px-5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500">Go to Meals</button>
            </div>
            <div className="bg-gray-800 rounded-xl p-6 shadow-lg hover:shadow-gray-700/30 transition">
              <h3 className="text-xl font-bold mb-2 text-yellow-300">Your Notes</h3>
              <p className="text-gray-300 mb-4">Track progress and insights with your private notes.</p>
              <button onClick={() => navigate('/notes')} className="px-5 py-2 rounded-full bg-yellow-500 hover:bg-yellow-400 text-black">Go to Notes</button>
            </div>
            <div className="bg-gray-800 rounded-xl p-6 shadow-lg hover:shadow-gray-700/30 transition">
              <h3 className="text-xl font-bold mb-2 text-purple-400">Goal Workouts</h3>
              <p className="text-gray-300 mb-4">View specialized workout plans for your fitness goals.</p>
              <button onClick={() => navigate('/goal-workouts')} className="px-5 py-2 rounded-full bg-purple-600 hover:bg-purple-500">View Workouts</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MainInterface;
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { FaUserCircle } from 'react-icons/fa';

const Header = () => {
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [userGoal, setUserGoal] = useState('');
  const [showWelcomeToast, setShowWelcomeToast] = useState(false);
  const [welcomeName, setWelcomeName] = useState('');

  useEffect(() => {
    const storedGoal = localStorage.getItem('userFitnessGoal');
    if (storedGoal) setUserGoal(storedGoal);
  }, []);

  useEffect(() => {
    if (currentUser) {
      const shouldShow = localStorage.getItem('showWelcomeToast') === 'true';
      const storedName = localStorage.getItem('welcomeName') || currentUser.name || '';
      if (shouldShow) {
        setWelcomeName(storedName);
        setShowWelcomeToast(true);
        const t = setTimeout(() => {
          setShowWelcomeToast(false);
          localStorage.removeItem('showWelcomeToast');
          localStorage.removeItem('welcomeName');
        }, 10000);
        return () => clearTimeout(t);
      }
    }
  }, [currentUser]);

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const usernameFirstLetter = currentUser?.name ? currentUser.name.charAt(0).toUpperCase() : '';
  const toggleMenu = () => setMenuOpen((prev) => !prev);
  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="relative z-50 bg-black text-white px-6 py-4 flex items-center justify-between shadow-soft w-full">
      <div className="flex items-center gap-3">
        <Link to="/" className="flex items-center space-x-2">
          <img src="/assets/logo-fitbody.png" alt="FitBody Logo" className="h-12 w-auto select-none" />
          {/* <span className="text-xl font-bold" style={{ color: '#c51212' }}>FitBody</span> */}
        </Link>
      </div>
      <nav>
        <ul className="flex items-center gap-6">
          <li>
            <Link to={currentUser ? "/home" : "/"} className="text-white hover:text-[#c51616] transition text-base">Home</Link>
          </li>
          <li>
            <Link to="/about" className="text-white hover:text-[#c51616] transition text-base">About</Link>
          </li>
          <li>
            <Link to="/contact" className="text-white hover:text-[#c51616] transition text-base">Contact</Link>
          </li>
          {currentUser ? (
            <li className="relative">
              <button className="w-10 h-10 rounded-full bg-[#1a1a1a] flex items-center justify-center" style={{boxShadow: '0 0 0 2px #c51616 inset'}} onClick={toggleMenu} aria-haspopup="true" aria-expanded={menuOpen}>
                <span className="text-brand-400 font-bold text-base">{usernameFirstLetter || <FaUserCircle className="text-brand-400 text-xl" />}</span>
              </button>
              {showWelcomeToast && (
                <div className="absolute right-0 top-12 z-50 bg-[#151515] text-white border border-brand-600 px-3 py-2 rounded-md shadow-soft">Welcome {welcomeName}</div>
              )}
              {menuOpen && (
                <div className="absolute right-0 top-12 z-50 bg-[#0f0f0f] text-white border border-[#222] rounded-lg min-w-[180px] shadow-soft">
                  <div className="px-3 py-2 font-semibold border-b border-[#222]">{currentUser.name}</div>
                  <Link to="/profile" className="block px-3 py-2 hover:bg-[#1a1a1a] hover:text-[#c51616]" onClick={closeMenu}>Profile</Link>
                  <button className="block w-full text-left px-3 py-2 hover:bg-[#1a1a1a] hover:text-[#c51616]" onClick={() => { closeMenu(); handleLogout(); }}>Logout</button>
                </div>
              )}
            </li>
          ) : (
            <>
              <li>
                <Link to="/login" className="px-4 py-2 rounded-md text-white transition" style={{ backgroundColor: '#c51616' }} onMouseEnter={(e) => e.target.style.backgroundColor = '#a81414'} onMouseLeave={(e) => e.target.style.backgroundColor = '#c51616'}>Login</Link>
              </li>
              <li>
                <Link to="/signup" className="px-4 py-2 rounded-md text-white transition" style={{ backgroundColor: '#c51616' }} onMouseEnter={(e) => e.target.style.backgroundColor = '#a81414'} onMouseLeave={(e) => e.target.style.backgroundColor = '#c51616'}>Sign Up</Link>
              </li>
            </>
          )}
        </ul>
      </nav>
    </header>
  );
};

export default Header;
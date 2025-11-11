import React from 'react';
import { FaFacebook, FaInstagram, FaTwitter } from 'react-icons/fa';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="bg-black text-white mt-12">
      <div className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-[#222]">
        <div>
          <h3 className="text-xl font-semibold">FitBody</h3>
          <p className="mt-3 text-sm text-gray-300">Your ultimate fitness companion. Track progress, stay motivated, and achieve goals with personalized plans and insights.</p>
        </div>
        <div>
          <h3 className="text-xl font-semibold">Quick Links</h3>
          <ul className="mt-3 space-y-2">
            <li><Link to="/goals" className="hover:text-[#c51616] transition">Home</Link></li>
            <li><Link to="/about" className="hover:text-[#c51616] transition">About Us</Link></li>
            <li><Link to="/contact" className="hover:text-[#c51616] transition">Contact Us</Link></li>
            <li><Link to="/profile" className="hover:text-[#c51616] transition">Profile</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-xl font-semibold">Follow Us</h3>
          <div className="mt-3 flex items-center gap-4">
            <a href="https://facebook.com" target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="text-gray-300 hover:text-[#c51616] transition"><FaFacebook /></a>
            <a href="https://twitter.com" target="_blank" rel="noopener noreferrer" aria-label="Twitter" className="text-gray-300 hover:text-[#c51616] transition"><FaTwitter /></a>
            <a href="https://instagram.com" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="text-gray-300 hover:text-[#c51616] transition"><FaInstagram /></a>
          </div>
        </div>
      </div>
      <div className="border-t border-[#222]">
        <div className="max-w-7xl mx-auto px-6 py-4 text-center text-gray-400 text-sm">&copy; {new Date().getFullYear()} FitBody. All rights reserved.</div>
      </div>
    </footer>
  );
};

export default Footer;
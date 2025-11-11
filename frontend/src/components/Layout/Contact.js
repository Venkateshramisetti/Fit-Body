import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { FaEnvelope, FaPhone, FaMapMarkerAlt } from 'react-icons/fa';
import { useAuth } from '../../contexts/AuthContext';

const Contact = () => {
  const { currentUser } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.subject || !formData.message) {
      setErrorMessage('Please fill all required fields');
      return;
    }
    const emailRegex = /^[\w.-]+@([\w-]+\.)+[\w-]{2,4}$/;
    if (!emailRegex.test(formData.email)) {
      setErrorMessage('Please enter a valid email address');
      return;
    }
    try {
      setIsSubmitting(true);
      setErrorMessage('');
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message || 'Failed to submit contact');
      setSuccessMessage('Your message has been sent successfully! We will get back to you soon.');
      setFormData({ name: '', email: '', subject: '', message: '' });
      setTimeout(() => setSuccessMessage(''), 5000);
    } catch (error) {
      setErrorMessage(error.message || 'Failed to send message. Please try again later.');
      console.error('Contact form submission error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark text-white">
      {/* Hero */}
      <section className="bg-black text-white py-16 text-center border-b border-[#222]">
        <div className="max-w-7xl mx-auto px-6">
          <h1 className="text-4xl font-bold">Get In Touch</h1>
          <p className="text-lg mt-2 text-gray-300">Have questions or need support? We're here to help!</p>
        </div>
      </section>

      {/* Contact Info */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-6">
            <div className="rounded-xl border border-[#222] bg-[#0f0f0f] p-6 text-center shadow-soft">
              <div className="w-16 h-16 rounded-full flex items-center justify-center text-white mx-auto mb-3" style={{ backgroundColor: '#c51212' }}>
                <FaEnvelope size={24} />
              </div>
              <h3 className="font-semibold">Email Us</h3>
              <p className="text-gray-300">support@fitbody.com</p>
              <p className="text-gray-400 text-sm">Mon-Fri: 9am-6pm</p>
            </div>
            <div className="rounded-xl border border-[#222] bg-[#0f0f0f] p-6 text-center shadow-soft">
              <div className="w-16 h-16 rounded-full flex items-center justify-center text-white mx-auto mb-3" style={{ backgroundColor: '#c51212' }}>
                <FaPhone size={24} />
              </div>
              <h3 className="font-semibold">Call Us</h3>
              <p className="text-gray-300">+1 (555) 123-4567</p>
              <p className="text-gray-400 text-sm">Mon-Fri: 10am-4pm</p>
            </div>
            <div className="rounded-xl border border-[#222] bg-[#0f0f0f] p-6 text-center shadow-soft">
              <div className="w-16 h-16 rounded-full flex items-center justify-center text-white mx-auto mb-3" style={{ backgroundColor: '#c51212' }}>
                <FaMapMarkerAlt size={24} />
              </div>
              <h3 className="font-semibold">Our Location</h3>
              <p className="text-gray-300">123 Fitness Street, Healthy City</p>
              <p className="text-gray-400 text-sm">Visit by appointment only</p>
            </div>
          </div>
        </div>
      </section>

      {/* Contact Form */}
      <section className="py-16">
        <div className="max-w-3xl mx-auto px-6">
          <div className="rounded-xl border border-[#222] bg-[#0f0f0f] p-6 shadow-soft">
            <div className="text-center">
              <h2 className="text-2xl font-semibold">Send Us a Message</h2>
              <p className="text-gray-400 mt-2">Fill out the form below and our team will get back to you soon.</p>
            </div>

            {successMessage && (
              <div className="mt-4 rounded-md border border-green-300 bg-green-100 text-green-800 p-3 text-center">
                <p>{successMessage}</p>
              </div>
            )}

            {errorMessage && (
              <div className="mt-4 rounded-md border border-red-300 bg-red-100 text-red-800 p-3 text-center">
                <p>{errorMessage}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium">Name *</label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Your full name"
                    className="mt-1 w-full rounded-md border p-2 bg-white text-black focus:outline-none focus:ring-2" style={{ '--tw-ring-color': '#c51212' }}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium">Email *</label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Your email address"
                    className="mt-1 w-full rounded-md border p-2 bg-white text-black focus:outline-none focus:ring-2" style={{ '--tw-ring-color': '#c51212' }}
                    required
                  />
                </div>
              </div>

              <div className="mt-4">
                <label htmlFor="subject" className="block text-sm font-medium">Subject *</label>
                <input
                  type="text"
                  id="subject"
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  placeholder="What is this about?"
                  className="mt-1 w-full rounded-md border p-2 bg-white text-black focus:outline-none focus:ring-2" style={{ '--tw-ring-color': '#c51212' }}
                  required
                />
              </div>

              <div className="mt-4">
                <label htmlFor="message" className="block text-sm font-medium">Message *</label>
                <textarea
                  id="message"
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  placeholder="How can we help you?"
                  className="mt-1 w-full rounded-md border p-2 bg-white text-black focus:outline-none focus:ring-2" style={{ '--tw-ring-color': '#c51212' }}
                  rows="5"
                  required
                ></textarea>
              </div>

              <div className="mt-6">
                <button
                  type="submit"
                  className="w-full px-5 py-2 rounded-md text-white disabled:bg-gray-600" style={{ backgroundColor: '#c51212' }} onMouseEnter={(e) => e.target.style.backgroundColor = '#a30f0f'} onMouseLeave={(e) => e.target.style.backgroundColor = '#c51212'}
                  disabled={isSubmitting}
                >
                  {isSubmitting ? 'Sending...' : 'Send Message'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="text-2xl font-semibold">Frequently Asked Questions</h2>
          <div className="mt-6 grid md:grid-cols-2 gap-6">
            <div className="rounded-xl border-l-4 bg-[#0f0f0f] p-4" style={{ borderLeftColor: '#c51212' }}>
              <h3 className="font-semibold">How do I get started with FitBody?</h3>
              <p className="text-gray-400 mt-1">Sign up, complete the fitness questionnaire, and get a personalized plan based on your goals.</p>
            </div>
            <div className="rounded-xl border-l-4 bg-[#0f0f0f] p-4" style={{ borderLeftColor: '#c51212' }}>
              <h3 className="font-semibold">Can I change my fitness plan?</h3>
              <p className="text-gray-400 mt-1">Absolutely! Update your goals and preferences anytime, and we’ll adjust your plan accordingly.</p>
            </div>
            <div className="rounded-xl border-l-4 bg-[#0f0f0f] p-4" style={{ borderLeftColor: '#c51212' }}>
              <h3 className="font-semibold">How often should I work out?</h3>
              <p className="text-gray-400 mt-1">We recommend a frequency during onboarding that fits your lifestyle.</p>
            </div>
            <div className="rounded-xl border-l-4 bg-[#0f0f0f] p-4" style={{ borderLeftColor: '#c51212' }}>
              <h3 className="font-semibold">Do I need gym equipment?</h3>
              <p className="text-gray-400 mt-1">Not necessarily! We offer at-home and gym-based plans. Specify your equipment availability during onboarding.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-black text-white py-16 border-t border-[#222]">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <h2 className="text-2xl font-semibold">Ready to Transform Your Fitness Journey?</h2>
          <p className="mt-2 text-gray-300">Join thousands of users who achieved their goals with FitBody.</p>
          <div className="mt-6 flex items-center justify-center gap-4">
            {!currentUser && (
              <Link to="/signup" className="px-6 py-3 rounded-md text-white" style={{ backgroundColor: '#c51212' }} onMouseEnter={(e) => e.target.style.backgroundColor = '#a30f0f'} onMouseLeave={(e) => e.target.style.backgroundColor = '#c51212'}>Get Started</Link>
            )}
            <Link to="/about" className="px-6 py-3 rounded-md border" style={{ borderColor: '#c51212', color: '#c51212' }} onMouseEnter={(e) => e.target.style.backgroundColor = '#1a1a1a'} onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}>Learn More</Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Contact;
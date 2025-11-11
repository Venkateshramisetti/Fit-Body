const ContactMessage = require('../models/contactMessage');

exports.submitContact = async (req, res) => {
  try {
    const { name, email, subject, message } = req.body;

    if (!name || !email || !subject || !message) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }

    const emailRegex = /^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ success: false, message: 'Invalid email address.' });
    }

    const saved = await ContactMessage.create({ name, email, subject, message });

    res.status(201).json({ success: true, message: 'Message received.', data: { id: saved._id } });
  } catch (error) {
    console.error('Contact submit error:', error.message);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};
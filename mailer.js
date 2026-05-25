const nodemailer = require('nodemailer');
require('dotenv').config();

// Create the reusable transporter object using SMTP transport
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: parseInt(process.env.EMAIL_PORT) || 587,
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Verify the connection configuration is working
transporter.verify((error, success) => {
  if (error) {
    console.error('❌ Mailer configuration error:', error.message);
  } else {
    console.log('📧 Mailer is ready to send secure emails');
  }
});

module.exports = transporter
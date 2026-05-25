const { Worker } = require('bullmq');
const IORedis = require('ioredis');
const db = require('./db');
const transporter = require('./mailer'); // 🚀 Import the mailer
require('dotenv').config();

const connection = new IORedis({
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  maxRetriesPerRequest: null,
});

const worker = new Worker('notification-stream', async (job) => {
  const { notificationId, userId, templateSlug, metadata } = job.data;
  
  console.log(`\n🚚 Processing notification job ${job.id}...`);

  try {
    // 1. Fetch user email from DB
    const userRes = await db.query('SELECT email, full_name FROM users WHERE id = $1', [userId]);
    if (userRes.rows.length === 0) throw new Error(`User ${userId} not found`);
    const user = userRes.rows[0];

    // 2. Fetch template details from DB
    const templateRes = await db.query(
      'SELECT subject, body_text FROM notification_templates WHERE slug = $1', 
      [templateSlug]
    );
    if (templateRes.rows.length === 0) throw new Error(`Template ${templateSlug} not found`);
    const template = templateRes.rows[0];

    // 3. Personalize the message text dynamically using metadata
    let personalizedBody = template.body_text;
    if (metadata && metadata.name) {
      // Replaces placeholders like {{name}} with the actual name from the metadata
      personalizedBody = personalizedBody.replace('{{name}}', metadata.name);
    }

    // 4. Send the actual email via Nodemailer
    const mailOptions = {
      from: '"Notification Gateway" <no-reply@gateway.com>',
      to: user.email, 
      subject: template.subject,
      text: personalizedBody, 
    };

    const info = await transporter.sendMail(mailOptions);
    console.log(`📨 Email sent successfully! Message ID: ${info.messageId}`);
    console.log(`🔗 Preview URL: ${nodemailer.getTestMessageUrl(info)}`);

    // 5. Update PostgreSQL status to 'sent'
    await db.query(
      'UPDATE "notification_logs" SET "status" = $1, "updated_at" = NOW() WHERE "id" = $2',
      ['sent', notificationId]
    );

    console.log(`✅ Notification ${notificationId} marked as SENT in database.`);

  } catch (err) {
    console.error(`❌ Processing Error for job ${job.id}:`, err.message);
    
    // Update DB status to 'failed' if something goes wrong
    await db.query(
      'UPDATE "notification_logs" SET "status" = $1, "error_message" = $2, "updated_at" = NOW() WHERE "id" = $3',
      ['failed', err.message, notificationId]
    );
    
    throw err; 
  }
}, { connection });

// Add this at the very top under your imports to avoid reference errors if needed
const nodemailer = require('nodemailer');

worker.on('ready', () => {
  console.log('👷 Worker is online and waiting for jobs...');
});
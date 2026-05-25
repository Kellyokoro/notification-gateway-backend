const express = require('express')
const db = require('./db')
const { notificationQueue } = require('./queue')
const { transporter } = require('./mailer')
 
const app = express()
app.use(express.json())

app.get('/status', (req, res) => {
  res.json({ server: 'running', database: 'connected' });
});



app.post('/v1/notify', async (req, res) => {
  const { userId, templateSlug, metadata } = req.body;

  try {
    // 1. Get the Template ID from SQL
    const templateRes = await db.query(
      'SELECT id FROM notification_templates WHERE slug = $1', 
      [templateSlug]
    );

    if (templateRes.rows.length === 0) {
      return res.status(404).json({ error: 'Template not found' });
    }

    const templateId = templateRes.rows[0].id

    // 2. Create the Log entry (Fix: Removed table prefix from RETURNING)
    const logRes = await db.query(
      'INSERT INTO notification_logs (user_id, template_id, metadata) VALUES ($1, $2, $3) RETURNING id',
      [userId, templateId, metadata]
    )

    const notificationId = logRes.rows[0].id
    // 🚀 NEW: Add the job to BullMQ
await notificationQueue.add('send-notification', {
  notificationId,
      userId,
      templateSlug,
      metadata
}, {
  attempts: 3, // Retry up to 3 times if it fails
      backoff: {
        type: 'exponential',
        delay: 2000 // Start with a 2-second delay, then 4s, then 8s...
      },
      removeOnComplete: true, // 🧹 Memory management: clean up Redis when done
      removeOnFail: false    // Keep failed jobs in Redis history for debugging
    })


res.status(202).json({
      success: true,
      message: 'Notification queued in Redis',
      notificationId
    })

    // 3. Respond immediately
    res.status(202).json({ 
      message: 'Notification queued', 
      notificationId: logRes.rows[0].id 
    })



  } catch (err) {
    console.error("SQL Error:", err.message);
    // Fixed: Removed the trailing comma that was after the .json() block
    res.status(500).json({ 
      error: 'Database Error', 
      message: err.message,
      detail: err.detail
    });
  } 
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`🚀 Gateway running on http://localhost:${PORT}`);
});
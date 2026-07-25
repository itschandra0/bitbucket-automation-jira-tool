require('dotenv').config();
const express = require('express');
const logger = require('./utils/logger');
const jiraWebhookRouter = require('./routes/jira-webhook');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Jira webhook routes
app.use('/webhook/jira', jiraWebhookRouter);

// Error handling middleware
app.use((err, req, res, next) => {
  logger.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error', message: err.message });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Start server
if (process.env.NODE_ENV !== 'lambda') {
  app.listen(PORT, () => {
    logger.info(`Jira-Bitbucket Automation Service listening on port ${PORT}`);
  });
}

module.exports = app;

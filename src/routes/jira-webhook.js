const express = require('express');
const router = express.Router();
const logger = require('../utils/logger');
const automationEngine = require('../automation-engine');
const jiraService = require('../services/jira-service');

router.post('/', async (req, res) => {
  try {
    logger.info('Received Jira webhook event');
    const signature = req.headers['x-hub-signature-256'];
    if (process.env.JIRA_WEBHOOK_SECRET && signature) {
      const bodyString = JSON.stringify(req.body);
      const isValid = jiraService.verifyWebhookSignature(bodyString, signature);
      if (!isValid) {
        logger.warn('Invalid webhook signature');
        return res.status(401).json({ error: 'Invalid signature' });
      }
    }
    if (!req.body.issue) {
      logger.warn('Webhook payload missing issue data');
      return res.status(400).json({ error: 'Missing issue data in payload' });
    }
    const result = await automationEngine.processJiraWebhook(req.body);
    logger.info('Webhook processing result:', result);
    res.status(200).json({ success: true, message: 'Webhook received and processed', result });
  } catch (error) {
    logger.error('Webhook processing error:', error);
    res.status(200).json({ success: false, error: error.message });
  }
});

router.get('/', (req, res) => {
  res.json({ status: 'webhook_endpoint_healthy', timestamp: new Date().toISOString() });
});

module.exports = router;

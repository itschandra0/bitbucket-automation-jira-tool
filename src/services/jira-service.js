const axios = require('axios');
const logger = require('../utils/logger');

class JiraService {
  constructor() {
    this.baseURL = process.env.JIRA_HOST;
    this.username = process.env.JIRA_USERNAME;
    this.apiToken = process.env.JIRA_API_TOKEN;
    this.projectKey = process.env.JIRA_PROJECT_KEY;
  }

  getClient() {
    return axios.create({
      baseURL: this.baseURL,
      auth: {
        username: this.username,
        password: this.apiToken,
      },
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    });
  }

  async getIssue(issueKey) {
    try {
      logger.info(`Fetching Jira issue: ${issueKey}`);
      const client = this.getClient();
      const response = await client.get(`/rest/api/3/issues/${issueKey}`);
      return response.data;
    } catch (error) {
      logger.error(`Failed to fetch Jira issue ${issueKey}:`, error.message);
      throw error;
    }
  }

  async updateIssueStatus(issueKey, statusName) {
    try {
      logger.info(`Updating Jira issue ${issueKey} status to: ${statusName}`);
      const client = this.getClient();
      const transitionId = await this.getTransitionId(issueKey, statusName);
      await client.post(`/rest/api/3/issues/${issueKey}/transitions`, {
        transition: { id: transitionId },
      });
      logger.info(`Successfully updated ${issueKey} to ${statusName}`);
      return true;
    } catch (error) {
      logger.error(`Failed to update Jira issue status:`, error.message);
      throw error;
    }
  }

  async getTransitionId(issueKey, statusName) {
    try {
      const client = this.getClient();
      const response = await client.get(`/rest/api/3/issues/${issueKey}/transitions`);
      const transition = response.data.transitions.find(
        t => t.to.name.toLowerCase() === statusName.toLowerCase()
      );
      if (!transition) {
        throw new Error(`No transition found to status: ${statusName}`);
      }
      return transition.id;
    } catch (error) {
      logger.error(`Failed to get transition ID:`, error.message);
      throw error;
    }
  }

  async addComment(issueKey, comment) {
    try {
      logger.info(`Adding comment to Jira issue ${issueKey}`);
      const client = this.getClient();
      await client.post(`/rest/api/3/issues/${issueKey}/comments`, {
        body: {
          type: 'doc',
          version: 1,
          content: [{
            type: 'paragraph',
            content: [{ type: 'text', text: comment }],
          }],
        },
      });
      logger.info(`Successfully added comment to ${issueKey}`);
      return true;
    } catch (error) {
      logger.error(`Failed to add comment to Jira issue:`, error.message);
      throw error;
    }
  }

  getCustomFieldValue(issue, fieldId) {
    try {
      return issue.fields[fieldId];
    } catch (error) {
      logger.warn(`Failed to get custom field ${fieldId}:`, error.message);
      return null;
    }
  }

  verifyWebhookSignature(payload, signature) {
    try {
      const crypto = require('crypto');
      const secret = process.env.JIRA_WEBHOOK_SECRET;
      const hash = crypto.createHmac('sha256', secret).update(payload).digest('hex');
      return hash === signature;
    } catch (error) {
      logger.error('Failed to verify webhook signature:', error.message);
      return false;
    }
  }
}

module.exports = new JiraService();

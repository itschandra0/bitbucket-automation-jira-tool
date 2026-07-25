const logger = require('./utils/logger');
const jiraService = require('./services/jira-service');
const bitbucketService = require('./services/bitbucket-service');
const approvalValidator = require('./validators/approval-validator');
const { ISSUE_TYPE, ISSUE_STATUS } = require('./config/constants');
const { v4: uuidv4 } = require('uuid');

class AutomationEngine {
  constructor() {
    this.customFieldConfig = {
      managerApprovalField: process.env.CUSTOM_FIELD_MANAGER_APPROVAL || 'customfield_10001',
      accessTypeField: process.env.CUSTOM_FIELD_ACCESS_TYPE || 'customfield_10002',
      bitbucketUserField: process.env.CUSTOM_FIELD_BITBUCKET_USER || 'customfield_10003',
      repositoriesField: process.env.CUSTOM_FIELD_REPOSITORIES || 'customfield_10004',
    };
  }

  async processJiraWebhook(webhookPayload) {
    const executionId = uuidv4();
    const startTime = Date.now();
    try {
      logger.info(`[${executionId}] Processing Jira webhook event`);
      const issue = webhookPayload.issue;
      const issueKey = issue.key;
      const issueType = issue.fields.issuetype.name;
      if (issueType !== ISSUE_TYPE) {
        logger.info(`[${executionId}] Issue type is '${issueType}', not '${ISSUE_TYPE}'. Skipping.`);
        return { processed: false, reason: 'Not a Bitbucket Access request' };
      }
      logger.info(`[${executionId}] Processing Bitbucket Access request: ${issueKey}`);
      const fullIssue = await jiraService.getIssue(issueKey);
      const validation = approvalValidator.validateAll(fullIssue, this.customFieldConfig);
      if (!validation.valid) {
        logger.warn(`[${executionId}] Validation failed: ${validation.message}`);
        return await this.handleValidationFailure(issueKey, validation.message, executionId);
      }
      return await this.processAccess(issueKey, validation.data, executionId);
    } catch (error) {
      logger.error(`[${executionId}] Automation error:`, error);
      return { success: false, error: error.message, executionId };
    } finally {
      const duration = Date.now() - startTime;
      logger.info(`[${executionId}] Execution completed in ${duration}ms`);
    }
  }

  async handleValidationFailure(issueKey, errorMessage, executionId) {
    try {
      logger.info(`[${executionId}] Updating issue ${issueKey} to "On Hold" status`);
      await jiraService.updateIssueStatus(issueKey, ISSUE_STATUS.ON_HOLD);
      const comment = `Automation unable to process request: ${errorMessage}`;
      await jiraService.addComment(issueKey, comment);
      logger.info(`[${executionId}] Issue ${issueKey} marked as "On Hold"`);
      return { processed: true, status: 'validation_failed', issueKey, reason: errorMessage, executionId };
    } catch (error) {
      logger.error(`[${executionId}] Failed to handle validation failure:`, error.message);
      return { processed: false, error: error.message, executionId };
    }
  }

  async processAccess(issueKey, validatedData, executionId) {
    try {
      logger.info(`[${executionId}] Processing access for ${validatedData.bitbucketUser}`);
      const { bitbucketUser, repositories, accessType } = validatedData;
      const results = [];
      await jiraService.updateIssueStatus(issueKey, ISSUE_STATUS.IN_PROGRESS);
      logger.info(`[${executionId}] Issue updated to "In Progress"`);
      for (const repo of repositories) {
        try {
          logger.info(`[${executionId}] Adding user ${bitbucketUser} to repository ${repo}`);
          const result = await bitbucketService.addUserToRepository(repo, bitbucketUser, accessType);
          results.push({ repository: repo, success: result.success, action: result.action });
          logger.info(`[${executionId}] Successfully processed ${repo}`);
        } catch (error) {
          logger.error(`[${executionId}] Failed to process ${repo}:`, error.message);
          results.push({ repository: repo, success: false, error: error.message });
        }
      }
      const allSuccessful = results.every(r => r.success);
      if (allSuccessful) {
        await jiraService.updateIssueStatus(issueKey, ISSUE_STATUS.DONE);
        const successComment = `✅ Bitbucket access successfully provisioned! User: ${bitbucketUser}, Access: ${accessType}`;
        await jiraService.addComment(issueKey, successComment);
        logger.info(`[${executionId}] Issue ${issueKey} marked as "Done"`);
        return { success: true, processed: true, issueKey, results, executionId };
      } else {
        const partialComment = `⚠️ Partially processed. Some repositories failed.`;
        await jiraService.addComment(issueKey, partialComment);
        await jiraService.updateIssueStatus(issueKey, ISSUE_STATUS.ON_HOLD);
        logger.warn(`[${executionId}] Issue ${issueKey} partially processed`);
        return { success: false, processed: true, issueKey, results, executionId };
      }
    } catch (error) {
      logger.error(`[${executionId}] Error processing access:`, error.message);
      try {
        const errorComment = `❌ Error: ${error.message}`;
        await jiraService.addComment(issueKey, errorComment);
        await jiraService.updateIssueStatus(issueKey, ISSUE_STATUS.ON_HOLD);
      } catch (commentError) {
        logger.error(`[${executionId}] Failed to add error comment:`, commentError.message);
      }
      return { success: false, processed: false, error: error.message, executionId };
    }
  }
}

module.exports = new AutomationEngine();

const logger = require('../utils/logger');
const { APPROVAL_LEVELS, MIN_APPROVAL_VALUE, ACCESS_TYPES } = require('../config/constants');

class ApprovalValidator {
  validateRequiredFields(issue, customFieldConfig) {
    try {
      const { managerApprovalField, accessTypeField, bitbucketUserField, repositoriesField } = customFieldConfig;
      const managerApproval = issue.fields[managerApprovalField];
      const accessType = issue.fields[accessTypeField];
      const bitbucketUser = issue.fields[bitbucketUserField];
      const repositories = issue.fields[repositoriesField];
      const errors = [];
      if (!managerApproval) errors.push('Manager Approval is required');
      if (!accessType) errors.push('Access Type is required');
      if (!bitbucketUser) errors.push('Bitbucket Username is required');
      if (!repositories) errors.push('Repository Names are required');
      if (errors.length > 0) {
        logger.warn(`Validation failed - Missing fields: ${errors.join(', ')}`);
        return { valid: false, errors, message: `Missing required fields: ${errors.join(', ')}` };
      }
      return { valid: true, errors: [] };
    } catch (error) {
      logger.error('Error validating required fields:', error.message);
      return { valid: false, errors: ['Validation error: ' + error.message] };
    }
  }

  validateApprovalLevel(managerApprovalValue) {
    try {
      if (!managerApprovalValue) {
        return { valid: false, message: 'Manager Approval value is missing' };
      }
      const approvalLevel = managerApprovalValue.toUpperCase();
      const approvalValue = APPROVAL_LEVELS[approvalLevel];
      if (!approvalValue) {
        return { valid: false, message: `Invalid approval level: ${managerApprovalValue}. Must be MG01-MG05+` };
      }
      if (approvalValue < MIN_APPROVAL_VALUE) {
        return { valid: false, message: `Insufficient approval level: ${approvalLevel}. Minimum required: MG04` };
      }
      logger.info(`Manager approval validated: ${approvalLevel}`);
      return { valid: true, approvalLevel };
    } catch (error) {
      logger.error('Error validating approval level:', error.message);
      return { valid: false, message: 'Error validating approval level: ' + error.message };
    }
  }

  validateAccessType(accessType) {
    try {
      if (!accessType) {
        return { valid: false, message: 'Access Type is required' };
      }
      const normalizedAccessType = accessType.toLowerCase();
      const validAccessTypes = Object.values(ACCESS_TYPES);
      if (!validAccessTypes.includes(normalizedAccessType)) {
        return { valid: false, message: `Invalid access type: ${accessType}` };
      }
      logger.info(`Access type validated: ${normalizedAccessType}`);
      return { valid: true, accessType: normalizedAccessType };
    } catch (error) {
      logger.error('Error validating access type:', error.message);
      return { valid: false, message: 'Error validating access type: ' + error.message };
    }
  }

  validateBitbucketUsername(username) {
    try {
      if (!username || typeof username !== 'string') {
        return { valid: false, message: 'Bitbucket username is required' };
      }
      const usernameRegex = /^[a-z0-9_-]{3,30}$/i;
      if (!usernameRegex.test(username)) {
        return { valid: false, message: 'Invalid Bitbucket username format' };
      }
      logger.info(`Bitbucket username validated: ${username}`);
      return { valid: true, username };
    } catch (error) {
      logger.error('Error validating Bitbucket username:', error.message);
      return { valid: false, message: 'Error validating Bitbucket username: ' + error.message };
    }
  }

  validateRepositories(repositoriesInput) {
    try {
      if (!repositoriesInput) {
        return { valid: false, message: 'Repository list is required' };
      }
      let repos = [];
      if (typeof repositoriesInput === 'string') {
        repos = repositoriesInput.split(',').map(r => r.trim()).filter(r => r.length > 0);
      } else if (Array.isArray(repositoriesInput)) {
        repos = repositoriesInput;
      }
      if (repos.length === 0) {
        return { valid: false, message: 'At least one repository is required' };
      }
      logger.info(`Repositories validated: ${repos.join(', ')}`);
      return { valid: true, repositories: repos };
    } catch (error) {
      logger.error('Error validating repositories:', error.message);
      return { valid: false, message: 'Error validating repositories: ' + error.message };
    }
  }

  validateAll(issue, customFieldConfig) {
    try {
      const { managerApprovalField, accessTypeField, bitbucketUserField, repositoriesField } = customFieldConfig;
      const requiredValidation = this.validateRequiredFields(issue, customFieldConfig);
      if (!requiredValidation.valid) return requiredValidation;
      const managerApproval = issue.fields[managerApprovalField];
      const approvalValidation = this.validateApprovalLevel(managerApproval);
      if (!approvalValidation.valid) return approvalValidation;
      const accessType = issue.fields[accessTypeField];
      const accessValidation = this.validateAccessType(accessType);
      if (!accessValidation.valid) return accessValidation;
      const bitbucketUser = issue.fields[bitbucketUserField];
      const usernameValidation = this.validateBitbucketUsername(bitbucketUser);
      if (!usernameValidation.valid) return usernameValidation;
      const repositories = issue.fields[repositoriesField];
      const repoValidation = this.validateRepositories(repositories);
      if (!repoValidation.valid) return repoValidation;
      logger.info('All validations passed');
      return {
        valid: true,
        data: {
          approvalLevel: approvalValidation.approvalLevel,
          accessType: accessValidation.accessType,
          bitbucketUser: usernameValidation.username,
          repositories: repoValidation.repositories,
        },
      };
    } catch (error) {
      logger.error('Error during comprehensive validation:', error.message);
      return { valid: false, message: 'Validation error: ' + error.message };
    }
  }
}

module.exports = new ApprovalValidator();

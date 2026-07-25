const axios = require('axios');
const logger = require('../utils/logger');
const { BITBUCKET_PERMISSIONS } = require('../config/constants');

class BitbucketService {
  constructor() {
    this.baseURL = 'https://api.bitbucket.org/2.0';
    this.workspace = process.env.BITBUCKET_WORKSPACE;
    this.username = process.env.BITBUCKET_USERNAME;
    this.appPassword = process.env.BITBUCKET_APP_PASSWORD;
  }

  getClient() {
    return axios.create({
      baseURL: this.baseURL,
      auth: {
        username: this.username,
        password: this.appPassword,
      },
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    });
  }

  async addUserToRepository(repoSlug, username, permission = 'read') {
    try {
      logger.info(`Adding user ${username} to repository ${repoSlug} with ${permission} permission`);
      const client = this.getClient();
      const existing = await this.checkUserRepositoryAccess(repoSlug, username);
      if (existing) {
        logger.warn(`User ${username} already has access to ${repoSlug}`);
        return { success: true, action: 'already_granted', message: 'User already has access' };
      }
      const response = await client.post(
        `/repositories/${this.workspace}/${repoSlug}/permissions-config/users`,
        {
          user: { username: username },
          permission: this.mapPermission(permission),
        }
      );
      logger.info(`Successfully added ${username} to ${repoSlug}`);
      return { success: true, action: 'granted', data: response.data };
    } catch (error) {
      logger.error(`Failed to add user to Bitbucket repository:`, error.message);
      throw error;
    }
  }

  async removeUserFromRepository(repoSlug, username) {
    try {
      logger.info(`Removing user ${username} from repository ${repoSlug}`);
      const client = this.getClient();
      await client.delete(`/repositories/${this.workspace}/${repoSlug}/permissions-config/users/${username}`);
      logger.info(`Successfully removed ${username} from ${repoSlug}`);
      return { success: true, action: 'revoked' };
    } catch (error) {
      logger.error(`Failed to remove user from Bitbucket repository:`, error.message);
      throw error;
    }
  }

  async checkUserRepositoryAccess(repoSlug, username) {
    try {
      const client = this.getClient();
      const response = await client.get(
        `/repositories/${this.workspace}/${repoSlug}/permissions-config/users/${username}`
      );
      return response.data;
    } catch (error) {
      if (error.response && error.response.status === 404) {
        return null;
      }
      logger.warn(`Error checking user access:`, error.message);
      return null;
    }
  }

  mapPermission(jiraPermission) {
    const permissionMap = {
      read: BITBUCKET_PERMISSIONS.READ,
      write: BITBUCKET_PERMISSIONS.WRITE,
      admin: BITBUCKET_PERMISSIONS.ADMIN,
    };
    return permissionMap[jiraPermission.toLowerCase()] || BITBUCKET_PERMISSIONS.READ;
  }
}

module.exports = new BitbucketService();

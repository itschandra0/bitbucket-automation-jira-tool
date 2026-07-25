const APPROVAL_LEVELS = {
  MG01: 1,
  MG02: 2,
  MG03: 3,
  MG04: 4,
  MG05: 5,
};

const MIN_APPROVAL_LEVEL = process.env.MIN_APPROVAL_LEVEL || 'MG04';
const MIN_APPROVAL_VALUE = APPROVAL_LEVELS[MIN_APPROVAL_LEVEL] || 4;

const ACCESS_TYPES = {
  READ: 'read',
  WRITE: 'write',
  ADMIN: 'admin',
};

const ISSUE_STATUS = {
  OPEN: 'Open',
  IN_PROGRESS: 'In Progress',
  ON_HOLD: 'On Hold',
  DONE: 'Done',
  REJECTED: 'Rejected',
};

const ISSUE_TYPE = 'Bitbucket Access';

const BITBUCKET_PERMISSIONS = {
  READ: 'read',
  WRITE: 'write',
  ADMIN: 'admin',
};

module.exports = {
  APPROVAL_LEVELS,
  MIN_APPROVAL_LEVEL,
  MIN_APPROVAL_VALUE,
  ACCESS_TYPES,
  ISSUE_STATUS,
  ISSUE_TYPE,
  BITBUCKET_PERMISSIONS,
};

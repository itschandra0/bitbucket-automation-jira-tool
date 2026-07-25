# Bitbucket Automation - Jira Tool

## Overview
This automation tool monitors a Jira project (TECH) for "Bitbucket Access" issue types and automatically processes Bitbucket access requests when:
- Manager approval status is MG04 or above
- Access Type (Read or Write) is specified

## Features
- **24/7 Monitoring**: Jira Cloud webhooks trigger automation instantly
- **Manager Approval Validation**: Checks for MG04+ approval level
- **Access Type Processing**: Supports Read and Write access permissions
- **Bitbucket Integration**: Automatically provisions access in Bitbucket
- **Audit Logging**: Tracks all automation activities
- **Error Handling**: Comprehensive error management and notifications

## Architecture

### Components
1. **Jira Webhook Listener** (`src/jira-webhook.js`): Receives Jira issue events
2. **Automation Engine** (`src/automation-engine.js`): Core business logic
3. **Jira Service** (`src/services/jira-service.js`): Jira API integration
4. **Bitbucket Service** (`src/services/bitbucket-service.js`): Bitbucket API integration
5. **Approval Validator** (`src/validators/approval-validator.js`): Validates manager approval
6. **Logger & Audit** (`src/utils/logger.js`): Logging and audit trails

## Prerequisites
- Node.js 16+
- Jira Cloud instance with admin access
- Bitbucket workspace access
- AWS Lambda or similar serverless platform (or Docker container)
- Environment variables configured (see `.env.example`)

## Setup Instructions

### 1. Clone Repository
```bash
git clone https://github.com/itschandra0/bitbucket-automation-jira-tool.git
cd bitbucket-automation-jira-tool
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Environment Configuration
```bash
cp .env.example .env
# Edit .env with your Jira and Bitbucket credentials
```

### 4. Configure Jira Webhook
- Navigate to: Settings → System → Webhooks
- Create webhook pointing to your deployed endpoint
- Events: Issue Created, Issue Updated
- URL: `https://your-domain.com/webhook/jira` or AWS Lambda endpoint

### 5. Deploy
- **AWS Lambda**: Use `serverless.yml` configuration
- **Docker**: Build with `Dockerfile` and deploy to container service
- **Local/On-Premise**: Run `npm start`

## Configuration Fields in Jira

Create the following custom fields in your TECH project:
- **Manager Approval Level**: Custom field (text/dropdown) - values: MG01-MG05+
- **Access Type**: Dropdown - values: Read, Write
- **Bitbucket Username**: Custom field (text) - target user in Bitbucket
- **Repository Names**: Custom field (text) - comma-separated repo list

## File Structure
```
.
├── src/
│   ├── jira-webhook.js
│   ├── automation-engine.js
│   ├── services/
│   ├── validators/
│   └── utils/
├── config/
├── tests/
├── .env.example
├── serverless.yml
├── Dockerfile
└── package.json
```

## Usage Flow

1. **User creates Jira ticket** in TECH project with Issue Type: "Bitbucket Access"
2. **Jira sends webhook** to automation service
3. **Service validates**:
   - Issue type is "Bitbucket Access"
   - Manager approval level is MG04+
   - Access Type is specified (Read/Write)
   - Bitbucket username and repositories are provided
4. **If validation passes**: Provisions access in Bitbucket and updates ticket to "Done"
5. **If validation fails**: Updates ticket to "On Hold" and posts guidance

## Deployment Options

### Option 1: AWS Lambda (Recommended for 24/7)
```bash
npm install -g serverless
serverless deploy
```

### Option 2: Docker Container
```bash
docker-compose up -d
```

### Option 3: Local/On-Premise
```bash
npm install
npm start
```

## Support
For issues, create an issue in this repository.

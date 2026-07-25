# Jira-Bitbucket Automation Setup Guide

## Overview
This guide explains how to set up the automation to work 24/7 whenever a Jira ticket is created.

## Step 1: Configure Custom Fields in Jira

### Create Custom Fields
1. Go to **Jira Settings** → **Issues** → **Custom fields**
2. Click **Create custom field**
3. Create these fields:

| Field Name | Type | Field ID | Values |
|---|---|---|---|
| Manager Approval Level | Text / Dropdown | customfield_10001 | MG01, MG02, MG03, MG04, MG05 |
| Access Type | Dropdown | customfield_10002 | Read, Write |
| Bitbucket Username | Text | customfield_10003 | - |
| Repository Names | Text | customfield_10004 | comma-separated list |

> **Note**: Record the **Field IDs** - you'll need them in the `.env` file

### Add Fields to "Bitbucket Access" Issue Type
1. Go to **Jira Settings** → **Issues** → **Issue types**
2. Create a new Issue Type: **Bitbucket Access** (or use existing)
3. Go to the Issue Type scheme and add the custom fields to this issue type

## Step 2: Generate API Credentials

### Jira API Token
1. Go to **https://id.atlassian.com/manage-profile/security/api-tokens**
2. Click **Create API token**
3. Give it a name like "Bitbucket Automation"
4. Copy the token

### Bitbucket App Password
1. Go to **Bitbucket Settings** → **Personal settings** → **App passwords**
2. Click **Create app password**
3. Name: "Jira Automation"
4. Grant permissions:
   - ✓ account:write
   - ✓ repository:write
   - ✓ team:read
5. Copy the password

## Step 3: Deploy the Automation Service

### Option A: AWS Lambda (Recommended for 24/7)

1. **Install Serverless Framework**
   ```bash
   npm install -g serverless
   serverless plugin install -n serverless-offline
   ```

2. **Configure AWS Credentials**
   ```bash
   aws configure
   # Enter AWS Access Key ID and Secret Access Key
   ```

3. **Set Environment Variables**
   ```bash
   cp .env.example .env
   # Edit .env with your credentials
   ```

4. **Deploy to Lambda**
   ```bash
   npm install
   serverless deploy
   ```

5. **Get Webhook URL**
   ```bash
   # From Serverless output:
   # POST - https://xxxxx.execute-api.us-east-1.amazonaws.com/webhook/jira
   ```

### Option B: Docker Container

1. **Build Docker Image**
   ```bash
   cp .env.example .env
   # Edit .env with your credentials
   docker-compose build
   ```

2. **Run Container**
   ```bash
   docker-compose up -d
   ```

3. **Webhook URL**: `http://your-server:3000/webhook/jira`

### Option C: Local/On-Premise Server

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Configure Environment**
   ```bash
   cp .env.example .env
   # Edit .env
   ```

3. **Start Service**
   ```bash
   npm start
   # Or for development: npm run dev
   ```

4. **Webhook URL**: `http://your-server:3000/webhook/jira`

## Step 4: Configure Jira Webhook

1. Go to **Jira Settings** → **Webhooks**
2. Click **Create a webhook**
3. Fill in details:
   - **Name**: Bitbucket Automation Webhook
   - **URL**: Your webhook endpoint (from Step 3)
   - **Events**: 
     - Issue Created
     - Issue Updated
   - **Filters** (optional): `project = TECH AND issuetype = "Bitbucket Access"`
4. Click **Create**

## Step 5: Test the Automation

### Create a Test Ticket
1. Go to your TECH project
2. Click **Create** → **Issue**
3. Fill in:
   - **Issue Type**: Bitbucket Access
   - **Summary**: Test Bitbucket Access Request
   - **Manager Approval Level**: MG04 (or higher)
   - **Access Type**: Read
   - **Bitbucket Username**: your-bitbucket-username
   - **Repository Names**: repo1,repo2
4. Click **Create**

### Check Results
- Watch the issue status change automatically
- Check logs:
  - AWS Lambda: CloudWatch Logs
  - Docker: `docker-compose logs -f automation`
  - Local: Console output or `logs/automation.log`

## Step 6: Environment Variables Reference

```env
# Jira Configuration
JIRA_HOST=https://itschandra0.atlassian.net
JIRA_USERNAME=your-email@example.com
JIRA_API_TOKEN=<your-api-token>
JIRA_PROJECT_KEY=TECH

# Bitbucket Configuration
BITBUCKET_WORKSPACE=your-workspace
BITBUCKET_USERNAME=your-username
BITBUCKET_APP_PASSWORD=<your-app-password>

# Custom Field IDs (from Jira)
CUSTOM_FIELD_MANAGER_APPROVAL=customfield_10001
CUSTOM_FIELD_ACCESS_TYPE=customfield_10002
CUSTOM_FIELD_BITBUCKET_USER=customfield_10003
CUSTOM_FIELD_REPOSITORIES=customfield_10004

# Approval Threshold
MIN_APPROVAL_LEVEL=MG04

# Logging
LOG_LEVEL=info

# Environment
NODE_ENV=production
```

## How It Works (24/7 Automation Flow)

```
┌─────────────────────────────────────────────────────────────┐
│  User Creates Jira Ticket                                   │
│  Issue Type: "Bitbucket Access"                             │
│  + Manager Approval: MG04+                                  │
│  + Access Type: Read/Write                                  │
│  + Bitbucket Username & Repositories                        │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│  Jira Webhook Triggered (Instant)                           │
│  → HTTP POST to Automation Service                          │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│  Automation Engine Processes                                │
│  ✓ Validates Manager Approval (MG04+)                       │
│  ✓ Validates Access Type                                    │
│  ✓ Validates Bitbucket Credentials                          │
└────────────────────┬────────────────────────────────────────┘
                     │
        ┌────────────┴────────────┐
        │                         │
        ▼                         ▼
   ✓ Valid              ✗ Invalid/Missing
        │                         │
        ▼                         ▼
 ┌─────────────────┐    ┌──────────────────┐
 │ Process Access  │    │ Mark as "On Hold"│
 │ in Bitbucket    │    │ + Post Comment   │
 │ Update to Done  │    │ Notify User      │
 └─────────────────┘    └──────────────────┘
        │                         │
        └────────────┬────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│  Audit Log Entry Created                                    │
│  Execution ID: <tracking-id>                                │
│  Status: Success/Failed                                     │
│  Duration: <ms>                                             │
└─────────────────────────────────────────────────────────────┘
```

## Monitoring & Troubleshooting

### Check Service Health
```bash
curl https://your-webhook-endpoint/health
```

### View Logs
- **AWS Lambda**: AWS Console → CloudWatch → Logs
- **Docker**: `docker-compose logs -f automation`
- **Local**: `npm run logs` or check `logs/automation.log`

### Common Issues

| Issue | Cause | Solution |
|---|---|---|
| "Manager Approval not found" | Field not set on ticket | Ensure custom field is filled |
| "Invalid Jira credentials" | Wrong API token | Regenerate token, update .env |
| "Bitbucket API error" | Wrong app password | Verify permissions on app password |
| "Webhook not triggered" | Webhook not configured | Re-verify Jira webhook settings |

## Next Steps

1. **Set up alerts**: Configure CloudWatch alarms for errors
2. **Add more validation**: Extend approval logic as needed
3. **Automation rules**: Add more custom triggers beyond MG04
4. **Audit reporting**: Generate monthly access reports

## Support
For issues, check logs and create an issue in the repository.

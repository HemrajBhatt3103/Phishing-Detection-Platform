# Automatic Database Setup and Initialization

This document describes how the Phishing Detection Platform automatically creates and initializes MongoDB collections during build and runtime.

## Overview

The application is designed to automatically:
1. Create MongoDB collections if they don't exist
2. Set up proper indexes for performance
3. Seed initial data (security tips, system stats)
4. Handle database initialization at multiple points

## Initialization Points

### 1. Build Time Initialization
- **Trigger**: During `npm run build`
- **Script**: `src/lib/mongodb-init.ts`
- **Process**: 
  - Generates Prisma client
  - Creates collections and indexes
  - Seeds initial data

### 2. Server Startup Initialization
- **Trigger**: When starting the server (`npm run dev` or `npm start`)
- **Script**: `server.ts`
- **Process**: 
  - Initializes database before starting Next.js
  - Ensures database is ready before accepting requests

### 3. Middleware Initialization
- **Trigger**: First request to the application
- **Script**: `src/middleware.ts`
- **Process**: 
  - Checks if database is initialized
  - Runs initialization if needed
  - Gracefully handles initialization failures

### 4. Startup Script
- **Trigger**: `npm run startup`
- **Script**: `scripts/startup.js`
- **Process**: 
  - Complete startup sequence
  - Handles all initialization steps
  - Provides detailed logging

## Collections Created

The following MongoDB collections are automatically created:

### 1. EmailAnalysis
- **Purpose**: Store email analysis results
- **Indexes**: 
  - `createdAt` (descending)
  - `phishingScore` (descending)
  - `status` (ascending)

### 2. SuspiciousURL
- **Purpose**: Store URL analysis results
- **Indexes**: 
  - `analysisId` (for relation)
  - `createdAt` (descending)

### 3. PhishingCampaign
- **Purpose**: Store phishing simulation campaigns
- **Indexes**: 
  - `createdAt` (descending)
  - `status` (ascending)
  - `targetEmails` (ascending)

### 4. CampaignResult
- **Purpose**: Store campaign results and tracking
- **Indexes**: 
  - `campaignId` (for relation)
  - `createdAt` (descending)
  - `status` (ascending)

### 5. SecurityTip
- **Purpose**: Store security awareness tips
- **Indexes**: 
  - `category` (ascending)
  - `difficulty` (ascending)

### 6. SystemStats
- **Purpose**: Store daily system statistics
- **Indexes**: 
  - `date` (descending, unique)

## Initial Data Seeding

### Security Tips
The application seeds 6 default security tips covering:
- Email verification
- Content analysis
- Link safety
- Psychological manipulation
- Account security
- Ongoing education

### System Stats
Initial system statistics record with:
- Zero counters for all metrics
- Current date
- Ready for increment updates

## Usage

### Development
```bash
# Option 1: Use startup script (recommended)
npm run startup

# Option 2: Manual initialization
npm run db:generate
npm run init:db
npm run dev
```

### Production
```bash
# Build with automatic initialization
npm run build

# Start production server
npm start
```

### Manual Database Initialization
```bash
# Initialize database only
npm run init:db

# Generate Prisma client only
npm run db:generate

# Push schema changes
npm run db:push
```

## Error Handling

The initialization process includes comprehensive error handling:

1. **Graceful Degradation**: If database initialization fails, the application continues to run
2. **Retry Logic**: Multiple initialization points ensure eventual success
3. **Detailed Logging**: Clear error messages for troubleshooting
4. **Connection Validation**: Tests database connectivity before operations

## Environment Variables

Ensure these environment variables are set:

```env
DATABASE_URL=mongodb://localhost:27017/phishing-platform
NODE_ENV=development # or production
```

## Troubleshooting

### Database Connection Issues
1. Ensure MongoDB is running: `sudo systemctl start mongod`
2. Check connection string in `.env`
3. Verify MongoDB credentials and permissions

### Collection Creation Issues
1. Check MongoDB logs: `sudo tail -f /var/log/mongodb/mongod.log`
2. Verify write permissions on database
3. Check disk space availability

### Initialization Failures
1. Run manual initialization: `npm run init:db`
2. Check logs: `cat dev.log` or `cat server.log`
3. Test database connection: `npm run test:db`

## Monitoring

You can monitor the initialization process through:

1. **Console Output**: Detailed logging during startup
2. **Log Files**: `dev.log` for development, `server.log` for production
3. **Database Collections**: Verify collections exist in MongoDB Compass
4. **Application Health**: Check if features work correctly

## Performance Considerations

- **Indexes**: Automatically created for optimal query performance
- **Connection Pooling**: Prisma handles connection optimization
- **Lazy Initialization**: Database operations only when needed
- **Caching**: Initial data is cached to reduce database calls

## Security

- **Environment Variables**: Sensitive data stored in environment variables
- **Connection Security**: Uses secure MongoDB connection strings
- **Data Validation**: Prisma schema ensures data integrity
- **Access Control**: Database operations follow security best practices
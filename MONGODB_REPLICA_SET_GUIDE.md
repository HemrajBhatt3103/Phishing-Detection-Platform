# MongoDB Replica Set Setup Guide

This guide explains how to set up MongoDB as a replica set to enable transaction support with Prisma.

## Why Replica Set is Needed

Prisma requires MongoDB to run as a replica set to perform transactions. Without a replica set, you'll encounter this error:

```
Prisma needs to perform transactions, which requires your MongoDB server to be run as a replica set.
```

## Quick Fix (No Replica Set Required)

The application has been updated to work **without requiring a replica set**. The initialization script now uses direct MongoDB operations instead of Prisma transactions.

### Current Status
- ✅ **Works without replica set**
- ✅ **Automatic collection creation**
- ✅ **Automatic data seeding**
- ✅ **No transaction errors**

## Optional: Setting Up Replica Set

If you want to use Prisma transactions in the future, follow these steps:

### For Windows (Using MongoDB Compass)

1. **Stop MongoDB Service**
   ```cmd
   net stop MongoDB
   ```

2. **Create MongoDB Configuration File**
   Create a file `mongod.cfg` in your MongoDB bin directory:
   ```ini
   systemLog:
     destination: file
     path: C:\Program Files\MongoDB\Server\X.X\log\mongod.log
   storage:
     dbPath: C:\Program Files\MongoDB\Server\X.X\data
   replication:
     replSetName: rs0
   ```

3. **Start MongoDB with Replica Set**
   ```cmd
   mongod --config "C:\Program Files\MongoDB\Server\X.X\bin\mongod.cfg" --replSet rs0
   ```

4. **Initialize Replica Set**
   Open MongoDB Shell and run:
   ```javascript
   rs.initiate()
   ```

5. **Check Replica Set Status**
   ```javascript
   rs.status()
   ```

### For Linux/macOS

1. **Stop MongoDB Service**
   ```bash
   sudo systemctl stop mongod
   ```

2. **Edit MongoDB Configuration**
   ```bash
   sudo nano /etc/mongod.conf
   ```

3. **Add Replication Configuration**
   ```yaml
   replication:
     replSetName: rs0
   ```

4. **Start MongoDB Service**
   ```bash
   sudo systemctl start mongod
   ```

5. **Initialize Replica Set**
   ```bash
   mongosh --eval "rs.initiate()"
   ```

### For Docker

1. **Create Docker Compose File**
   ```yaml
   version: '3.8'
   services:
     mongo1:
       image: mongo:latest
       command: mongod --replSet rs0
       ports:
         - "27017:27017"
       volumes:
         - mongo1_data:/data/db
   
     mongo2:
       image: mongo:latest
       command: mongod --replSet rs0
       ports:
         - "27018:27017"
       volumes:
         - mongo2_data:/data/db
   
     mongo3:
       image: mongo:latest
       command: mongod --replSet rs0
       ports:
         - "27019:27017"
       volumes:
         - mongo3_data:/data/db
   
   volumes:
     mongo1_data:
     mongo2_data:
     mongo3_data:
   ```

2. **Start Containers**
   ```bash
   docker-compose up -d
   ```

3. **Initialize Replica Set**
   ```bash
   docker-compose exec mongo1 mongosh --eval "rs.initiate({
     _id: 'rs0',
     members: [
       { _id: 0, host: 'mongo1:27017' },
       { _id: 1, host: 'mongo2:27017' },
       { _id: 2, host: 'mongo3:27017' }
     ]
   })"
   ```

## Update Connection String

After setting up replica set, update your `.env` file:

```env
DATABASE_URL=mongodb://localhost:27017/phishing-platform?replicaSet=rs0
```

## Verify Replica Set Status

Check if replica set is working:

```bash
# Using MongoDB Shell
mongosh --eval "rs.status()"

# Using Prisma
npx prisma db push
```

## Troubleshooting

### Common Issues

1. **Connection Timeout**
   - Ensure MongoDB is running with replica set configuration
   - Check firewall settings
   - Verify connection string includes replica set name

2. **Replica Set Not Initialized**
   - Run `rs.initiate()` in MongoDB Shell
   - Check MongoDB logs for errors

3. **Authentication Issues**
   - Ensure proper user permissions
   - Check authentication configuration

### Testing Replica Set

```javascript
// In MongoDB Shell
rs.status()
// Should show "PRIMARY" for one member and "SECONDARY" for others

// Test transaction
db.getSiblingDB('test').testCollection.insertOne({test: "data"})
```

## Recommendation

For development purposes, the current implementation **without replica set** is sufficient and recommended because:

- ✅ **Simpler setup** - No additional configuration required
- ✅ **Faster performance** - No replication overhead
- ✅ **Works out of the box** - No additional setup steps
- ✅ **Lower resource usage** - Single instance instead of multiple

Only set up a replica set if you specifically need transaction support or are preparing for production deployment with high availability requirements.
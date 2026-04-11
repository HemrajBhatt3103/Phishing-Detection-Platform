# MongoDB Setup Guide for Phishing Detection Platform

## 🚀 Prerequisites

1. **MongoDB Installation**: Make sure MongoDB is installed and running on your PC
2. **Node.js**: Version 18 or higher
3. **npm**: Package manager

## 🔧 MongoDB Installation & Setup

### For Windows:
1. **Download MongoDB**: https://www.mongodb.com/try/download/community
2. **Install MongoDB Community Server**
3. **Install MongoDB Compass** (GUI tool - optional)
4. **Start MongoDB Service**:
   ```bash
   # Open Command Prompt as Administrator
   net start MongoDB
   ```

### For macOS:
```bash
# Install with Homebrew
brew tap mongodb/brew
brew install mongodb-community

# Start MongoDB
brew services start mongodb-community
```

### For Linux (Ubuntu/Debian):
```bash
# Import MongoDB public key
wget -qO - https://www.mongodb.org/static/pgp/server-7.0.asc | sudo apt-key add -

# Create list file
echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list

# Update packages and install
sudo apt update
sudo apt install -y mongodb-org

# Start MongoDB
sudo systemctl start mongod
sudo systemctl enable mongod
```

## 🗃️ Database Setup

### 1. Create Database
```bash
# Open MongoDB Shell
mongosh

# Create database (it will be created automatically on first use)
use phishing_detection

# Verify database creation
db
```

### 2. Verify MongoDB Connection
```bash
# Test connection
mongosh --eval "db.runCommand({ connectionStatus: 1 })"

# Expected output should show "authStatus" : { "authenticatedUserRoles" : [] }
```

### 3. Check MongoDB Status
```bash
# For Windows (Command Prompt)
net stat | findstr 27017

# For macOS/Linux
lsof -i :27017

# Or check MongoDB logs
# Windows: C:\Program Files\MongoDB\Server\7.0\log\mongod.log
# macOS/Linux: /var/log/mongodb/mongod.log
```

## 🔗 Environment Configuration

### Update your `.env` file:
```env
# MongoDB Database Configuration
DATABASE_URL="mongodb://localhost:27017/phishing_detection"

# Optional: Add MongoDB credentials if you have authentication
# DATABASE_URL="mongodb://username:password@localhost:27017/phishing_detection"

# Google Safe Browsing API (Optional)
# GOOGLE_SAFE_BROWSING_API_KEY=your_google_safe_browsing_api_key_here
```

## 🛠️ Project Setup Commands

### 1. Install Dependencies
```bash
npm install
```

### 2. Generate Prisma Client
```bash
npx prisma generate
```

### 3. Push Schema to MongoDB
```bash
npx prisma db push
```

### 4. Start Development Server
```bash
npm run dev
```

## 🔍 Troubleshooting

### Issue: "Connection refused" or "No available servers"
**Solutions:**

1. **Check if MongoDB is running**:
   ```bash
   # Windows
   net stat | findstr 27017
   
   # macOS/Linux
   lsof -i :27017
   ```

2. **Start MongoDB service**:
   ```bash
   # Windows (Admin Command Prompt)
   net start MongoDB
   
   # macOS
   brew services start mongodb-community
   
   # Linux
   sudo systemctl start mongod
   ```

3. **Check MongoDB configuration**:
   ```bash
   # View MongoDB config
   mongosh --eval "db.runCommand({ getParameter: 1, '*: 1 })"
   ```

4. **Test connection manually**:
   ```bash
   mongosh mongodb://localhost:27017/phishing_detection
   ```

### Issue: Prisma generation fails
**Solutions:**

1. **Clean install Prisma**:
   ```bash
   npm uninstall @prisma/client prisma
   npm install @prisma/client prisma
   npx prisma generate
   ```

2. **Clear Prisma cache**:
   ```bash
   rm -rf node_modules/.prisma
   npx prisma generate
   ```

### Issue: Database permission errors
**Solutions:**

1. **Create MongoDB user** (optional):
   ```bash
   mongosh
   
   use admin
   db.createUser({
     user: "phishing_user",
     pwd: "your_password",
     roles: ["readWriteAnyDatabase"]
   })
   
   use phishing_detection
   ```

2. **Update connection string**:
   ```env
   DATABASE_URL="mongodb://phishing_user:your_password@localhost:27017/phishing_detection"
   ```

## 🧪 Testing the Setup

### 1. Test Database Connection
```bash
# Run this command to test
node -e "
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
prisma.$connect().then(() => {
  console.log('✅ MongoDB connection successful!');
  prisma.$disconnect();
}).catch(e => {
  console.error('❌ MongoDB connection failed:', e.message);
});
"
```

### 2. Test API Endpoints
After starting the server (`npm run dev`), test these endpoints:

- **Dashboard**: `http://localhost:3000/api/dashboard`
- **Health Check**: `http://localhost:3000/api/health`

## 📊 MongoDB Compass (GUI Tool)

If you want a visual interface:

1. **Download MongoDB Compass**: https://www.mongodb.com/try/download/compass
2. **Connect with these settings**:
   - Connection String: `mongodb://localhost:27017`
   - Database: `phishing_detection`
3. **View your data** in the Collections tab

## 🚀 Production Considerations

For production deployment, consider:

1. **MongoDB Atlas** (Cloud MongoDB)
2. **Environment-specific configurations**
3. **Database backups**
4. **Index optimization**
5. **Security configurations**

## 📞 Getting Help

If you still have issues:

1. **Check MongoDB logs** for detailed error messages
2. **Verify port 27017** is not blocked by firewall
3. **Ensure MongoDB service** is running automatically
4. **Check system requirements** for MongoDB

---

**Next Steps**: Once MongoDB is running, run `npx prisma db push` and `npm run dev` to start the application!
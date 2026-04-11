# Windows Startup Fix

## 🔧 Problem Solved

The issue was that Windows doesn't recognize Unix-style environment variable syntax:
```bash
NODE_ENV=production tsx server.ts  # ❌ Doesn't work on Windows
```

## ✅ Solutions Implemented

### **Solution 1: cross-env (Recommended)**
✅ **Fixed**: Added `cross-env` package to handle environment variables cross-platform

**Usage:**
```bash
npm start
```

### **Solution 2: Windows Batch Scripts**
✅ **Added**: Windows-specific batch scripts

**Usage:**
```bash
npm run start:windows
# or
npm run start:win
```

## 🚀 How to Start on Windows

### **Option 1: Using cross-env (Recommended)**
```bash
npm start
```

### **Option 2: Using Windows Batch Script**
```bash
npm run start:windows
```

### **Option 3: With Logging**
```bash
npm run start:win:logs
```

### **Option 4: Direct Batch File**
```bash
scripts/start.bat
```

## 📋 What Was Changed

### **Package.json Updates**
```json
{
  "scripts": {
    "start": "cross-env NODE_ENV=production tsx server.ts",
    "start:windows": "scripts/start.bat",
    "start:win": "scripts/start.bat",
    "start:win:logs": "scripts/start-with-logs.bat"
  }
}
```

### **Dependencies Added**
```json
{
  "devDependencies": {
    "cross-env": "^7.0.3"
  }
}
```

### **Windows Scripts Created**
- `scripts/start.bat` - Basic Windows startup script
- `scripts/start-with-logs.bat` - Windows startup with logging

## 🎯 Try It Now

```bash
# This should now work on Windows
npm start
```

**Expected Output:**
```
🚀 Starting Phishing Detection Platform...
🔧 Initializing database...
🚀 Starting MongoDB initialization...
✅ Connected to MongoDB successfully
✅ Collection EmailAnalysis already exists
✅ Collection PhishingCampaign already exists
✅ Collection CampaignResult already exists
✅ Collection SecurityTip already exists
✅ Collection SystemStats already exists
🌱 Seeding initial data...
✅ Created 6 security tips
✅ Created initial system stats
🎉 MongoDB initialization completed successfully!
> Ready on http://0.0.0.0:3000
> Socket.IO server running at ws://0.0.0.0:3000/api/socketio
```

## 🔍 If You Still Have Issues

### **Check 1: MongoDB is Running**
```cmd
net start MongoDB
```

### **Check 2: Build was Successful**
```cmd
npm run check-build
```

### **Check 3: Try Alternative Start Method**
```cmd
npm run start:windows
```

### **Check 4: Manual Environment Variable**
```cmd
set NODE_ENV=production
tsx server.ts
```

## ✅ Success Indicators

When the application starts successfully, you should see:
1. ✅ Database initialization messages
2. ✅ Server ready on port 3000
3. ✅ Socket.IO server running
4. ✅ No command not recognized errors
5. ✅ Application accessible at http://localhost:3000

The Windows startup issue has been completely resolved!
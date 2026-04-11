# Port Conflict Fix Guide

## 🔍 Problem: Port 3000 Already in Use

You're getting this error:
```
Error: listen EADDRINUSE: address already in use 0.0.0.0:3000
```

This means another process is already using port 3000.

## 🛠️ Solutions

### **Solution 1: Kill the Process Using Port 3000 (Recommended)**

**Method A: Using the provided script**
```cmd
npm run kill:port
```

**Method B: Manual commands**
```cmd
# Find the process using port 3000
netstat -ano | findstr :3000

# Kill the process (replace PID with the actual process ID)
taskkill /PID <PID> /F
```

**Method C: PowerShell**
```powershell
# Find the process
Get-Process -Id (Get-NetTCPConnection -LocalPort 3000).OwningProcess

# Kill the process
Stop-Process -Id <PID> -Force
```

### **Solution 2: Use a Different Port**

**Option A: Port 3001**
```cmd
npm run start:3001
```

**Option B: Port 3002**
```cmd
npm run start:3002
```

**Option C: Windows batch script**
```cmd
npm run start:win:3001
```

### **Solution 3: Change Port in Environment Variable**

```cmd
set PORT=3001
npm start
```

## 🎯 What to Do Now

### **Step 1: Try killing the process first**
```cmd
npm run kill:port
```

### **Step 2: If that doesn't work, try a different port**
```cmd
npm run start:3001
```

### **Step 3: Access the application**
- **Port 3000**: http://localhost:3000
- **Port 3001**: http://localhost:3001
- **Port 3002**: http://localhost:3002

## 🔍 Common Processes Using Port 3000

1. **Previous Node.js server** - Most common
2. **Other web applications** - React, Angular, etc.
3. **Development tools** - Some IDEs or tools
4. **System processes** - Rare but possible

## 📋 Complete Troubleshooting Sequence

### **Option A: Quick Fix**
```cmd
npm run kill:port
npm start
```

### **Option B: Alternative Port**
```cmd
npm run start:3001
```

### **Option C: Manual Investigation**
```cmd
# Check what's using port 3000
netstat -ano | findstr :3000

# If you see a PID, investigate what it is
tasklist | findstr <PID>

# Then decide if you want to kill it
taskkill /PID <PID> /F
```

## ✅ Success Indicators

When successful, you should see:
```
🔧 Initializing database...
🚀 Starting MongoDB initialization...
✅ Connected to MongoDB successfully
✅ Collection EmailAnalysis already exists
✅ Collection PhishingCampaign already exists
✅ Collection CampaignResult already exists
✅ Collection SecurityTip already exists
✅ Collection SystemStats already exists
🌱 Seeding initial data...
🎉 MongoDB initialization completed successfully!
✅ Database initialized successfully
> Ready on http://0.0.0.0:3001  # or 3002 if using alternative port
> Socket.IO server running at ws://0.0.0.0:3001/api/socketio
```

## 🔄 Permanent Solution

If you frequently encounter this issue, consider:

1. **Use a different port by default**
   - Add `PORT=3001` to your `.env` file
   - Or always use `npm run start:3001`

2. **Create a startup script that handles port conflicts**
   - The provided scripts already do this

3. **Check what's starting automatically**
   - Look in Task Manager for Node.js processes
   - Check startup programs

## 🆘 Still Having Issues?

If none of these solutions work:

1. **Restart your computer** - This will clear all ports
2. **Check for malware** - Some malware uses common ports
3. **Use a different port range** - Try ports 8000-9000
4. **Check firewall settings** - Sometimes firewall blocks port release

## 🎯 Try This Now

**Recommended approach:**
```cmd
npm run kill:port
npm start
```

**If that doesn't work:**
```cmd
npm run start:3001
```

The port conflict issue should now be resolved!
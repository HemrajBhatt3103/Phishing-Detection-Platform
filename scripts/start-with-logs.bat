@echo off
echo 🚀 Starting Phishing Detection Platform with logging...

REM Set environment variables
set NODE_ENV=production

REM Create logs directory if it doesn't exist
if not exist "logs" mkdir logs

REM Start the server with logging
echo 🌟 Starting server in production mode with logging...
tsx server.ts 2>&1 | tee server.log

pause
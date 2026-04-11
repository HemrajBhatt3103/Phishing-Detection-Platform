@echo off
echo 🚀 Starting Phishing Detection Platform on port 3001...

REM Set environment variables
set NODE_ENV=production
set PORT=3001

REM Start the server
echo 🌟 Starting server on port 3001...
tsx server.ts

pause
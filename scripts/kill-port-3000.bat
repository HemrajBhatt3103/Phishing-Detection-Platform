@echo off
echo 🔍 Finding process using port 3000...

REM Find the process using port 3000
for /f "tokens=5" %%a in ('netstat -ano ^| findstr :3000 ^| findstr LISTENING') do (
    echo 🎯 Found process with PID: %%a
    echo 💀 Killing process...
    taskkill /PID %%a /F
    echo ✅ Process killed successfully!
    goto :end
)

echo ❌ No process found using port 3000
goto :end

:end
pause
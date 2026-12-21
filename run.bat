@echo off
setlocal
echo ========================================================
echo    Starting Brand Bidding & Visibility Platform (India) 
echo ========================================================
echo Starting Backend API server on port 5000...
cd backend
start cmd /k "npm start"
cd ..
echo Starting Frontend Next.js development server on port 3000...
cd frontend
start cmd /k "npm run dev"
cd ..
echo.
echo ========================================================
echo   Platform is starting in separate terminal windows!
echo   - Frontend URL: http://localhost:3000
echo   - Backend API:  http://localhost:5000/api/health
echo ========================================================
endlocal

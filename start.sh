#!/bin/bash
echo "=== Airport Operations Automation System ==="
echo ""

# Install dependencies if needed
if [ ! -d "backend/node_modules" ]; then
  echo "Installing backend dependencies..."
  cd backend && npm install && cd ..
fi

if [ ! -d "frontend/node_modules" ]; then
  echo "Installing frontend dependencies..."
  cd frontend && npm install && cd ..
fi

# Seed database if not exists
if [ ! -f "backend/airport_ops.db" ]; then
  echo "Seeding database..."
  cd backend && npm run seed && cd ..
fi

# Start backend
echo "Starting backend on port 5000..."
cd backend && node src/server.js &
BACKEND_PID=$!
cd ..

# Start frontend
echo "Starting frontend on port 3000..."
cd frontend && npm run dev &
FRONTEND_PID=$!
cd ..

echo ""
echo "Backend:  http://localhost:5000"
echo "Frontend: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop both servers"

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" INT TERM
wait

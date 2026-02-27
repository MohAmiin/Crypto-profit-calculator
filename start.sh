#!/bin/bash

echo "========================================="
echo "  Airport Operations Automation System"
echo "========================================="
echo ""

# Start backend
echo "[1/2] Starting Backend API on port 3001..."
cd backend
node src/index.js &
BACKEND_PID=$!
cd ..

sleep 2

# Start frontend
echo "[2/2] Starting Frontend on port 3000..."
cd frontend
npm run dev &
FRONTEND_PID=$!
cd ..

echo ""
echo "========================================="
echo "  System is starting up..."
echo "========================================="
echo ""
echo "  Frontend:  http://localhost:3000"
echo "  Backend:   http://localhost:3001"
echo ""
echo "  Demo Accounts:"
echo "    Admin:       admin / password123"
echo "    Tower Staff: tower_staff / password123"
echo "    AVSEC Staff: avsec_staff / password123"
echo "    RFF Staff:   rff_staff / password123"
echo "    OPS Staff:   ops_staff / password123"
echo ""
echo "  Press Ctrl+C to stop all services"
echo "========================================="

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit" SIGINT SIGTERM
wait

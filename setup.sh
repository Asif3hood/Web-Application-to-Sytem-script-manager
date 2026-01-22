#!/bin/bash
echo "Setting up Server Management Portal..."

# Install backend
echo "Installing backend dependencies..."
cd backend && npm install && cd ..

# Install frontend
echo "Installing frontend dependencies..."
cd frontend && npm install && cd ..

# Install worker
echo "Installing worker server dependencies..."
cd worker-server && npm install && cd ..

# Create data directory
echo "Creating data directory..."
mkdir -p backend/data
echo '{"commands": []}' > backend/data/commands.json

echo "Setup complete!"
echo ""
echo "To start the application:"
echo "1. Terminal 1: cd backend && npm start"
echo "2. Terminal 2: cd worker-server && npm start"
echo "3. Terminal 3: cd frontend && npm start"
echo ""
echo "Or use the root package.json: npm run start:all"
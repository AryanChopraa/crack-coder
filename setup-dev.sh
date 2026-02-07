#!/bin/bash
# Setup script for local development environment
# Run: chmod +x setup-dev.sh && ./setup-dev.sh

echo "🔧 CrackCoder Development Setup"
echo "================================"

# Check if .env exists
if [ ! -f .env ]; then
    echo "📝 Creating .env from .env.example..."
    cp .env.example .env
    echo "⚠️  Please edit .env and add your OpenAI API key"
    echo "   OPENAI_API_KEY=sk-your-key-here"
    exit 1
else
    echo "✅ .env file exists"
fi

# Check if node_modules exists
if [ ! -d node_modules ]; then
    echo "📦 Installing dependencies..."
    npm install
else
    echo "✅ Dependencies already installed"
fi

# Check if .env has a valid API key
if grep -q "sk-your-api-key-here" .env; then
    echo "⚠️  .env still has placeholder API key"
    echo "   Please update OPENAI_API_KEY with your real key"
    exit 1
fi

echo ""
echo "✅ Setup complete!"
echo ""
echo "Available commands:"
echo "  npm start  - Build and run app (production mode)"
echo "  npm run dev - Run in development mode (watch + hot reload)"
echo "  npm run build - Build project"
echo "  npm run dist - Create distribution"
echo ""
echo "Development tips:"
echo "  - Use OPEN_DEVTOOLS=true npm run dev to enable DevTools"
echo "  - Use NODE_ENV=development for dev mode"
echo "  - Check SECURITY.md for security best practices"
echo ""

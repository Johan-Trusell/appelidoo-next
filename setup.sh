#!/bin/bash
# One-liner setup: ./setup.sh

echo "🚀 Setting up Appelidoo..."

# Generate Prisma client and create database
npx prisma generate
npx prisma db push

echo "✅ Database ready!"
echo ""
echo "Run: npm run dev"
echo "Open: http://localhost:3000"

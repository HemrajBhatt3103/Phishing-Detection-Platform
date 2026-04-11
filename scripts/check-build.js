#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

console.log('🔍 Checking build status...');

// Check if .next directory exists
const nextDir = path.join(__dirname, '../.next');
if (fs.existsSync(nextDir)) {
  console.log('✅ .next directory exists');
  
  // Check if build files exist
  const buildIdFile = path.join(nextDir, 'BUILD_ID');
  if (fs.existsSync(buildIdFile)) {
    const buildId = fs.readFileSync(buildIdFile, 'utf8');
    console.log(`✅ Build successful - Build ID: ${buildId}`);
  } else {
    console.log('❌ BUILD_ID file not found - build may be incomplete');
  }
  
  // Check if routes are built
  const routesDir = path.join(nextDir, 'server', 'app');
  if (fs.existsSync(routesDir)) {
    const routes = fs.readdirSync(routesDir);
    console.log(`✅ Routes built: ${routes.length} route(s) found`);
  } else {
    console.log('❌ No routes found in build');
  }
  
} else {
  console.log('❌ .next directory not found - build failed or not run');
  console.log('💡 Run: npm run build');
}

// Check if MongoDB is likely available
console.log('\n🗄️  Checking MongoDB setup...');
const envPath = path.join(__dirname, '../.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  if (envContent.includes('DATABASE_URL')) {
    console.log('✅ DATABASE_URL found in .env file');
  } else {
    console.log('❌ DATABASE_URL not found in .env file');
  }
} else {
  console.log('❌ .env file not found');
}

console.log('\n🚀 Ready to start server!');
console.log('Use: npm start');
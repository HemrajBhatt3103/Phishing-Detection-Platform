#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');

console.log('🚀 Starting Phishing Detection Platform...');

async function startup() {
  try {
    // Step 1: Generate Prisma client
    console.log('📦 Generating Prisma client...');
    await runCommand('npx', ['prisma', 'generate']);
    
    // Step 2: Initialize database
    console.log('🗄️  Initializing database...');
    await runCommand('npx', ['tsx', path.join(__dirname, '../src/lib/mongodb-init.ts')]);
    
    // Step 3: Start the application
    console.log('🌟 Starting application...');
    const child = spawn('npm', ['run', 'dev'], { 
      stdio: 'inherit',
      shell: true
    });
    
    // Handle graceful shutdown
    process.on('SIGINT', () => {
      console.log('\n🛑 Shutting down gracefully...');
      child.kill('SIGINT');
      process.exit(0);
    });
    
  } catch (error) {
    console.error('❌ Startup failed:', error);
    process.exit(1);
  }
}

function runCommand(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'inherit' });
    
    child.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Command failed with exit code ${code}`));
      }
    });
    
    child.on('error', (error) => {
      reject(error);
    });
  });
}

startup();
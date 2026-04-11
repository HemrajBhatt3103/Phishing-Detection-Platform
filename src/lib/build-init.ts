import { initializeDatabase } from './mongodb-init';

// This file will be executed during the build process
// to ensure MongoDB collections are created and seeded

export async function buildTimeInitialization() {
  console.log('🔨 Running build-time database initialization...');
  
  try {
    // Only initialize if we're in build or production mode
    const isBuildMode = process.env.NEXT_PHASE === 'phase-production-build' || 
                       process.env.NODE_ENV === 'production' ||
                       process.argv.includes('build');
    
    if (isBuildMode) {
      await initializeDatabase();
      console.log('✅ Build-time database initialization completed');
    } else {
      console.log('🚫 Skipping build-time initialization (not in build mode)');
    }
  } catch (error) {
    console.error('❌ Build-time database initialization failed:', error);
    // Don't fail the build if database initialization fails
    // The app will initialize on first request if needed
  }
}

// Auto-run if this file is executed directly
if (require.main === module) {
  buildTimeInitialization()
    .then(() => {
      console.log('Build initialization completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Build initialization failed:', error);
      process.exit(1);
    });
}
const { PrismaClient } = require('@prisma/client');

async function testConnection() {
  console.log('🔍 Testing MongoDB connection...');
  
  const prisma = new PrismaClient({
    log: ['query', 'info', 'warn', 'error'],
  });

  try {
    // Test connection
    await prisma.$connect();
    console.log('✅ MongoDB connection successful!');
    
    // Test database operations
    console.log('📊 Testing database operations...');
    
    // Try to create a test record
    const testAnalysis = await prisma.emailAnalysis.create({
      data: {
        emailContent: 'Test email content',
        phishingScore: 50,
        riskCategory: 'Suspicious',
        analysisResult: '{}'
      }
    });
    
    console.log('✅ Create operation successful!');
    console.log('📝 Created test analysis with ID:', testAnalysis.id);
    
    // Try to read the record
    const foundAnalysis = await prisma.emailAnalysis.findUnique({
      where: { id: testAnalysis.id }
    });
    
    console.log('✅ Read operation successful!');
    console.log('📄 Found analysis:', foundAnalysis.riskCategory);
    
    // Clean up test record
    await prisma.emailAnalysis.delete({
      where: { id: testAnalysis.id }
    });
    
    console.log('✅ Delete operation successful!');
    console.log('🎉 All database operations working correctly!');
    
  } catch (error) {
    console.error('❌ MongoDB connection or operation failed:');
    console.error('Error details:', error.message);
    
    if (error.message.includes('ECONNREFUSED')) {
      console.log('\n💡 Troubleshooting tips:');
      console.log('1. Make sure MongoDB is running');
      console.log('2. Check if MongoDB is listening on port 27017');
      console.log('3. Verify your DATABASE_URL in .env file');
      console.log('4. Check MongoDB service status');
    }
    
    if (error.message.includes('Authentication failed')) {
      console.log('\n💡 Authentication tips:');
      console.log('1. Check MongoDB credentials');
      console.log('2. Verify user permissions');
      console.log('3. Update connection string if needed');
    }
    
  } finally {
    await prisma.$disconnect();
    console.log('🔌 Disconnected from MongoDB');
  }
}

// Run the test
testConnection().catch(console.error);
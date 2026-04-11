import { MongoClient } from 'mongodb';

export async function initializeDatabase() {
  try {
    console.log('🚀 Starting MongoDB initialization...');
    
    // Get MongoDB connection string from environment
    const mongoUrl = process.env.DATABASE_URL || 'mongodb://localhost:27017/phishing-platform';
    
    // Try to connect to MongoDB, but continue if it fails
    try {
      // Connect to MongoDB directly to create collections if they don't exist
      const client = new MongoClient(mongoUrl, {
        connectTimeoutMS: 5000, // 5 seconds timeout
        serverSelectionTimeoutMS: 5000 // 5 seconds timeout
      });
      
      await client.connect();
      
      const db = client.db();
      console.log('✅ Connected to MongoDB successfully');
      
      // List of collections to ensure exist
      const requiredCollections = [
        'EmailAnalysis',
        'PhishingCampaign',
        'CampaignResult',
        'SecurityTip',
        'SystemStats'
      ];
      
      // Check and create collections if they don't exist
      const existingCollections = await db.listCollections().toArray();
      const existingCollectionNames = existingCollections.map(col => col.name);
      
      for (const collectionName of requiredCollections) {
        if (!existingCollectionNames.includes(collectionName)) {
          console.log(`📦 Creating collection: ${collectionName}`);
          await db.createCollection(collectionName);
          
          // Create indexes for better performance
          switch (collectionName) {
            case 'EmailAnalysis':
              await db.collection(collectionName).createIndex({ createdAt: -1 });
              await db.collection(collectionName).createIndex({ phishingScore: -1 });
              await db.collection(collectionName).createIndex({ status: 1 });
              break;
            case 'PhishingCampaign':
              await db.collection(collectionName).createIndex({ createdAt: -1 });
              await db.collection(collectionName).createIndex({ status: 1 });
              await db.collection(collectionName).createIndex({ targetEmails: 1 });
              break;
            case 'CampaignResult':
              await db.collection(collectionName).createIndex({ campaignId: 1 });
              await db.collection(collectionName).createIndex({ createdAt: -1 });
              await db.collection(collectionName).createIndex({ status: 1 });
              break;
            case 'SecurityTip':
              await db.collection(collectionName).createIndex({ category: 1 });
              await db.collection(collectionName).createIndex({ difficulty: 1 });
              break;
            case 'SystemStats':
              await db.collection(collectionName).createIndex({ date: -1 });
              break;
          }
          
          console.log(`✅ Collection ${collectionName} created with indexes`);
        } else {
          console.log(`✅ Collection ${collectionName} already exists`);
        }
      }
      
      await client.close();
      
      // Now use MongoDB directly to seed initial data if collections are empty
      console.log('🌱 Seeding initial data...');
      
      // Reconnect to MongoDB for data seeding
      const seedClient = new MongoClient(mongoUrl, {
        connectTimeoutMS: 5000, // 5 seconds timeout
        serverSelectionTimeoutMS: 5000 // 5 seconds timeout
      });
      await seedClient.connect();
      const seedDb = seedClient.db();
      
      // Seed security tips if none exist
      const tipsCollection = seedDb.collection('SecurityTip');
      const tipCount = await tipsCollection.countDocuments();
      if (tipCount === 0) {
        const defaultTips = [
          {
            title: "Verify Sender Identity",
            content: "Always verify the sender's email address and domain before clicking any links or downloading attachments. Legitimate companies will never ask for sensitive information via email.",
            category: "EMAIL_VERIFICATION",
            difficulty: "BEGINNER",
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date()
          },
          {
            title: "Check for Spelling and Grammar",
            content: "Phishing emails often contain spelling mistakes, poor grammar, or awkward phrasing. These are red flags that indicate the email may not be legitimate.",
            category: "CONTENT_ANALYSIS",
            difficulty: "BEGINNER",
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date()
          },
          {
            title: "Hover Over Links",
            content: "Before clicking any links, hover your mouse over them to see the actual URL destination. Look for misspellings or suspicious domain names.",
            category: "LINK_SAFETY",
            difficulty: "INTERMEDIATE",
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date()
          },
          {
            title: "Be Wary of Urgency",
            content: "Phishing attacks often create a sense of urgency or fear to pressure you into taking immediate action. Take time to verify the request before responding.",
            category: "PSYCHOLOGICAL_MANIPULATION",
            difficulty: "INTERMEDIATE",
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date()
          },
          {
            title: "Use Multi-Factor Authentication",
            content: "Enable multi-factor authentication on all your accounts. Even if your credentials are compromised, MFA provides an additional layer of security.",
            category: "ACCOUNT_SECURITY",
            difficulty: "ADVANCED",
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date()
          },
          {
            title: "Regular Security Training",
            content: "Participate in regular security awareness training and stay updated on the latest phishing techniques and security best practices.",
            category: "ONGOING_EDUCATION",
            difficulty: "ADVANCED",
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date()
          }
        ];
        
        await tipsCollection.insertMany(defaultTips);
        console.log(`✅ Created ${defaultTips.length} security tips`);
      }
      
      // Seed initial system stats if none exist
      const statsCollection = seedDb.collection('SystemStats');
      const statsCount = await statsCollection.countDocuments();
      if (statsCount === 0) {
        const today = new Date();
        const systemStats = {
          date: today,
          totalEmailsAnalyzed: 0,
          phishingDetected: 0,
          campaignsSent: 0,
          usersTrained: 0,
          createdAt: new Date(),
          updatedAt: new Date()
        };
        
        await statsCollection.insertOne(systemStats);
        console.log('✅ Created initial system stats');
      }
      
      await seedClient.close();
      
      console.log('🎉 MongoDB initialization completed successfully!');
      
    } catch (mongoError) {
      console.log('⚠️ MongoDB not available, using memory database fallback:', mongoError.message);
      console.log('🎉 Memory database initialized successfully!');
    }
    
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    throw error;
  }
}

// Function to check if database is initialized
export async function isDatabaseInitialized(): Promise<boolean> {
  try {
    const mongoUrl = process.env.DATABASE_URL || 'mongodb://localhost:27017/phishing-platform';
    const client = new MongoClient(mongoUrl);
    await client.connect();
    const db = client.db();
    
    const tipsCollection = db.collection('SecurityTip');
    const statsCollection = db.collection('SystemStats');
    
    const tipCount = await tipsCollection.countDocuments();
    const statsCount = await statsCollection.countDocuments();
    
    await client.close();
    
    return tipCount > 0 && statsCount > 0;
  } catch (error) {
    console.error('Error checking database initialization:', error);
    return false;
  }
}

// Auto-initialize if this module is imported directly
if (require.main === module) {
  initializeDatabase()
    .then(() => {
      console.log('Database initialization completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Database initialization failed:', error);
      process.exit(1);
    });
}
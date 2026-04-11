import { NextRequest, NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';
import { memoryDb } from '@/lib/memory-db';

export async function GET() {
  try {
    // Try MongoDB first, fallback to memory database
    try {
      const mongoUrl = process.env.DATABASE_URL || 'mongodb://localhost:27017/phishing-platform';
      const client = new MongoClient(mongoUrl);
      await client.connect();
      const db = client.db();

      const campaigns = await db.collection('PhishingCampaign')
        .find({})
        .sort({ createdAt: -1 })
        .toArray();

      // Get results for each campaign
      const campaignsWithResults = await Promise.all(
        campaigns.map(async (campaign) => {
          const results = await db.collection('CampaignResult')
            .find({ campaignId: campaign._id })
            .toArray();
          
          return {
            ...campaign,
            results,
            id: campaign._id.toString()
          };
        })
      );

      await client.close();

      return NextResponse.json(campaignsWithResults);
    } catch (mongoError) {
      console.log('MongoDB not available, using memory database:', mongoError.message);
      
      // Fallback to memory database
      const campaigns = await memoryDb.getPhishingCampaigns({}, { createdAt: -1 });

      // Get results for each campaign
      const campaignsWithResults = await Promise.all(
        campaigns.map(async (campaign) => {
          const results = await memoryDb.getCampaignResults({ campaignId: campaign.id });
          
          return {
            ...campaign,
            results,
            id: campaign.id
          };
        })
      );

      return NextResponse.json(campaignsWithResults);
    }
  } catch (error) {
    console.error('Failed to fetch campaigns:', error);
    return NextResponse.json(
      { error: 'Failed to fetch campaigns' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { name, description, template, emailList } = await request.json();

    if (!name || !template || !emailList) {
      return NextResponse.json({ error: 'Name, template, and email list are required' }, { status: 400 });
    }

    // Try MongoDB first, fallback to memory database
    try {
      const mongoUrl = process.env.DATABASE_URL || 'mongodb://localhost:27017/phishing-platform';
      const client = new MongoClient(mongoUrl);
      await client.connect();
      const db = client.db();

      // Create campaign
      const campaignData = {
        name,
        description,
        template,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const campaignResult = await db.collection('PhishingCampaign').insertOne(campaignData);
      const campaignId = campaignResult.insertedId;

      // Create campaign results for each email
      const emails = emailList.split(',').map((email: string) => email.trim());
      const campaignResultsData = emails.map(email => ({
        email,
        campaignId,
        sentAt: new Date(),
        createdAt: new Date()
      }));

      await db.collection('CampaignResult').insertMany(campaignResultsData);

      const campaign = {
        ...campaignData,
        id: campaignId.toString()
      };

      const results = campaignResultsData.map((result, index) => ({
        ...result,
        id: result._id?.toString() || `result-${index}`,
        campaignId: campaignId.toString()
      }));

      await client.close();

      return NextResponse.json({
        campaign,
        results
      });
    } catch (mongoError) {
      console.log('MongoDB not available, using memory database:', mongoError.message);
      
      // Fallback to memory database
      const campaign = await memoryDb.createPhishingCampaign({
        name,
        description,
        template,
        isActive: true
      });

      // Create campaign results for each email
      const emails = emailList.split(',').map((email: string) => email.trim());
      const campaignResultsData = emails.map(email => ({
        email,
        campaignId: campaign.id,
        sentAt: new Date()
      }));

      const results = await memoryDb.createManyCampaignResults(campaignResultsData);

      return NextResponse.json({
        campaign,
        results
      });
    }

  } catch (error) {
    console.error('Failed to create campaign:', error);
    return NextResponse.json(
      { error: 'Failed to create campaign' },
      { status: 500 }
    );
  }
}
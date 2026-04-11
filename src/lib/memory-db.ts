// Simple in-memory database for demonstration purposes
// This is a temporary solution when MongoDB is not available

interface EmailAnalysis {
  id: string;
  emailContent: string;
  senderEmail?: string;
  subject?: string;
  phishingScore: number;
  riskCategory: 'Safe' | 'Suspicious' | 'Malicious';
  suspiciousKeywords: string;
  analysisResult: string;
  createdAt: Date;
  updatedAt: Date;
}

interface SuspiciousURL {
  id: string;
  url: string;
  domain: string;
  isSuspicious: boolean;
  threatType?: string;
  reputation?: number;
  source: string;
  analysisId: string;
  createdAt: Date;
}

interface PhishingCampaign {
  id: string;
  name: string;
  description?: string;
  template: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface CampaignResult {
  id: string;
  email: string;
  campaignId: string;
  sentAt: Date;
  createdAt: Date;
}

class MemoryDatabase {
  private emailAnalyses: EmailAnalysis[] = [];
  private suspiciousUrls: SuspiciousURL[] = [];
  private phishingCampaigns: PhishingCampaign[] = [];
  private campaignResults: CampaignResult[] = [];
  private counters = {
    emailAnalyses: 1,
    suspiciousUrls: 1,
    phishingCampaigns: 1,
    campaignResults: 1
  };

  // Email Analysis operations
  async createEmailAnalysis(data: Omit<EmailAnalysis, 'id' | 'createdAt' | 'updatedAt'>): Promise<EmailAnalysis> {
    const analysis: EmailAnalysis = {
      ...data,
      id: String(this.counters.emailAnalyses++),
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.emailAnalyses.push(analysis);
    return analysis;
  }

  async getEmailAnalyses(filter: { phishingScore?: { $gte?: number } } = {}, sort = { createdAt: -1 }): Promise<EmailAnalysis[]> {
    let results = [...this.emailAnalyses];
    
    // Apply sorting
    if (sort.createdAt === -1) {
      results.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    } else if (sort.createdAt === 1) {
      results.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    }
    
    return results;
  }

  async countEmailAnalyses(filter: { phishingScore?: { $gte?: number } } = {}): Promise<number> {
    if (filter.phishingScore && filter.phishingScore.$gte) {
      return this.emailAnalyses.filter(a => a.phishingScore >= filter.phishingScore.$gte!).length;
    }
    return this.emailAnalyses.length;
  }

  async getEmailAnalysesSince(date: Date): Promise<EmailAnalysis[]> {
    return this.emailAnalyses.filter(a => a.createdAt >= date);
  }

  // Suspicious URL operations
  async createSuspiciousURL(data: Omit<SuspiciousURL, 'id' | 'createdAt'>): Promise<SuspiciousURL> {
    const url: SuspiciousURL = {
      ...data,
      id: String(this.counters.suspiciousUrls++),
      createdAt: new Date()
    };
    this.suspiciousUrls.push(url);
    return url;
  }

  async getSuspiciousUrls(filter: { analysisId?: string } = {}): Promise<SuspiciousURL[]> {
    if (filter.analysisId) {
      return this.suspiciousUrls.filter(u => u.analysisId === filter.analysisId);
    }
    return [...this.suspiciousUrls];
  }

  // Phishing Campaign operations
  async createPhishingCampaign(data: Omit<PhishingCampaign, 'id' | 'createdAt' | 'updatedAt'>): Promise<PhishingCampaign> {
    const campaign: PhishingCampaign = {
      ...data,
      id: String(this.counters.phishingCampaigns++),
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.phishingCampaigns.push(campaign);
    return campaign;
  }

  async getPhishingCampaigns(filter: Record<string, never> = {}, sort = { createdAt: -1 }): Promise<PhishingCampaign[]> {
    let results = [...this.phishingCampaigns];
    
    // Apply sorting
    if (sort.createdAt === -1) {
      results.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    }
    
    return results;
  }

  // Campaign Result operations
  async createCampaignResult(data: Omit<CampaignResult, 'id' | 'createdAt'>): Promise<CampaignResult> {
    const result: CampaignResult = {
      ...data,
      id: String(this.counters.campaignResults++),
      createdAt: new Date()
    };
    this.campaignResults.push(result);
    return result;
  }

  async createManyCampaignResults(data: Omit<CampaignResult, 'id' | 'createdAt'>[]): Promise<CampaignResult[]> {
    const results = data.map(item => ({
      ...item,
      id: String(this.counters.campaignResults++),
      createdAt: new Date()
    }));
    this.campaignResults.push(...results);
    return results;
  }

  async getCampaignResults(filter: { campaignId?: string } = {}): Promise<CampaignResult[]> {
    if (filter.campaignId) {
      return this.campaignResults.filter(r => r.campaignId === filter.campaignId);
    }
    return [...this.campaignResults];
  }

  // Utility methods
  async clear(): Promise<void> {
    this.emailAnalyses = [];
    this.suspiciousUrls = [];
    this.phishingCampaigns = [];
    this.campaignResults = [];
    this.counters = {
      emailAnalyses: 1,
      suspiciousUrls: 1,
      phishingCampaigns: 1,
      campaignResults: 1
    };
  }

  // Initialize with some demo data
  async initializeDemoData(): Promise<void> {
    await this.clear();
    
    // Create demo email analysis
    const demoAnalysis = await this.createEmailAnalysis({
      emailContent: "Urgent: Your account will be suspended! Click here to verify your account immediately.",
      senderEmail: "security@paypal.com",
      subject: "Account Suspension Notice",
      phishingScore: 85,
      riskCategory: 'Malicious',
      suspiciousKeywords: "urgent, verify, account, suspend, click here, immediately",
      analysisResult: JSON.stringify({
        aiAnalysis: "This email shows strong phishing indicators with urgent language and suspicious requests.",
        foundKeywords: ["urgent", "verify", "account", "suspend", "click here", "immediately"],
        suspiciousUrls: [],
        senderReputation: 25
      })
    });

    // Create demo suspicious URL
    await this.createSuspiciousURL({
      url: "http://suspicious-site.com/verify",
      domain: "suspicious-site.com",
      isSuspicious: true,
      threatType: "Phishing",
      reputation: 10,
      source: "Demo",
      analysisId: demoAnalysis.id
    });

    // Create demo campaign
    const demoCampaign = await this.createPhishingCampaign({
      name: "Security Awareness Campaign",
      description: "Test campaign for security awareness",
      template: "Security training email template",
      isActive: true
    });

    // Create demo campaign results
    await this.createManyCampaignResults([
      { email: "employee1@company.com", campaignId: demoCampaign.id, sentAt: new Date() },
      { email: "employee2@company.com", campaignId: demoCampaign.id, sentAt: new Date() }
    ]);
  }
}

// Export singleton instance
export const memoryDb = new MemoryDatabase();

// Note: Demo data initialization removed - database starts empty
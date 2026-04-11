import { NextRequest, NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';
import { memoryDb } from '@/lib/memory-db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const format = searchParams.get('format') || 'json';
    const pretty = searchParams.get('pretty') === 'true';

    // Try MongoDB first, fallback to memory database
    try {
      const mongoUrl = process.env.DATABASE_URL || 'mongodb://localhost:27017/phishing-platform';
      const client = new MongoClient(mongoUrl);
      await client.connect();
      const db = client.db();

      // Get all email analyses
      const analyses = await db.collection('EmailAnalysis')
        .find({})
        .sort({ createdAt: -1 })
        .toArray();

      // Get URLs for each analysis
      const analysesWithUrls = await Promise.all(
        analyses.map(async (analysis) => {
          const urls = await db.collection('SuspiciousURL')
            .find({ analysisId: analysis._id })
            .toArray();
          
          return {
            ...analysis,
            urls,
            id: analysis._id.toString()
          };
        })
      );

      await client.close();

      return generateReportResponse(analysesWithUrls, format, pretty);
    } catch (mongoError) {
      console.log('MongoDB not available, using memory database:', mongoError.message);
      
      // Fallback to memory database
      const analyses = await memoryDb.getEmailAnalyses({}, { createdAt: -1 });

      // Get URLs for each analysis
      const analysesWithUrls = await Promise.all(
        analyses.map(async (analysis) => {
          const urls = await memoryDb.getSuspiciousUrls({ analysisId: analysis.id });
          
          return {
            ...analysis,
            urls,
            id: analysis.id
          };
        })
      );

      return generateReportResponse(analysesWithUrls, format, pretty);
    }

  } catch (error) {
    console.error('Failed to generate report:', error);
    return NextResponse.json(
      { error: 'Failed to generate report' },
      { status: 500 }
    );
  }
}

function generateReportResponse(analysesWithUrls: any[], format: string, pretty: boolean) {
  if (format === 'csv') {
    // Generate CSV
    const csvHeaders = [
      'ID', 'Date', 'Sender Email', 'Subject', 'Phishing Score', 
      'Risk Category', 'Suspicious Keywords', 'URL Count', 'Malicious URLs'
    ];
    
    const csvRows = analysesWithUrls.map(analysis => [
      analysis.id,
      analysis.createdAt.toISOString(),
      analysis.senderEmail || '',
      analysis.subject || '',
      analysis.phishingScore.toString(),
      analysis.riskCategory,
      analysis.suspiciousKeywords || '',
      analysis.urls.length.toString(),
      analysis.urls.filter(url => url.isSuspicious).length.toString()
    ]);

    const csvContent = [csvHeaders, ...csvRows]
      .map(row => row.map(cell => `"${cell}"`).join(','))
      .join('\n');

    return new NextResponse(csvContent, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': 'attachment; filename="phishing_analysis_report.csv"'
      }
    });
  }

  // Format data for better readability
  const formattedData = {
    report: {
      title: "Phishing Detection Analysis Report",
      generatedAt: new Date().toISOString(),
      totalAnalyses: analysesWithUrls.length,
      summary: {
        totalEmails: analysesWithUrls.length,
        safeEmails: analysesWithUrls.filter(a => a.riskCategory === 'Safe').length,
        suspiciousEmails: analysesWithUrls.filter(a => a.riskCategory === 'Suspicious').length,
        maliciousEmails: analysesWithUrls.filter(a => a.riskCategory === 'Malicious').length,
        averagePhishingScore: analysesWithUrls.reduce((sum, a) => sum + a.phishingScore, 0) / analysesWithUrls.length || 0
      }
    },
    analyses: analysesWithUrls.map(analysis => ({
      id: analysis.id,
      timestamp: analysis.createdAt.toISOString(),
      emailDetails: {
        sender: analysis.senderEmail || 'Unknown',
        subject: analysis.subject || 'No Subject',
        contentLength: analysis.emailContent.length
      },
      analysisResults: {
        phishingScore: Math.round(analysis.phishingScore * 100) / 100,
        riskCategory: analysis.riskCategory,
        riskLevel: getRiskLevel(analysis.phishingScore),
        confidence: getConfidenceLevel(analysis.phishingScore)
      },
      indicators: {
        suspiciousKeywords: analysis.suspiciousKeywords ? 
          analysis.suspiciousKeywords.split(', ').filter(k => k.trim()) : [],
        urlAnalysis: {
          totalUrls: analysis.urls.length,
          suspiciousUrls: analysis.urls.filter(u => u.isSuspicious).length,
          cleanUrls: analysis.urls.filter(u => !u.isSuspicious).length
        }
      },
      detectedUrls: analysis.urls.map(url => ({
        url: url.url,
        domain: url.domain,
        threatType: url.threatType,
        reputation: url.reputation,
        status: url.isSuspicious ? 'MALICIOUS' : 'CLEAN',
        sources: url.source.split(', ').filter(s => s.trim())
      })),
      recommendations: generateRecommendations(analysis)
    }))
  };

  // Return JSON with proper formatting
  const jsonString = pretty ? 
    JSON.stringify(formattedData, null, 2) : 
    JSON.stringify(formattedData);

  return new NextResponse(jsonString, {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': 'attachment; filename="phishing_analysis_report.json"'
    }
  });
}

function getRiskLevel(score: number): string {
  if (score >= 80) return 'CRITICAL';
  if (score >= 60) return 'HIGH';
  if (score >= 40) return 'MEDIUM';
  if (score >= 20) return 'LOW';
  return 'MINIMAL';
}

function getConfidenceLevel(score: number): string {
  if (score >= 70 || score <= 30) return 'HIGH';
  if (score >= 60 || score <= 40) return 'MEDIUM';
  return 'LOW';
}

function generateRecommendations(analysis: any): string[] {
  const recommendations: string[] = [];
  
  if (analysis.phishingScore >= 70) {
    recommendations.push('IMMEDIATE ACTION REQUIRED: This email shows strong indicators of phishing');
    recommendations.push('Do not click any links or download attachments');
    recommendations.push('Report to security team immediately');
  } else if (analysis.phishingScore >= 40) {
    recommendations.push('Exercise caution with this email');
    recommendations.push('Verify sender identity before taking action');
    recommendations.push('Avoid clicking suspicious links');
  }
  
  if (analysis.suspiciousKeywords && analysis.suspiciousKeywords.length > 0) {
    recommendations.push('Email contains suspicious language patterns');
  }
  
  const maliciousUrls = analysis.urls.filter((u: any) => u.isSuspicious).length;
  if (maliciousUrls > 0) {
    recommendations.push(`Detected ${maliciousUrls} potentially malicious URL(s)`);
  }
  
  if (recommendations.length === 0) {
    recommendations.push('Email appears safe - standard security practices apply');
  }
  
  return recommendations;
}
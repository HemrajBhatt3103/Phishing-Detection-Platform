import { NextRequest, NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';
import { memoryDb } from '@/lib/memory-db';

interface AnalysisData {
  createdAt: Date;
  phishingScore: number;
  riskCategory: 'Safe' | 'Suspicious' | 'Malicious';
}

interface DailyStats {
  date: string;
  total: number;
  safe: number;
  suspicious: number;
  malicious: number;
}

interface AwarenessFactors {
  detectionAccuracy: number;
  threatIdentification: number;
  responseTime: number;
  consistency: number;
  improvement: number;
}

function calculateAwarenessScore(analyses: Analysis[], dailyStats: DailyStats[]): number {
  if (analyses.length === 0) {
    return 0; // No data = no awareness score
  }

  const factors: AwarenessFactors = {
    detectionAccuracy: calculateDetectionAccuracy(analyses),
    threatIdentification: calculateThreatIdentification(analyses),
    responseTime: calculateResponseTime(dailyStats),
    consistency: calculateConsistency(dailyStats),
    improvement: calculateImprovementTrend(dailyStats)
  };

  // Weighted calculation (adjust weights based on importance)
  const weights = {
    detectionAccuracy: 0.30,  // How well threats are detected
    threatIdentification: 0.25, // Ability to identify different threat levels
    responseTime: 0.20,       // Consistency of monitoring
    consistency: 0.15,        // Regularity of analysis
    improvement: 0.10         // Trend improvement over time
  };

  const weightedScore = 
    factors.detectionAccuracy * weights.detectionAccuracy +
    factors.threatIdentification * weights.threatIdentification +
    factors.responseTime * weights.responseTime +
    factors.consistency * weights.consistency +
    factors.improvement * weights.improvement;

  return Math.round(Math.min(100, Math.max(0, weightedScore)));
}

function calculateDetectionAccuracy(analyses: AnalysisData[]): number {
  if (analyses.length === 0) return 0;

  // Calculate based on the distribution of risk categories
  const safeCount = analyses.filter(a => a.riskCategory === 'Safe').length;
  const suspiciousCount = analyses.filter(a => a.riskCategory === 'Suspicious').length;
  const maliciousCount = analyses.filter(a => a.riskCategory === 'Malicious').length;

  // Higher score for good distribution (not too many safe, not too many malicious)
  const safeRatio = safeCount / analyses.length;
  const maliciousRatio = maliciousCount / analyses.length;

  // Ideal scenario: some safe, some suspicious, few malicious (good awareness)
  let score = 50; // Base score

  // Bonus for having varied detection (shows awareness)
  if (suspiciousCount > 0) score += 15;
  if (maliciousCount > 0 && maliciousRatio < 0.3) score += 15; // Some malicious but not overwhelming
  if (safeRatio > 0.3 && safeRatio < 0.8) score += 10; // Good balance of safe emails

  // Penalty for too many safe (might not be detecting threats) or too many malicious (overwhelmed)
  if (safeRatio > 0.9) score -= 20;
  if (maliciousRatio > 0.5) score -= 25;

  return Math.max(0, Math.min(100, score));
}

function calculateThreatIdentification(analyses: AnalysisData[]): number {
  if (analyses.length === 0) return 0;

  // Calculate based on the range and appropriateness of phishing scores
  const scores = analyses.map(a => a.phishingScore);
  const avgScore = scores.reduce((sum, score) => sum + score, 0) / scores.length;
  const scoreVariance = scores.reduce((sum, score) => sum + Math.pow(score - avgScore, 2), 0) / scores.length;

  // Good awareness shows varied scores (can distinguish different threat levels)
  let score = 50;

  // Bonus for score variation (shows nuanced analysis)
  if (scoreVariance > 100 && scoreVariance < 1000) score += 20;
  
  // Bonus for appropriate average score (not too high, not too low)
  if (avgScore > 20 && avgScore < 60) score += 15;
  
  // Bonus for having scores across different ranges
  const hasLow = scores.some(s => s < 30);
  const hasMedium = scores.some(s => s >= 30 && s < 70);
  const hasHigh = scores.some(s => s >= 70);
  
  if (hasLow && hasMedium) score += 10;
  if (hasHigh) score += 5;

  return Math.max(0, Math.min(100, score));
}

function calculateResponseTime(dailyStats: DailyStats[]): number {
  if (dailyStats.length === 0) return 0;

  // Calculate based on consistency of daily analysis
  const totalDays = dailyStats.length;
  const activeDays = dailyStats.filter(day => day.total > 0).length;
  
  let score = 0;

  // Score based on consistency
  const consistencyRatio = activeDays / totalDays;
  score += consistencyRatio * 60; // Up to 60 points for consistency

  // Bonus for regular activity (not sporadic)
  if (consistencyRatio > 0.7) score += 20;
  if (consistencyRatio > 0.9) score += 20;

  return Math.max(0, Math.min(100, score));
}

function calculateConsistency(dailyStats: DailyStats[]): number {
  if (dailyStats.length === 0) return 0;

  // Calculate based on the consistency of daily analysis volumes
  const volumes = dailyStats.map(day => day.total).filter(v => v > 0);
  
  if (volumes.length === 0) return 0;

  const avgVolume = volumes.reduce((sum, vol) => sum + vol, 0) / volumes.length;
  const variance = volumes.reduce((sum, vol) => sum + Math.pow(vol - avgVolume, 2), 0) / volumes.length;
  const standardDeviation = Math.sqrt(variance);
  
  // Lower variance = higher consistency
  const coefficientOfVariation = avgVolume > 0 ? standardDeviation / avgVolume : 1;
  
  let score = 100;

  // Penalty for high variation
  if (coefficientOfVariation > 1.0) score -= 40;
  else if (coefficientOfVariation > 0.5) score -= 20;
  else if (coefficientOfVariation > 0.2) score -= 10;

  return Math.max(0, score);
}

function calculateImprovementTrend(dailyStats: DailyStats[]): number {
  if (dailyStats.length < 7) return 50; // Not enough data for trend analysis

  // Sort by date and get the most recent week vs previous week
  const sortedStats = [...dailyStats].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const recentWeek = sortedStats.slice(-7);
  const previousWeek = sortedStats.slice(-14, -7);

  if (previousWeek.length === 0) return 50;

  // Calculate metrics for both periods
  const recentMetrics = calculatePeriodMetrics(recentWeek);
  const previousMetrics = calculatePeriodMetrics(previousWeek);

  // Calculate improvement based on multiple factors
  let score = 50; // Base score

  // Improvement in safe email detection
  if (recentMetrics.safeRatio > previousMetrics.safeRatio) {
    score += 10;
  }

  // Improvement in reducing malicious emails
  if (recentMetrics.maliciousRatio < previousMetrics.maliciousRatio) {
    score += 15;
  }

  // Improvement in overall detection consistency
  if (recentMetrics.consistency > previousMetrics.consistency) {
    score += 10;
  }

  // Improvement in analysis volume
  if (recentMetrics.avgVolume > previousMetrics.avgVolume) {
    score += 5;
  }

  return Math.max(0, Math.min(100, score));
}

function calculatePeriodMetrics(stats: DailyStats[]) {
  if (stats.length === 0) {
    return { safeRatio: 0, maliciousRatio: 0, consistency: 0, avgVolume: 0 };
  }

  const total = stats.reduce((sum, day) => sum + day.total, 0);
  const safe = stats.reduce((sum, day) => sum + day.safe, 0);
  const malicious = stats.reduce((sum, day) => sum + day.malicious, 0);

  const volumes = stats.map(day => day.total).filter(v => v > 0);
  const avgVolume = volumes.length > 0 ? volumes.reduce((sum, vol) => sum + vol, 0) / volumes.length : 0;
  
  const variance = volumes.length > 1 ? 
    volumes.reduce((sum, vol) => sum + Math.pow(vol - avgVolume, 2), 0) / volumes.length : 0;
  const standardDeviation = Math.sqrt(variance);
  const consistency = avgVolume > 0 ? Math.max(0, 100 - (standardDeviation / avgVolume) * 100) : 0;

  return {
    safeRatio: total > 0 ? safe / total : 0,
    maliciousRatio: total > 0 ? malicious / total : 0,
    consistency,
    avgVolume
  };
}

export async function GET() {
  try {
    // Try MongoDB first, fallback to memory database
    try {
      const mongoUrl = process.env.DATABASE_URL || 'mongodb://localhost:27017/phishing-platform';
      const client = new MongoClient(mongoUrl);
      await client.connect();
      const db = client.db();

      // Get total emails analyzed
      const totalEmails = await db.collection('EmailAnalysis').countDocuments();

      // Get threats detected (emails with phishing score >= 40)
      const threatsDetected = await db.collection('EmailAnalysis').countDocuments({
        phishingScore: { $gte: 40 }
      });

      // Calculate detection rate
      const detectionRate = totalEmails > 0 ? (threatsDetected / totalEmails) * 100 : 0;

      // Get email analysis data for the last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const recentAnalyses = await db.collection('EmailAnalysis')
        .find({
          createdAt: { $gte: thirtyDaysAgo }
        })
        .sort({ createdAt: 1 })
        .project({
          createdAt: 1,
          phishingScore: 1,
          riskCategory: 1
        })
        .toArray();

      // Convert to AnalysisData array
      const analyses: AnalysisData[] = recentAnalyses.map(analysis => ({
        createdAt: analysis.createdAt,
        phishingScore: analysis.phishingScore,
        riskCategory: analysis.riskCategory
      }));

      // Group data by day for chart
      const dailyData = recentAnalyses.reduce((acc: any, analysis) => {
        const date = analysis.createdAt.toISOString().split('T')[0];
        if (!acc[date]) {
          acc[date] = {
            date,
            total: 0,
            safe: 0,
            suspicious: 0,
            malicious: 0
          };
        }
        acc[date].total++;
        
        if (analysis.riskCategory === 'Safe') acc[date].safe++;
        else if (analysis.riskCategory === 'Suspicious') acc[date].suspicious++;
        else if (analysis.riskCategory === 'Malicious') acc[date].malicious++;
        
        return acc;
      }, {});

      // Convert to array and sort by date
      const chartData: DailyStats[] = Object.values(dailyData).sort((a: any, b: any) => 
        new Date(a.date).getTime() - new Date(b.date).getTime()
      );

      // Calculate dynamic awareness score
      const awarenessScore = calculateAwarenessScore(analyses, chartData);

      await client.close();

      return NextResponse.json({
        totalEmails,
        threatsDetected,
        detectionRate: Math.round(detectionRate * 10) / 10,
        awarenessScore,
        chartData
      });
    } catch (mongoError) {
      console.log('MongoDB not available, using memory database:', mongoError.message);
      
      // Fallback to memory database
      const totalEmails = await memoryDb.countEmailAnalyses();
      const threatsDetected = await memoryDb.countEmailAnalyses({ phishingScore: { $gte: 40 } });
      const detectionRate = totalEmails > 0 ? (threatsDetected / totalEmails) * 100 : 0;

      // Get email analysis data for the last 30 days
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const recentAnalyses = await memoryDb.getEmailAnalysesSince(thirtyDaysAgo);

      // Convert to AnalysisData array
      const analyses: AnalysisData[] = recentAnalyses.map(analysis => ({
        createdAt: analysis.createdAt,
        phishingScore: analysis.phishingScore,
        riskCategory: analysis.riskCategory
      }));

      // Group data by day for chart
      const dailyData = recentAnalyses.reduce((acc: any, analysis) => {
        const date = analysis.createdAt.toISOString().split('T')[0];
        if (!acc[date]) {
          acc[date] = {
            date,
            total: 0,
            safe: 0,
            suspicious: 0,
            malicious: 0
          };
        }
        acc[date].total++;
        
        if (analysis.riskCategory === 'Safe') acc[date].safe++;
        else if (analysis.riskCategory === 'Suspicious') acc[date].suspicious++;
        else if (analysis.riskCategory === 'Malicious') acc[date].malicious++;
        
        return acc;
      }, {});

      // Convert to array and sort by date
      const chartData: DailyStats[] = Object.values(dailyData).sort((a: any, b: any) => 
        new Date(a.date).getTime() - new Date(b.date).getTime()
      );

      // Calculate dynamic awareness score
      const awarenessScore = calculateAwarenessScore(analyses, chartData);

      return NextResponse.json({
        totalEmails,
        threatsDetected,
        detectionRate: Math.round(detectionRate * 10) / 10,
        awarenessScore,
        chartData
      });
    }

  } catch (error) {
    console.error('Dashboard data error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch dashboard data' },
      { status: 500 }
    );
  }
}
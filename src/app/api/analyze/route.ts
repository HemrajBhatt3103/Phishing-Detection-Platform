import { NextRequest, NextResponse } from 'next/server';
import { checkMultipleUrls } from '@/lib/urlReputation';
import { MongoClient } from 'mongodb';
import { memoryDb } from '@/lib/memory-db';

// ============================================================================
// PHISHING DETECTION ENGINE - IMPROVED VERSION
// Production-grade rules with false positive reduction
// ============================================================================

// Weighted suspicious keywords - focused on credential/payment harvesting intent
// Lower weights for generic words that appear in legitimate emails
const SUSPICIOUS_KEYWORDS = [
  // Credential harvesting - HIGH WEIGHT (strong phishing signal)
  { keyword: 'enter password', weight: 18 },
  { keyword: 'sign in to', weight: 12 },
  { keyword: 'log in to', weight: 12 },
  { keyword: 'login to', weight: 12 },
  { keyword: 'input your', weight: 15 },
  { keyword: 'verify your identity', weight: 14 },
  { keyword: 'confirm your identity', weight: 14 },
  { keyword: 'validate your', weight: 14 },
  
  // MFA/OTP bypass - HIGH WEIGHT (modern attack vector)
  { keyword: 'two-factor', weight: 12 },
  { keyword: '2fa', weight: 12 },
  { keyword: 'authentication code', weight: 14 },
  { keyword: 'verification code', weight: 14 },
  { keyword: 'otp', weight: 14 },
  { keyword: 'security code', weight: 12 },
  { keyword: 'mfa', weight: 12 },
  { keyword: 'one-time password', weight: 14 },
  { keyword: 'enter code', weight: 12 },
  
  // Urgent action - MEDIUM WEIGHT (urgency is a signal but not definitive)
  { keyword: 'urgent action required', weight: 15 },
  { keyword: 'act immediately', weight: 10 },
  { keyword: 'immediate action', weight: 10 },
  { keyword: 'expires in', weight: 8 },
  { keyword: 'expires soon', weight: 8 },
  { keyword: 'limited time offer', weight: 8 },
  { keyword: 'hurry', weight: 6 },
  
  // Account threats - MEDIUM WEIGHT (context matters)
  { keyword: 'account suspended', weight: 12 },
  { keyword: 'account locked', weight: 12 },
  { keyword: 'account closed', weight: 12 },
  { keyword: 'suspended due to', weight: 12 },
  { keyword: 'unauthorized access', weight: 10 },
  { keyword: 'security breach', weight: 8 },
  { keyword: 'compromised', weight: 10 },
  
  // Payment/financial - MEDIUM WEIGHT (legitimate invoices exist)
  { keyword: 'update payment', weight: 14 },
  { keyword: 'verify payment', weight: 14 },
  { keyword: 'confirm payment', weight: 12 },
  { keyword: 'wire transfer', weight: 12 },
  { keyword: 'bitcoin', weight: 15 },
  { keyword: 'gift card', weight: 12 },
  { keyword: 'western union', weight: 10 },
  { keyword: 'moneygram', weight: 10 },
  
  // Prize/lottery - HIGH WEIGHT (almost always phishing)
  { keyword: 'you have won', weight: 15 },
  { keyword: 'congratulations winner', weight: 15 },
  { keyword: 'claim your prize', weight: 14 },
  { keyword: 'free prize', weight: 12 },
  { keyword: 'selected as winner', weight: 15 },
  
  // Fake login page triggers - HIGH WEIGHT
  { keyword: 'click here to sign in', weight: 16 },
  { keyword: 'login below', weight: 14 },
  { keyword: 'sign in below', weight: 14 },
  { keyword: 'click to verify', weight: 14 },
  { keyword: 'login now', weight: 10 },
  { keyword: 'sign in now', weight: 10 },
];

// High-risk phrases - credential harvesting and payment fraud
const HIGH_RISK_PHRASES = [
  // Credential harvesting
  { phrase: 'enter your password', weight: 20 },
  { phrase: 'enter your credentials', weight: 20 },
  { phrase: 'submit your password', weight: 20 },
  { phrase: 'input your password', weight: 20 },
  { phrase: 'type your password', weight: 20 },
  { phrase: 'verify your account', weight: 15 },
  { phrase: 'confirm your account', weight: 15 },
  { phrase: 'validate your account', weight: 15 },
  { phrase: 're-enter your', weight: 18 },
  { phrase: 'reenter your', weight: 18 },
  
  // MFA/OTP bypass
  { phrase: 'enter the code', weight: 18 },
  { phrase: 'provide the code', weight: 18 },
  { phrase: 'share the code', weight: 18 },
  { phrase: 'enter the verification', weight: 18 },
  { phrase: 'authentication required', weight: 14 },
  { phrase: 'verify it\'s you', weight: 16 },
  { phrase: 'confirm it\'s you', weight: 16 },
  { phrase: 'this is you', weight: 12 },
  
  // Account threats
  { phrase: 'account suspended', weight: 14 },
  { phrase: 'account has been suspended', weight: 14 },
  { phrase: 'account locked', weight: 14 },
  { phrase: 'account closed', weight: 14 },
  { phrase: 'unauthorized transaction', weight: 12 },
  { phrase: 'unauthorized access', weight: 12 },
  
  // Payment fraud
  { phrase: 'update your payment', weight: 16 },
  { phrase: 'verify your payment', weight: 16 },
  { phrase: 'confirm your payment', weight: 16 },
  { phrase: 'bank details', weight: 14 },
  { phrase: 'credit card details', weight: 16 },
  { phrase: 'billing information', weight: 14 },
  { phrase: 'update billing', weight: 14 },
  { phrase: 'confirm billing', weight: 14 },
  
  // Social engineering
  { phrase: 'click the link below', weight: 12 },
  { phrase: 'click here to', weight: 10 },
  { phrase: 'login to verify', weight: 16 },
  { phrase: 'sign in to verify', weight: 16 },
  { phrase: 'act now or lose', weight: 12 },
  { phrase: 'immediately or', weight: 10 },
  
  // Prize/lottery
  { phrase: 'you have won', weight: 16 },
  { phrase: 'congratulations you', weight: 14 },
  { phrase: 'claim your free', weight: 14 },
  { phrase: 'urgent prize', weight: 16 },
];

// Suspicious patterns - weighted by threat severity
const SUSPICIOUS_PATTERNS = [
  // URL shorteners - MEDIUM (legitimate use exists)
  { pattern: /https?:\/\/\S*bit\.ly\S*/gi, weight: 8, description: 'URL shorteners' },
  { pattern: /https?:\/\/\S*tinyurl\.com\S*/gi, weight: 8, description: 'URL shorteners' },
  { pattern: /https?:\/\/\S*goo\.gl\S*/gi, weight: 8, description: 'URL shorteners' },
  { pattern: /https?:\/\/\S*t\.co\S*/gi, weight: 6, description: 'Twitter shortener' },
  { pattern: /https?:\/\/\S*ow\.ly\S*/gi, weight: 8, description: 'URL shorteners' },
  
  // Suspicious TLDs - HIGH (often used for phishing)
  { pattern: /https?:\/\/[^\s]*\.(xyz|top|ru|cn|pw|tk|ml|ga|cf|gq|xyz|work|link|click|review|club|world|stream|gq)\//gi, weight: 15, description: 'Suspicious TLD' },
  
  // IP-based URLs - HIGH
  { pattern: /https?:\/\/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/gi, weight: 18, description: 'IP-based URL' },
  
  // Fake login form detection - HIGH
  { pattern: /<input[^>]*type=["']?password["']?/gi, weight: 20, description: 'Password field in HTML' },
  { pattern: /<form[^>]*action=["']https?:\/\/[^"']+["']/gi, weight: 12, description: 'Form posting to URL' },
  { pattern: /<input[^>]*name=["']?(email|username|password|passwd|pwd)["']?/gi, weight: 18, description: 'Credential input fields' },
  
  // Credential request patterns
  { pattern: /type=["']text["'][^>]*name=["']?(email|e-mail|username|user)["']?/gi, weight: 14, description: 'Email input field' },
  
  // Excessive punctuation - MEDIUM (can be legitimate marketing)
  { pattern: /!!!+/g, weight: 4, description: 'Excessive exclamation marks' },
  { pattern: /\?\?\?+/g, weight: 3, description: 'Excessive question marks' },
  
  // HTML obfuscation - HIGH
  { pattern: /<a[^>]*href=["']http[^"']*["'][^>]*>[^<]*<\/a>/gi, weight: 8, description: 'Anchor with external link' },
  { pattern: /onclick=["'][^"']+/gi, weight: 15, description: 'JavaScript event handlers' },
];

// ============================================================================
// LEGITIMACY SIGNALS - Negative indicators that reduce phishing score
// ============================================================================
const LEGITIMACY_SIGNALS = [
  // Newsletter indicators
  { pattern: /unsubscribe/i, weight: -15, description: 'Unsubscribe link' },
  { pattern: /you are receiving this email because/i, weight: -10, description: 'Opt-in notice' },
  { pattern: /mailing list/i, weight: -20, description: 'Mailing list reference' },
  { pattern: /privacy policy/i, weight: -10, description: 'Privacy policy reference' },
  { pattern: /our mailing address/i, weight: -15, description: 'Physical address in footer' },
  { pattern: /\d+\s+\w+\s+(street|st|avenue|ave|road|rd|boulevard|blvd)/i, weight: -12, description: 'Street address' },
  { pattern: /company\s+(name|address)/i, weight: -10, description: 'Company reference' },
  { pattern: /this email was sent to/i, weight: -12, description: 'Recipient notice' },
  { pattern: /update your preferences/i, weight: -10, description: 'Preference center' },
  { pattern: /manage your subscription/i, weight: -12, description: 'Subscription management' },
  
  // Technical/mailing list indicators
  { pattern: /message-id:/i, weight: -25, description: 'Email headers present' },
  { pattern: /x-mailer:/i, weight: -20, description: 'Email client header' },
  { pattern: /list-help/i, weight: -25, description: 'Mailing list help' },
  { pattern: /list-unsubscribe/i, weight: -25, description: 'Mailing list unsubscribe' },
  { pattern: /mailman/i, weight: -25, description: 'Mailman mailing list' },
  { pattern: /return-path:/i, weight: -15, description: 'Email return path' },
  { pattern: /received: from/i, weight: -10, description: 'EmailReceived headers' },
  { pattern: /delivered-to:/i, weight: -10, description: 'Delivery headers' },
  
  // Thread/reply indicators
  { pattern: /^on\s+\w+,?\s+\d+\s+\w+\s+\d+/im, weight: -15, description: 'Quoted message header' },
  { pattern: /^wrote:$/im, weight: -12, description: 'Reply quote marker' },
  { pattern: /^>\s+/im, weight: -10, description: 'Reply quotation marks' },
  { pattern: /^from:\s*\[/im, weight: -15, description: 'Email forward header' },
  { pattern: /^subject:\s*re:/im, weight: -15, description: 'Reply subject' },
  { pattern: /^subject:\s*fw:/im, weight: -15, description: 'Forwarded subject' },
  
  // Code/technical content indicators
  { pattern: /```[\s\S]*```/g, weight: -20, description: 'Code block' },
  { pattern: /`[^`]+`/g, weight: -8, description: 'Inline code' },
  { pattern: /\b(function|const|let|var|class|import|export)\s+\w+/g, weight: -10, description: 'Programming keywords' },
  { pattern: /\bgit\s+(commit|branch|merge|pull|push)\b/i, weight: -15, description: 'Git commands' },
  { pattern: /\berror\b|\bfail\b|\bsuccess\b|\bwarning\b/i, weight: -8, description: 'Log-level indicators' },
  { pattern: /\d+\.\d+\.\d+\.\d+/g, weight: -5, description: 'Version numbers' },
  { pattern: /\b(v\d+\.\d+\.\d+)\b/g, weight: -8, description: 'Software version' },
  
  // Legal/compliance indicators
  { pattern: /terms of service/i, weight: -10, description: 'Terms of service' },
  { pattern: /Terms & Conditions/i, weight: -10, description: 'Terms and conditions' },
  { pattern: /gdpr|ccpa/i, weight: -10, description: 'Privacy regulation reference' },
  { pattern: /can-spam/i, weight: -15, description: 'CAN-SPAM compliance' },
];

// Legitimate domains - major brands often impersonated
const LEGITIMATE_DOMAINS = [
  // Financial
  'paypal.com', 'amazon.com', 'chase.com', 'bankofamerica.com', 'wellsfargo.com',
  'citibank.com', 'capitalone.com', 'usbank.com', 'pnc.com', 'tdbank.com',
  'amex.com', 'discover.com', 'visa.com', 'mastercard.com',
  
  // Tech/SaaS
  'microsoft.com', 'apple.com', 'google.com', 'facebook.com', 'twitter.com',
  'instagram.com', 'linkedin.com', 'github.com', 'slack.com', 'zoom.us',
  'dropbox.com', 'adobe.com', 'salesforce.com', 'amazonaws.com', 'cloudflare.com',
  'atlassian.com', ' Atlassian .com', 'zendesk.com', 'shopify.com',
  
  // Government
  'irs.gov', 'ssa.gov', 'usps.com', 'fedex.com', 'ups.com', 'dhl.com',
  
  // Telecom
  'verizon.com', 'att.com', 't-mobile.com', 'comcast.com', 'spectrum.com',
  
  // Streaming
  'netflix.com', 'hulu.com', 'disneyplus.com', 'spotify.com',
];

// Known-safe email domains - should NOT be flagged as suspicious on their own
const KNOWN_SAFE_DOMAINS = [
  'gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'aol.com',
  'icloud.com', 'mail.com', 'protonmail.com', 'tutanota.com', 'zoho.com',
  'yandex.com', 'gmx.com',
];

// Suspicious TLDs often used for phishing
const SUSPICIOUS_TLDS = [
  'xyz', 'top', 'ru', 'cn', 'pw', 'tk', 'ml', 'ga', 'cf', 'gq',
  'work', 'link', 'click', 'review', 'club', 'world', 'stream',
  'online', 'site', 'website', 'space', 'fun',
];

// Brand squatting variations - detect lookalike domains
const BRAND_SQUATTING_PATTERNS = [
  { brand: 'paypal', variations: ['paypaI', 'paypa1', 'paypai', 'paypaI.com', 'paypalverify', 'paypal-support'] },
  { brand: 'amazon', variations: ['amaz0n', 'amazom', 'amazonn', 'amazon-support', 'amazonverify'] },
  { brand: 'microsoft', variations: ['micros0ft', 'mircosoft', 'microsoft-support', 'microsoftverify'] },
  { brand: 'apple', variations: ['app1e', 'aple', 'apple-support', 'apple-id', 'appleverify'] },
  { brand: 'google', variations: ['g0ogle', 'googel', 'google-support', 'googlesuite'] },
  { brand: 'facebook', variations: ['faceb00k', 'facebok', 'facebook-support', 'meta-support'] },
  { brand: 'netflix', variations: ['netf1ix', 'netflix-support', 'netflixverify'] },
  { brand: 'chase', variations: ['chasebank', 'chase-support', 'chase-secure'] },
  { brand: 'wellsfargo', variations: ['wellsfargobank', 'wellsfargo-support'] },
  { brand: 'bankofamerica', variations: ['bankofamer1ca', 'bofa', 'bofaSupport'] },
];

// URL extraction regex
const URL_REGEX = /https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)/gi;

// Type definition for URL check result
interface UrlCheckResult {
  url: string;
  domain: string;
  isSuspicious: boolean;
  threatType: string;
  reputation: number;
  sources: string[];
}

// Analysis result interface
interface AnalysisResult {
  score: number;
  details: {
    keywords: { found: string[]; score: number };
    phrases: { found: string[]; score: number };
    patterns: { found: string[]; score: number };
    sender: { score: number; issues: string[] };
    urls: { count: number; score: number };
    urgency: { score: number; indicators: string[] };
    grammar: { score: number; issues: string[] };
  };
  riskFactors: string[];
  recommendations: string[];
}

function performLocalAnalysis(emailContent: string, senderEmail?: string, subject?: string): AnalysisResult {
  const result: AnalysisResult = {
    score: 0,
    details: {
      keywords: { found: [], score: 0 },
      phrases: { found: [], score: 0 },
      patterns: { found: [], score: 0 },
      sender: { score: 0, issues: [] },
      urls: { count: 0, score: 0 },
      urgency: { score: 0, indicators: [] },
      grammar: { score: 0, issues: [] }
    },
    riskFactors: [],
    recommendations: []
  };

  const content = (emailContent + ' ' + (subject || '')).toLowerCase();

  // 1. Keyword analysis
  for (const { keyword, weight } of SUSPICIOUS_KEYWORDS) {
    if (content.includes(keyword.toLowerCase())) {
      result.details.keywords.found.push(keyword);
      result.details.keywords.score += weight;
    }
  }

  // 2. High-risk phrase analysis
  for (const { phrase, weight } of HIGH_RISK_PHRASES) {
    if (content.includes(phrase.toLowerCase())) {
      result.details.phrases.found.push(phrase);
      result.details.phrases.score += weight;
    }
  }

  // 3. Pattern analysis
  for (const { pattern, weight, description } of SUSPICIOUS_PATTERNS) {
    const matches = emailContent.match(pattern);
    if (matches && matches.length > 0) {
      result.details.patterns.found.push(`${description} (${matches.length})`);
      result.details.patterns.score += weight * Math.min(matches.length, 3); // Cap at 3 instances
    }
  }

  // 4. URL analysis
  const urls = emailContent.match(URL_REGEX) || [];
  result.details.urls.count = urls.length;
  result.details.urls.score = urls.length * 8; // Each URL adds 8 points

  // 5. Sender analysis
  if (senderEmail) {
    const senderLower = senderEmail.toLowerCase();
    
    // Check for suspicious domains
    const domainMatch = senderEmail.match(/@(.+)/);
    if (domainMatch) {
      const domain = domainMatch[1].toLowerCase();
      if (SUSPICIOUS_TLDS.includes(domain)) {
        result.details.sender.score += 15;
        result.details.sender.issues.push('Free email domain used for business communication');
      }
    }

    // Check for impersonation
    for (const legitDomain of LEGITIMATE_DOMAINS) {
      if (senderLower.includes(legitDomain.split('.')[0]) && !senderLower.includes(legitDomain)) {
        result.details.sender.score += 20;
        result.details.sender.issues.push(`Potential impersonation of ${legitDomain}`);
      }
    }

    // Check for suspicious patterns in sender email
    if (senderEmail.includes('noreply') || senderEmail.includes('no-reply')) {
      result.details.sender.score += 10;
      result.details.sender.issues.push('No-reply sender address');
    }
    
    if (senderEmail.match(/[\d]{5,}/)) {
      result.details.sender.score += 15;
      result.details.sender.issues.push('Contains numbers (potential random generation)');
    }
  }

  // 6. Urgency analysis
  const urgencyWords = ['urgent', 'immediately', 'asap', 'hurry', 'quick', 'fast', 'now', 'today', 'expires', 'deadline'];
  for (const word of urgencyWords) {
    if (content.includes(word)) {
      result.details.urgency.indicators.push(word);
      result.details.urgency.score += 5;
    }
  }

  // 7. Grammar and structure analysis
  const sentences = emailContent.split(/[.!?]+/).filter(s => s.trim().length > 0);
  let allCapsSentences = 0;
  let excessivePunctuation = 0;

  for (const sentence of sentences) {
    const trimmed = sentence.trim();
    if (trimmed.length > 0 && trimmed === trimmed.toUpperCase()) {
      allCapsSentences++;
    }
    if (trimmed.match(/[!?.]{3,}/)) {
      excessivePunctuation++;
    }
  }

  if (allCapsSentences > sentences.length * 0.3) {
    result.details.grammar.score += 10;
    result.details.grammar.issues.push('Excessive use of all caps');
  }

  if (excessivePunctuation > 2) {
    result.details.grammar.score += 8;
    result.details.grammar.issues.push('Excessive punctuation');
  }

  // Calculate total score
  result.score = Math.min(100, 
    result.details.keywords.score +
    result.details.phrases.score +
    result.details.patterns.score +
    result.details.sender.score +
    result.details.urls.score +
    result.details.urgency.score +
    result.details.grammar.score
  );

  // Generate risk factors
  if (result.details.keywords.found.length > 5) {
    result.riskFactors.push('High number of suspicious keywords detected');
  }
  if (result.details.phrases.found.length > 2) {
    result.riskFactors.push('Multiple high-risk phrases present');
  }
  if (result.details.urls.count > 3) {
    result.riskFactors.push('Multiple URLs in email content');
  }
  if (result.details.sender.score > 20) {
    result.riskFactors.push('Sender address shows suspicious characteristics');
  }
  if (result.details.urgency.score > 15) {
    result.riskFactors.push('High urgency indicators detected');
  }

  // Generate recommendations
  if (result.score < 20) {
    result.recommendations.push('Email appears safe - no action needed');
  } else if (result.score < 40) {
    result.recommendations.push('Verify sender before taking any action');
    result.recommendations.push('Avoid clicking links if unsure');
  } else if (result.score < 70) {
    result.recommendations.push('Do not click any links or download attachments');
    result.recommendations.push('Verify sender through alternative contact method');
    result.recommendations.push('Report as suspicious if possible');
  } else {
    result.recommendations.push('HIGH RISK - Delete immediately');
    result.recommendations.push('Do not respond or click any links');
    result.recommendations.push('Report to security team');
    result.recommendations.push('Block sender address');
  }

  return result;
}

function generateAiAnalysis(result: AnalysisResult, emailContent: string): string {
  const { score, details, riskFactors, recommendations } = result;
  
  let analysis = `Phishing Risk Analysis Score: ${score}/100\n\n`;
  
  analysis += `Risk Assessment: ${score >= 70 ? 'HIGH RISK' : score >= 40 ? 'MEDIUM RISK' : 'LOW RISK'}\n\n`;
  
  if (details.keywords.found.length > 0) {
    analysis += `Suspicious Keywords Found (${details.keywords.found.length}): ${details.keywords.found.join(', ')}\n`;
  }
  
  if (details.phrases.found.length > 0) {
    analysis += `High-Risk Phrases Detected (${details.phrases.found.length}): ${details.phrases.found.join(', ')}\n`;
  }
  
  if (details.patterns.found.length > 0) {
    analysis += `Suspicious Patterns: ${details.patterns.found.join(', ')}\n`;
  }
  
  if (details.urls.count > 0) {
    analysis += `URLs Detected: ${details.urls.count} (potential phishing links)\n`;
  }
  
  if (details.sender.issues.length > 0) {
    analysis += `Sender Issues: ${details.sender.issues.join(', ')}\n`;
  }
  
  if (riskFactors.length > 0) {
    analysis += `\nKey Risk Factors:\n`;
    riskFactors.forEach(factor => {
      analysis += `- ${factor}\n`;
    });
  }
  
  analysis += `\nRecommendations:\n`;
  recommendations.forEach(rec => {
    analysis += `- ${rec}\n`;
  });
  
  return analysis;
}

export async function POST(request: NextRequest) {
  try {
    const { emailContent, senderEmail, subject } = await request.json();

    if (!emailContent) {
      return NextResponse.json({ error: 'Email content is required' }, { status: 400 });
    }

    // Extract URLs from email content
    const urls = emailContent.match(URL_REGEX) || [];
    
    // Perform local rule-based analysis
    const analysisResult = performLocalAnalysis(emailContent, senderEmail, subject);
    
    // Generate AI-like analysis text
    const aiAnalysis = generateAiAnalysis(analysisResult, emailContent);
    
    // Analyze URLs using free APIs (PhishTank, Google Safe Browsing, URLhaus)
    const suspiciousUrls: UrlCheckResult[] = await checkMultipleUrls(urls);

    // Calculate sender reputation (simplified)
    let senderReputation = 75;
    if (senderEmail) {
      // Simple heuristics for sender reputation
      if (senderEmail.includes('noreply') || senderEmail.includes('no-reply')) {
        senderReputation -= 20;
      }
      if (senderEmail.match(/[\d]{5,}/)) {
        senderReputation -= 30;
      }
      if (analysisResult.details.sender.score > 20) {
        senderReputation -= analysisResult.details.sender.score;
      }
    }
    senderReputation = Math.max(0, Math.min(100, senderReputation));

    // Adjust phishing score based on URL analysis
    let phishingScore = analysisResult.score;
    const suspiciousUrlCount = suspiciousUrls.filter(url => url.isSuspicious).length;
    phishingScore += suspiciousUrlCount * 15;

    // Normalize score to 0-100
    phishingScore = Math.min(100, Math.max(0, phishingScore));

    // Determine risk category
    let riskCategory: 'Safe' | 'Suspicious' | 'Malicious' = 'Safe';
    if (phishingScore >= 70) {
      riskCategory = 'Malicious';
    } else if (phishingScore >= 40) {
      riskCategory = 'Suspicious';
    }

    // Get found keywords for response
    const foundKeywords = [
      ...analysisResult.details.keywords.found,
      ...analysisResult.details.phrases.found
    ];

    // Create analysis summary
    const analysisSummary = generateAnalysisSummary(phishingScore, riskCategory, foundKeywords, suspiciousUrls);

    // Save to database using memory database (fallback when MongoDB is not available)
    try {
      // Try MongoDB first
      const mongoUrl = process.env.DATABASE_URL || 'mongodb://localhost:27017/phishing-platform';
      const client = new MongoClient(mongoUrl);
      await client.connect();
      const db = client.db();

      // Save email analysis
      const emailAnalysisData = {
        emailContent,
        senderEmail,
        subject,
        phishingScore,
        riskCategory,
        suspiciousKeywords: foundKeywords.join(', '),
        analysisResult: JSON.stringify({
          aiAnalysis,
          foundKeywords,
          suspiciousUrls,
          senderReputation,
          analysisDetails: analysisResult
        }),
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const emailAnalysisResult = await db.collection('EmailAnalysis').insertOne(emailAnalysisData);
      const emailAnalysisId = emailAnalysisResult.insertedId;

      // Save suspicious URLs
      for (const url of suspiciousUrls) {
        const urlData = {
          url: url.url,
          domain: url.domain,
          isSuspicious: url.isSuspicious,
          threatType: url.threatType,
          reputation: url.reputation,
          source: url.sources.join(', '),
          analysisId: emailAnalysisId,
          createdAt: new Date()
        };

        await db.collection('SuspiciousURL').insertOne(urlData);
      }

      await client.close();

      return NextResponse.json({
        id: emailAnalysisId.toString(),
        phishingScore,
        riskCategory,
        suspiciousKeywords: foundKeywords,
        suspiciousUrls,
        senderReputation,
        analysisSummary,
        aiAnalysis,
        analysisDetails: analysisResult
      });
    } catch (mongoError: unknown) {
      console.log('MongoDB not available, using memory database:', mongoError instanceof Error ? mongoError.message : String(mongoError));
      
      // Fallback to memory database
      const emailAnalysis = await memoryDb.createEmailAnalysis({
        emailContent,
        senderEmail,
        subject,
        phishingScore,
        riskCategory,
        suspiciousKeywords: foundKeywords.join(', '),
        analysisResult: JSON.stringify({
          aiAnalysis,
          foundKeywords,
          suspiciousUrls,
          senderReputation,
          analysisDetails: analysisResult
        })
      });

      // Save suspicious URLs
      for (const url of suspiciousUrls) {
        await memoryDb.createSuspiciousURL({
          url: url.url,
          domain: url.domain,
          isSuspicious: url.isSuspicious,
          threatType: url.threatType,
          reputation: url.reputation,
          source: url.sources.join(', '),
          analysisId: emailAnalysis.id
        });
      }

      return NextResponse.json({
        id: emailAnalysis.id,
        phishingScore,
        riskCategory,
        suspiciousKeywords: foundKeywords,
        suspiciousUrls,
        senderReputation,
        analysisSummary,
        aiAnalysis,
        analysisDetails: analysisResult
      });
    }

  } catch (error) {
    console.error('Email analysis error:', error);
    return NextResponse.json(
      { error: 'Failed to analyze email' },
      { status: 500 }
    );
  }
}

function generateAnalysisSummary(score: number, category: string, keywords: string[], urls: any[]): string {
  if (category === 'Safe') {
    return 'This email appears to be legitimate with no significant phishing indicators detected.';
  }
  
  let summary = `This email shows ${category.toLowerCase()} characteristics. `;
  
  if (keywords.length > 0) {
    summary += `Detected ${keywords.length} suspicious indicators including: ${keywords.slice(0, 3).join(', ')}. `;
  }
  
  if (urls.length > 0) {
    const suspiciousCount = urls.filter(u => u.isSuspicious).length;
    if (suspiciousCount > 0) {
      summary += `Found ${suspiciousCount} potentially malicious URLs. `;
    }
  }
  
  if (score >= 70) {
    summary += 'High probability of phishing - exercise extreme caution.';
  } else if (score >= 40) {
    summary += 'Moderate risk - verify the sender and avoid clicking links.';
  }
  
  return summary;
}
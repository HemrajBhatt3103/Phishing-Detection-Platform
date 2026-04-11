import { NextRequest, NextResponse } from 'next/server';

// PhishTank API integration
const PHISHTANK_API_URL = 'https://data.phishtank.com/data/online-valid.json';

// Cache for PhishTank data to avoid frequent API calls
let phishTankCache: any[] = [];
let lastCacheUpdate = 0;
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

// Google Safe Browsing API (free tier)
const GOOGLE_SAFE_BROWSING_API_KEY = process.env.GOOGLE_SAFE_BROWSING_API_KEY || '';
const GOOGLE_SAFE_BROWSING_URL = 'https://safebrowsing.googleapis.com/v4/threatMatches:find';

// URLhaus API (free malware database)
const URLHAUS_API_URL = 'https://urlhaus-api.abuse.ch/v1/urls/';

export async function checkUrlReputation(url: string) {
  try {
    const domain = extractDomain(url);
    const results = {
      url,
      domain,
      isSuspicious: false,
      threatType: 'Clean',
      reputation: 100,
      sources: [] as string[]
    };

    // Check against PhishTank
    const phishTankResult = await checkPhishTank(url, domain);
    if (phishTankResult.isPhishing) {
      results.isSuspicious = true;
      results.threatType = 'Phishing';
      results.reputation = Math.min(results.reputation, 10);
      results.sources.push('PhishTank');
    }

    // Check against Google Safe Browsing (if API key available)
    if (GOOGLE_SAFE_BROWSING_API_KEY) {
      const googleResult = await checkGoogleSafeBrowsing(url);
      if (googleResult.isMalicious) {
        results.isSuspicious = true;
        results.threatType = googleResult.threatType || 'Malicious';
        results.reputation = Math.min(results.reputation, 5);
        results.sources.push('Google Safe Browsing');
      }
    }

    // Check against URLhaus
    const urlhausResult = await checkURLhaus(url, domain);
    if (urlhausResult.isMalicious) {
      results.isSuspicious = true;
      results.threatType = urlhausResult.threatType || 'Malware';
      results.reputation = Math.min(results.reputation, 0);
      results.sources.push('URLhaus');
    }

    // Apply heuristic checks as fallback
    if (!results.isSuspicious) {
      const heuristicResult = applyHeuristicChecks(url, domain);
      if (heuristicResult.isSuspicious) {
        results.isSuspicious = true;
        results.threatType = heuristicResult.threatType;
        results.reputation = heuristicResult.reputation;
        results.sources.push('Heuristic Analysis');
      }
    }

    return results;
  } catch (error) {
    console.error('URL reputation check error:', error);
    // Fallback to heuristic analysis
    return applyHeuristicChecks(url, extractDomain(url));
  }
}

async function checkPhishTank(url: string, domain: string) {
  try {
    // Check if we need to update cache
    const now = Date.now();
    if (now - lastCacheUpdate > CACHE_DURATION || phishTankCache.length === 0) {
      await updatePhishTankCache();
    }

    // Check if URL or domain is in PhishTank database
    const isPhishing = phishTankCache.some(entry => {
      return entry.url === url || 
             entry.url.includes(domain) || 
             domain.includes(entry.url);
    });

    return { isPhishing };
  } catch (error) {
    console.error('PhishTank check error:', error);
    return { isPhishing: false };
  }
}

async function updatePhishTankCache() {
  try {
    const response = await fetch(PHISHTANK_API_URL);
    if (response.ok) {
      const data = await response.json();
      phishTankCache = Array.isArray(data) ? data : [];
      lastCacheUpdate = Date.now();
      console.log(`Updated PhishTank cache with ${phishTankCache.length} entries`);
    }
  } catch (error) {
    console.error('Failed to update PhishTank cache:', error);
  }
}

async function checkGoogleSafeBrowsing(url: string) {
  if (!GOOGLE_SAFE_BROWSING_API_KEY) {
    return { isMalicious: false };
  }

  try {
    const requestBody = {
      client: {
        clientId: 'phishing-detection-platform',
        clientVersion: '1.0'
      },
      threatInfo: {
        threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE'],
        platformTypes: ['ANY_PLATFORM'],
        threatEntryTypes: ['URL'],
        threatEntries: [{ url }]
      }
    };

    const response = await fetch(`${GOOGLE_SAFE_BROWSING_URL}?key=${GOOGLE_SAFE_BROWSING_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody)
    });

    if (response.ok) {
      const data = await response.json();
      const isMalicious = data.matches && data.matches.length > 0;
      const threatType = isMalicious ? data.matches[0].threatType : null;
      return { isMalicious, threatType };
    }
  } catch (error) {
    console.error('Google Safe Browsing check error:', error);
  }

  return { isMalicious: false };
}

async function checkURLhaus(url: string, domain: string) {
  try {
    // Check recent URLs from URLhaus
    const response = await fetch(URLHAUS_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        url: url
      })
    });

    if (response.ok) {
      const data = await response.json();
      const isMalicious = data.query_status === 'ok' && data.urls && data.urls.length > 0;
      const threatType = isMalicious ? 'Malware' : null;
      return { isMalicious, threatType };
    }
  } catch (error) {
    console.error('URLhaus check error:', error);
  }

  return { isMalicious: false };
}

function extractDomain(url: string): string {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname;
  } catch {
    // If URL parsing fails, try to extract domain manually
    const domainMatch = url.match(/https?:\/\/([^\/]+)/);
    return domainMatch ? domainMatch[1] : url;
  }
}

function applyHeuristicChecks(url: string, domain: string) {
  let suspicionScore = 0;
  let threatType = 'Suspicious';

  // Check for URL shorteners
  const shorteners = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd'];
  if (shorteners.some(shortener => domain.includes(shortener))) {
    suspicionScore += 30;
    threatType = 'URL Shortener';
  }

  // Check for IP addresses instead of domain names
  if (/[\d]{1,3}\.[\d]{1,3}\.[\d]{1,3}\.[\d]{1,3}/.test(domain)) {
    suspicionScore += 40;
    threatType = 'IP Address';
  }

  // Check for excessively long domains
  if (domain.length > 50) {
    suspicionScore += 20;
  }

  // Check for suspicious TLDs
  const suspiciousTLDs = ['.tk', '.ml', '.ga', '.cf', '.gq', '.top', '.click', '.download'];
  if (suspiciousTLDs.some(tld => domain.toLowerCase().endsWith(tld))) {
    suspicionScore += 25;
    threatType = 'Suspicious TLD';
  }

  // Check for homoglyph attacks (non-ASCII characters)
  if (/[^\x00-\x7F]/.test(domain)) {
    suspicionScore += 35;
    threatType = 'Homoglyph Attack';
  }

  // Check for excessive subdomains
  const subdomainCount = domain.split('.').length - 2;
  if (subdomainCount > 3) {
    suspicionScore += 15;
  }

  // Calculate reputation based on suspicion score
  const reputation = Math.max(0, 100 - suspicionScore);
  const isSuspicious = suspicionScore > 20;

  return {
    url,
    domain,
    isSuspicious,
    threatType,
    reputation,
    sources: ['Heuristic Analysis']
  };
}

// Utility function to check multiple URLs at once
export async function checkMultipleUrls(urls: string[]) {
  const results = await Promise.all(
    urls.map(url => checkUrlReputation(url))
  );
  return results;
}
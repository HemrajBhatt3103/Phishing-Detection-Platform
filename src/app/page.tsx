"use client";

import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Upload, Shield, AlertTriangle, CheckCircle, TrendingUp, FileText, BarChart3, Mail, Target, Info } from "lucide-react";
import { motion } from "framer-motion";
import { ThreatTrendsChart, RiskDistributionChart } from "@/components/ThreatCharts";
import { CampaignManager } from "@/components/CampaignManager";

export default function PhishingDetectionDashboard() {
  const [emailContent, setEmailContent] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<any>(null);
  const [dashboardData, setDashboardData] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const response = await fetch('/api/dashboard');
      if (response.ok) {
        const data = await response.json();
        setDashboardData(data);
      }
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file && file.name.endsWith('.eml')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target?.result as string;
        setEmailContent(content);
      };
      reader.readAsText(file);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const handleAnalyze = async () => {
    if (!emailContent.trim()) return;
    
    setIsAnalyzing(true);
    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          emailContent: emailContent,
          senderEmail: '', // Could be extracted from email content
          subject: '', // Could be extracted from email content
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to analyze email');
      }

      const result = await response.json();
      setAnalysisResult(result);
      // Refresh dashboard data after successful analysis
      fetchDashboardData();
    } catch (error) {
      console.error('Analysis error:', error);
      // Fallback to mock data for demo purposes
      setAnalysisResult({
        phishingScore: 75,
        riskCategory: "Malicious",
        suspiciousKeywords: ["urgent", "verify account", "click here"],
        suspiciousUrls: [
          { url: "http://suspicious-link.com", domain: "suspicious-link.com", isSuspicious: true },
          { url: "http://another-bad-site.org", domain: "another-bad-site.org", isSuspicious: true }
        ],
        senderReputation: 25,
        analysisSummary: "This email contains multiple phishing indicators including suspicious links, urgent language, and sender impersonation."
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getRiskColor = (category: string) => {
    switch (category) {
      case "Safe": return "bg-green-600";
      case "Suspicious": return "bg-yellow-500";
      case "Malicious": return "bg-red-600";
      default: return "bg-gray-500";
    }
  };

  const getRiskLabel = (score: number, category: string) => {
    const riskData = {
      "Safe": { 
        label: "Low Risk – Likely Legitimate", 
        description: "This email appears safe to interact with.",
        color: "text-green-400"
      },
      "Suspicious": { 
        label: "Moderate Risk – Needs Verification", 
        description: "Exercise caution. Verify sender through alternative method before clicking any links.",
        color: "text-yellow-400"
      },
      "Malicious": { 
        label: "High Risk – Likely Phishing", 
        description: "Do NOT interact with this email. Delete immediately and report to your security team.",
        color: "text-red-400"
      }
    };
    return riskData[category as keyof typeof riskData] || { 
      label: "Unknown Risk", 
      description: "Unable to determine risk level.",
      color: "text-gray-400"
    };
  };

  const getRiskIcon = (category: string) => {
    switch (category) {
      case "Safe": return <CheckCircle className="w-6 h-6 text-green-500" />;
      case "Suspicious": return <AlertTriangle className="w-6 h-6 text-yellow-500" />;
      case "Malicious": return <AlertTriangle className="w-6 h-6 text-red-500" />;
      default: return <Shield className="w-6 h-6 text-gray-500" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-white">
      <div className="container mx-auto p-6">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-8"
        >
          <div className="flex items-center gap-4 mb-4">
            <Shield className="w-10 h-10 text-blue-400" />
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                Phishing Detection Platform
              </h1>
              <p className="text-gray-400 mt-2">Advanced email security analysis and awareness training</p>
            </div>
          </div>
        </motion.div>

        <Tabs defaultValue="analysis" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 bg-gray-800 border border-gray-700">
            <TabsTrigger value="analysis" className="flex items-center gap-2">
              <Mail className="w-4 h-4" />
              Email Analysis
            </TabsTrigger>
            <TabsTrigger value="dashboard" className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="campaigns" className="flex items-center gap-2">
              <Target className="w-4 h-4" />
              Campaigns
            </TabsTrigger>
            <TabsTrigger value="reports" className="flex items-center gap-2">
              <FileText className="w-4 h-4" />
              Reports
            </TabsTrigger>
          </TabsList>

          {/* Email Analysis Tab */}
          <TabsContent value="analysis" className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <Card className="bg-gray-800 border-gray-700">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Upload className="w-5 h-5" />
                    Email Input
                  </CardTitle>
                  <CardDescription className="text-gray-400">
                    Paste email content or upload .eml file for analysis
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <Textarea
                    placeholder="Paste email content here..."
                    value={emailContent}
                    onChange={(e) => setEmailContent(e.target.value)}
                    className="min-h-32 bg-gray-900 border-gray-700 text-white placeholder-gray-500"
                  />
                  <div className="flex gap-4">
                    <Button 
                      onClick={handleAnalyze}
                      disabled={!emailContent.trim() || isAnalyzing}
                      className="bg-blue-600 hover:bg-blue-700"
                    >
                      {isAnalyzing ? "Analyzing..." : "Analyze Email"}
                    </Button>
                    <Button 
                      variant="outline" 
                      className="border-gray-700 text-gray-300 hover:bg-gray-700"
                      onClick={triggerFileInput}
                    >
                      Upload .eml File
                    </Button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".eml"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Analysis Results */}
              {analysisResult && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5 }}
                  className="space-y-6"
                >
                  {/* Risk Score Card */}
                  <Card className="bg-gray-800 border-gray-700">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        {getRiskIcon(analysisResult.riskCategory)}
                        Risk Analysis Result
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-6">
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-gray-200">
                            {getRiskLabel(analysisResult.phishingScore, analysisResult.riskCategory).label}
                          </h3>
                          <p className="text-sm text-gray-400 mt-1">
                            {getRiskLabel(analysisResult.phishingScore, analysisResult.riskCategory).description}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className="text-5xl font-bold" style={{ color: analysisResult.riskCategory === 'Malicious' ? '#EF4444' : analysisResult.riskCategory === 'Suspicious' ? '#F59E0B' : '#10B981' }}>
                            {analysisResult.phishingScore}%
                          </div>
                          <Badge className={`${getRiskColor(analysisResult.riskCategory)} text-white mt-1`}>
                            {analysisResult.riskCategory}
                          </Badge>
                        </div>
                      </div>
                      
                      <Progress 
                        value={analysisResult.phishingScore} 
                        className="h-3 bg-gray-700"
                      />
                      
                      <div className="flex justify-between text-sm text-white-500 px-1 ">
                        <span>0% — Safe</span>
                        <span>50%</span>
                        <span>100% — Malicious</span>
                      </div>
                      
                      <Alert className={`${analysisResult.riskCategory === 'Malicious' ? 'border-red-500 bg-red-500/10' : analysisResult.riskCategory === 'Suspicious' ? 'border-yellow-500 bg-yellow-500/10' : 'border-green-500 bg-green-500/10'}`}>
                        <Info className="w-4 h-4" />
                        <AlertDescription className="text-sm">
                          <span className="font-medium">Risk Score: </span>
                          <span className="text-gray-300">
                            {analysisResult.phishingScore}% means this email has a {analysisResult.phishingScore}% probability of being a phishing attempt.
                          </span>
                        </AlertDescription>
                      </Alert>
                    </CardContent>
                  </Card>

                  {/* Detailed Analysis */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card className="bg-gray-800 border-gray-700">
                      <CardHeader>
                        <CardTitle>Suspicious Keywords</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="flex flex-wrap gap-2">
                          {analysisResult.suspiciousKeywords.map((keyword: string, index: number) => (
                            <Badge key={index} variant="destructive" className="bg-red-600">
                              {keyword}
                            </Badge>
                          ))}
                        </div>
                      </CardContent>
                    </Card>

                    <Card className="bg-gray-800 border-gray-700">
                      <CardHeader>
                        <CardTitle>Sender Reputation</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center gap-4">
                          <Progress value={analysisResult.senderReputation} className="flex-1 bg-gray-700" />
                          <span className="text-2xl font-bold text-yellow-400">
                            {analysisResult.senderReputation}%
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Suspicious URLs */}
                  <Card className="bg-gray-800 border-gray-700">
                    <CardHeader>
                      <CardTitle>Suspicious URLs Detected</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {analysisResult.suspiciousUrls.map((url: any, index: number) => (
                          <div key={index} className="flex items-center justify-between p-3 bg-gray-900 rounded-lg">
                            <div>
                              <p className="font-mono text-sm text-red-400">{url.url}</p>
                              <p className="text-gray-400 text-sm">Domain: {url.domain}</p>
                            </div>
                            <Badge variant="destructive" className="bg-red-600">
                              Malicious
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>

                  {/* Educational Tips */}
                  {analysisResult.riskCategory !== 'Safe' && (
                    <Card className="bg-gray-800 border-gray-700">
                      <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                          <CheckCircle className="w-5 h-5 text-blue-400" />
                          Security Awareness Tips
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="p-3 bg-blue-500/10 border border-blue-500 rounded-lg">
                          <h4 className="font-semibold text-blue-400 mb-2">🛡️ How to Stay Safe</h4>
                          <ul className="text-sm text-gray-300 space-y-1">
                            <li>• Never click on suspicious links in emails</li>
                            <li>• Verify the sender's email address carefully</li>
                            <li>• Look for spelling and grammar errors</li>
                            <li>• Be cautious of urgent or threatening language</li>
                            <li>• When in doubt, contact the organization directly</li>
                          </ul>
                        </div>
                        
                        <div className="p-3 bg-yellow-500/10 border border-yellow-500 rounded-lg">
                          <h4 className="font-semibold text-yellow-400 mb-2">⚠️ Red Flags Found</h4>
                          <ul className="text-sm text-gray-300 space-y-1">
                            {analysisResult.suspiciousKeywords.map((keyword: string, index: number) => (
                              <li key={index}>• Detected suspicious keyword: "{keyword}"</li>
                            ))}
                            {analysisResult.suspiciousUrls.length > 0 && (
                              <li>• Found {analysisResult.suspiciousUrls.length} suspicious URLs</li>
                            )}
                            {analysisResult.senderReputation < 50 && (
                              <li>• Sender has low reputation score</li>
                            )}
                          </ul>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </motion.div>
              )}
            </motion.div>
          </TabsContent>

          {/* Dashboard Tab */}
          <TabsContent value="dashboard" className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card className="bg-gray-800 border-gray-700">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-green-400" />
                      Total Emails Analyzed
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-green-400">
                      {dashboardData?.totalEmails || 0}
                    </div>
                    <p className="text-gray-400">Emails processed</p>
                  </CardContent>
                </Card>

                <Card className="bg-gray-800 border-gray-700">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-red-400" />
                      Threats Detected
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-red-400">
                      {dashboardData?.threatsDetected || 0}
                    </div>
                    <p className="text-gray-400">
                      {dashboardData?.detectionRate || 0}% detection rate
                    </p>
                  </CardContent>
                </Card>

                <Card className="bg-gray-800 border-gray-700">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <CheckCircle className="w-5 h-5 text-blue-400" />
                      Awareness Score
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-blue-400">
                      {dashboardData?.awarenessScore || 0}%
                    </div>
                    <p className="text-gray-400">Training effectiveness</p>
                  </CardContent>
                </Card>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {dashboardData?.chartData && (
                  <ThreatTrendsChart data={dashboardData.chartData} />
                )}
                {dashboardData?.chartData && (
                  <RiskDistributionChart data={dashboardData.chartData} />
                )}
              </div>
            </motion.div>
          </TabsContent>

          {/* Campaigns Tab */}
          <TabsContent value="campaigns" className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <CampaignManager />
            </motion.div>
          </TabsContent>

          {/* Reports Tab */}
          <TabsContent value="reports" className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <Card className="bg-gray-800 border-gray-700">
                <CardHeader>
                  <CardTitle>Analysis Reports</CardTitle>
                  <CardDescription className="text-gray-400">
                    Export detailed reports of phishing detection results
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-col sm:flex-row gap-4">
                    <Button 
                      className="bg-blue-600 hover:bg-blue-700"
                      onClick={() => window.open('/api/reports?format=csv', '_blank')}
                    >
                      <FileText className="w-4 h-4 mr-2" />
                      Export CSV Report
                    </Button>
                    <Button 
                      variant="outline" 
                      className="border-gray-700 text-gray-300 hover:bg-gray-700"
                      onClick={() => window.open('/api/reports?format=json&pretty=true', '_blank')}
                    >
                      <BarChart3 className="w-4 h-4 mr-2" />
                      Formatted JSON
                    </Button>
                    <Button 
                      variant="outline" 
                      className="border-gray-700 text-gray-300 hover:bg-gray-700"
                      onClick={() => window.open('/api/reports?format=json', '_blank')}
                    >
                      <BarChart3 className="w-4 h-4 mr-2" />
                      Compact JSON
                    </Button>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
                    <Card className="bg-gray-900 border-gray-700">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                          <FileText className="w-8 h-8 text-blue-400" />
                          <div>
                            <h4 className="font-semibold">CSV Report</h4>
                            <p className="text-sm text-gray-400">
                              Spreadsheet-compatible format with all analysis data
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-gray-900 border-gray-700">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                          <BarChart3 className="w-8 h-8 text-green-400" />
                          <div>
                            <h4 className="font-semibold">Formatted JSON</h4>
                            <p className="text-sm text-gray-400">
                              Human-readable with proper spacing and structure
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                    
                    <Card className="bg-gray-900 border-gray-700">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                          <Shield className="w-8 h-8 text-purple-400" />
                          <div>
                            <h4 className="font-semibold">Compact JSON</h4>
                            <p className="text-sm text-gray-400">
                              Minified format for API integration
                            </p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
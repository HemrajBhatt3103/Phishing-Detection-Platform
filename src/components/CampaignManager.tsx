"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Target, Plus, Mail, Eye, MousePointer, AlertTriangle } from "lucide-react";
import { motion } from "framer-motion";

interface Campaign {
  id: string;
  name: string;
  description?: string;
  template: string;
  isActive: boolean;
  createdAt: string;
  results: CampaignResult[];
}

interface CampaignResult {
  id: string;
  email: string;
  sentAt: string;
  clickedAt?: string;
  openedAt?: string;
  reportedAt?: string;
}

interface CampaignManagerProps {
  onCreateCampaign?: () => void;
}

export function CampaignManager({ onCreateCampaign }: CampaignManagerProps) {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newCampaign, setNewCampaign] = useState({
    name: '',
    description: '',
    template: '',
    emailList: ''
  });

  useEffect(() => {
    fetchCampaigns();
  }, []);

  const fetchCampaigns = async () => {
    try {
      const response = await fetch('/api/campaigns');
      if (response.ok) {
        const data = await response.json();
        setCampaigns(data);
      }
    } catch (error) {
      console.error('Failed to fetch campaigns:', error);
    }
  };

  const handleCreateCampaign = async () => {
    try {
      const response = await fetch('/api/campaigns', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newCampaign),
      });

      if (response.ok) {
        await fetchCampaigns();
        setIsDialogOpen(false);
        setNewCampaign({ name: '', description: '', template: '', emailList: '' });
      }
    } catch (error) {
      console.error('Failed to create campaign:', error);
    }
  };

  const calculateStats = (campaign: Campaign) => {
    const total = campaign.results.length;
    const opened = campaign.results.filter(r => r.openedAt).length;
    const clicked = campaign.results.filter(r => r.clickedAt).length;
    const reported = campaign.results.filter(r => r.reportedAt).length;
    
    return {
      total,
      openedRate: total > 0 ? Math.round((opened / total) * 100) : 0,
      clickRate: total > 0 ? Math.round((clicked / total) * 100) : 0,
      reportRate: total > 0 ? Math.round((reported / total) * 100) : 0,
      awarenessScore: total > 0 ? Math.round(((total - clicked + reported) / total) * 100) : 100
    };
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Phishing Simulation Campaigns</h2>
          <p className="text-gray-400">Create and manage awareness training campaigns</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <Plus className="w-4 h-4 mr-2" />
              Create Campaign
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-gray-800 border-gray-700 text-white max-w-2xl">
            <DialogHeader>
              <DialogTitle>Create New Campaign</DialogTitle>
              <DialogDescription className="text-gray-400">
                Set up a phishing simulation campaign to test awareness
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="name">Campaign Name</Label>
                <Input
                  id="name"
                  value={newCampaign.name}
                  onChange={(e) => setNewCampaign({ ...newCampaign, name: e.target.value })}
                  className="bg-gray-900 border-gray-700 text-white"
                  placeholder="Security Awareness Test"
                />
              </div>
              
              <div>
                <Label htmlFor="description">Description (Optional)</Label>
                <Input
                  id="description"
                  value={newCampaign.description}
                  onChange={(e) => setNewCampaign({ ...newCampaign, description: e.target.value })}
                  className="bg-gray-900 border-gray-700 text-white"
                  placeholder="Monthly phishing simulation test"
                />
              </div>
              
              <div>
                <Label htmlFor="template">Email Template</Label>
                <Textarea
                  id="template"
                  value={newCampaign.template}
                  onChange={(e) => setNewCampaign({ ...newCampaign, template: e.target.value })}
                  className="min-h-32 bg-gray-900 border-gray-700 text-white"
                  placeholder="Enter the phishing email template here..."
                />
              </div>
              
              <div>
                <Label htmlFor="emailList">Email List (comma-separated)</Label>
                <Textarea
                  id="emailList"
                  value={newCampaign.emailList}
                  onChange={(e) => setNewCampaign({ ...newCampaign, emailList: e.target.value })}
                  className="min-h-20 bg-gray-900 border-gray-700 text-white"
                  placeholder="user1@example.com, user2@example.com, user3@example.com"
                />
              </div>
              
              <div className="flex gap-2">
                <Button 
                  onClick={handleCreateCampaign}
                  disabled={!newCampaign.name || !newCampaign.template || !newCampaign.emailList}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  Create Campaign
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setIsDialogOpen(false)}
                  className="border-gray-700 text-gray-300 hover:bg-gray-700"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-6">
        {campaigns.map((campaign) => {
          const stats = calculateStats(campaign);
          
          return (
            <motion.div
              key={campaign.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
            >
              <Card className="bg-gray-800 border-gray-700">
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Target className="w-5 h-5" />
                        {campaign.name}
                      </CardTitle>
                      {campaign.description && (
                        <CardDescription className="text-gray-400">
                          {campaign.description}
                        </CardDescription>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Badge className={campaign.isActive ? "bg-green-600" : "bg-gray-600"}>
                        {campaign.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-4">
                    <div className="text-center">
                      <div className="text-2xl font-bold text-blue-400">{stats.total}</div>
                      <div className="text-sm text-gray-400">Total Sent</div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-yellow-400">{stats.openedRate}%</div>
                      <div className="text-sm text-gray-400 flex items-center justify-center gap-1">
                        <Eye className="w-3 h-3" />
                        Opened
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-red-400">{stats.clickRate}%</div>
                      <div className="text-sm text-gray-400 flex items-center justify-center gap-1">
                        <MousePointer className="w-3 h-3" />
                        Clicked
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-green-400">{stats.reportRate}%</div>
                      <div className="text-sm text-gray-400 flex items-center justify-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        Reported
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-2xl font-bold text-purple-400">{stats.awarenessScore}%</div>
                      <div className="text-sm text-gray-400">Awareness</div>
                    </div>
                  </div>
                  
                  <div className="text-sm text-gray-400">
                    Created: {new Date(campaign.createdAt).toLocaleDateString()}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
        
        {campaigns.length === 0 && (
          <Card className="bg-gray-800 border-gray-700">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Target className="w-12 h-12 text-gray-500 mb-4" />
              <h3 className="text-lg font-semibold text-gray-300 mb-2">No campaigns yet</h3>
              <p className="text-gray-500 text-center mb-4">
                Create your first phishing simulation campaign to test awareness
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
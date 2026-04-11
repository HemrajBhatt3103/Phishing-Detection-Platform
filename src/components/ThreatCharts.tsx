"use client";

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface ChartData {
  date: string;
  total: number;
  safe: number;
  suspicious: number;
  malicious: number;
}

interface ThreatTrendsChartProps {
  data: ChartData[];
}

export function ThreatTrendsChart({ data }: ThreatTrendsChartProps) {
  return (
    <Card className="bg-gray-800 border-gray-700">
      <CardHeader>
        <CardTitle className="text-white">Threat Detection Trends</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis 
              dataKey="date" 
              stroke="#9CA3AF"
              tick={{ fill: '#9CA3AF' }}
            />
            <YAxis 
              stroke="#9CA3AF"
              tick={{ fill: '#9CA3AF' }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1F2937',
                border: '1px solid #374151',
                borderRadius: '0.5rem',
                color: 'white'
              }}
            />
            <Legend />
            <Line 
              type="monotone" 
              dataKey="safe" 
              stroke="#10B981" 
              strokeWidth={2}
              dot={{ fill: '#10B981' }}
            />
            <Line 
              type="monotone" 
              dataKey="suspicious" 
              stroke="#F59E0B" 
              strokeWidth={2}
              dot={{ fill: '#F59E0B' }}
            />
            <Line 
              type="monotone" 
              dataKey="malicious" 
              stroke="#EF4444" 
              strokeWidth={2}
              dot={{ fill: '#EF4444' }}
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

interface RiskDistributionChartProps {
  data: ChartData[];
}

export function RiskDistributionChart({ data }: RiskDistributionChartProps) {
  // Calculate totals for each category
  const totals = data.reduce((acc, day) => {
    acc.safe += day.safe;
    acc.suspicious += day.suspicious;
    acc.malicious += day.malicious;
    return acc;
  }, { safe: 0, suspicious: 0, malicious: 0 });

  const chartData = [
    { name: 'Safe', value: totals.safe, color: '#10B981' },
    { name: 'Suspicious', value: totals.suspicious, color: '#F59E0B' },
    { name: 'Malicious', value: totals.malicious, color: '#EF4444' }
  ];

  return (
    <Card className="bg-gray-800 border-gray-700">
      <CardHeader>
        <CardTitle className="text-white">Risk Distribution</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis 
              dataKey="name" 
              stroke="#9CA3AF"
              tick={{ fill: '#9CA3AF' }}
            />
            <YAxis 
              stroke="#9CA3AF"
              tick={{ fill: '#9CA3AF' }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1F2937',
                border: '1px solid #374151',
                borderRadius: '0.5rem',
                color: 'white'
              }}
            />
            <Bar dataKey="value" fill="#8884d8">
              {chartData.map((entry, index) => (
                <rect key={`bar-${index}`} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
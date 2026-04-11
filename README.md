# 🎯 Phishing Detection & Security Awareness Platform

A comprehensive, production-ready phishing email detection and security awareness training platform built with modern web technologies.

## 🚀 Project Overview

This platform provides intelligent phishing detection, security awareness training, and comprehensive reporting capabilities to help organizations protect against email-based threats.

## ✨ Key Features

### 🛡️ Phishing Detection
- **AI-Powered Analysis**: Advanced rule-based phishing detection algorithms
- **Real-time Scanning**: Instant email content analysis for threat identification
- **URL Reputation Checking**: Integration with multiple threat intelligence APIs
- **Sender Verification**: Comprehensive sender reputation and impersonation detection
- **Risk Scoring**: 0-100 risk scoring with detailed categorization

### 📊 Security Dashboard
- **Real-time Statistics**: Live threat detection metrics and trends
- **30-Day Analytics**: Comprehensive threat trend analysis
- **Detection Rate Monitoring**: Track effectiveness over time
- **Interactive Charts**: Visual representation of security metrics

### 🎯 Training Campaigns
- **Phishing Simulations**: Create and manage security awareness campaigns
- **Employee Training**: Track training effectiveness and results
- **Campaign Analytics**: Detailed performance metrics and insights

### 📈 Comprehensive Reporting
- **Detailed Analysis Reports**: JSON and CSV export capabilities
- **Threat Intelligence**: Aggregated threat indicators and patterns
- **Security Recommendations**: Actionable insights for improvement

## 🛠️ Technology Stack

### Core Framework
- **⚡ Next.js 15** - React framework with App Router
- **📘 TypeScript 5** - Type-safe development
- **🎨 Tailwind CSS 4** - Utility-first CSS framework

### UI Components & Styling
- **🧩 shadcn/ui** - High-quality accessible components
- **🎯 Lucide React** - Beautiful icon library
- **📊 Recharts** - Data visualization library
- **🌈 Framer Motion** - Smooth animations

### Database & Backend
- **🗄️ MongoDB** - Primary database with direct operations
- **🧠 Memory Database** - Fallback system for high availability
- **🔌 Socket.IO** - Real-time communication
- **🌐 REST APIs** - Comprehensive API endpoints

### Security & Analysis
- **🔍 URL Reputation APIs** - PhishTank, Google Safe Browsing, URLhaus
- **🛡️ Rule-Based Detection** - Advanced pattern recognition
- **📊 Threat Intelligence** - Multiple data source integration

## 🎯 Detection Capabilities

### Advanced Analysis Engine
- **Keyword Detection**: 30+ suspicious keywords with weighted scoring
- **Phrase Analysis**: 20+ high-risk phishing phrases
- **Pattern Recognition**: URL shorteners, money amounts, account numbers
- **Sender Analysis**: Domain verification, impersonation detection
- **Urgency Detection**: Time-sensitive language analysis
- **Grammar Analysis**: Structural pattern recognition

### Risk Assessment
- **0-20**: Safe (Green) - No significant threats detected
- **21-39**: Suspicious (Yellow) - Moderate risk, verify sender
- **40-100**: Malicious (Red) - High probability of phishing

### Real-time Features
- **Live Dashboard**: Real-time threat monitoring
- **Instant Analysis**: Sub-second email processing
- **Automated Reporting**: Continuous threat intelligence updates

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- MongoDB (optional, falls back to memory database)

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd phishing-platform

# Install dependencies
npm install

# Initialize database
npm run init:db

# Start development server
npm run dev
```

### Access the Application

Open [http://localhost:3000](http://localhost:3000) to access the platform.

## 📁 Project Structure

```
src/
├── app/                    # Next.js App Router
│   ├── api/               # API endpoints
│   │   ├── analyze/       # Email analysis API
│   │   ├── dashboard/     # Dashboard statistics API
│   │   ├── campaigns/     # Campaign management API
│   │   ├── reports/       # Report generation API
│   │   └── health/        # Health check API
│   ├── layout.tsx         # Root layout
│   └── page.tsx           # Home page
├── components/            # React components
│   ├── ui/               # shadcn/ui components
│   ├── ThreatCharts.tsx  # Dashboard charts
│   └── CampaignManager.tsx # Campaign management
├── hooks/                # Custom React hooks
└── lib/                  # Utilities and configurations
    ├── memory-db.ts      # Memory database fallback
    ├── mongodb-init.ts   # MongoDB initialization
    ├── urlReputation.ts # URL checking utilities
    └── socket.ts        # Real-time communication
```

## 🔧 Configuration

### Environment Variables

```bash
# Database Configuration
DATABASE_URL=mongodb://localhost:27017/phishing-platform

# API Keys (Optional for enhanced URL checking)
PHISHTANK_API_KEY=your_phishtank_key
GOOGLE_SAFE_BROWSING_KEY=your_google_key
URLHAUS_API_KEY=your_urlhaus_key
```

### Database Setup

The platform supports two database modes:

1. **MongoDB Mode** (Preferred):
   ```bash
   npm run init:db
   ```

2. **Memory Database Mode** (Fallback):
   - Automatically activates when MongoDB is unavailable
   - No configuration required
   - Full feature support maintained

## 🧪 Testing the Platform

### Test Phishing Detection

```bash
# Test with a phishing email sample
curl -X POST http://localhost:3000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "emailContent": "URGENT: Your account will be suspended! Click here to verify your account immediately.",
    "senderEmail": "security@paypal.com",
    "subject": "Account Suspension Notice"
  }'
```

### Test Dashboard API

```bash
# Get dashboard statistics
curl http://localhost:3000/api/dashboard
```

## 📊 API Endpoints

### Core APIs
- `POST /api/analyze` - Analyze email for phishing threats
- `GET /api/dashboard` - Get dashboard statistics and trends
- `GET /api/campaigns` - Manage phishing simulation campaigns
- `GET /api/reports` - Generate analysis reports
- `GET /api/health` - System health check

### Real-time Features
- `WebSocket /api/socketio` - Real-time data updates

## 🚀 Deployment

### Production Build

```bash
# Build the application
npm run build

# Start production server
npm start
```

### Docker Deployment

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

## 🔒 Security Features

### Data Protection
- **No External AI Dependencies**: All analysis performed locally
- **Privacy-Focused**: No data sent to external services
- **Secure Storage**: Encrypted database connections
- **Input Validation**: Comprehensive input sanitization

### Threat Detection
- **Multi-layered Analysis**: Keyword, phrase, pattern, and sender analysis
- **Real-time Updates**: Continuous threat intelligence integration
- **Adaptive Scoring**: Dynamic risk assessment based on multiple factors
- **False Positive Reduction**: Advanced filtering and validation

## 📈 Monitoring & Analytics

### Dashboard Metrics
- **Total Emails Analyzed**: Comprehensive volume tracking
- **Threats Detected**: Real-time threat identification
- **Detection Rate**: Effectiveness monitoring
- **Trend Analysis**: 30-day threat pattern recognition
- **Awareness Score**: Training effectiveness metrics

### Reporting Features
- **JSON/CSV Export**: Flexible data export options
- **Custom Reports**: Tailored analysis reports
- **Scheduled Reports**: Automated report generation
- **Threat Intelligence**: Aggregated security insights

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the documentation
- Review the API endpoints and examples

---

Built with ❤️ for cybersecurity awareness and protection 🛡️
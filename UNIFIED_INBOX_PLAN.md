# 🎯 UNIFIED INBOX - COMPLETE HOTEL COMMUNICATION SYSTEM

## 🚀 VISION: ONE DASHBOARD TO RULE THEM ALL

Replace ALL existing hotel dashboards with a single, unified communication hub.

---

## 📊 CHANNELS TO INTEGRATE

### 1. **Voice Calls** (ElevenLabs) ✅ ALREADY BUILT
- Post-call transcripts
- Call recordings
- Evaluation metrics
- Extracted data

### 2. **WhatsApp** (AiSensy/Twilio)
- Incoming messages
- Outgoing broadcasts
- Template messages
- Media files (images, videos)
- Quick replies
- Status updates

### 3. **Email** (Gmail/Outlook API)
- Inbox (info@singhanahaveli.com)
- Sent items
- Attachments
- Threading
- Auto-responses

### 4. **Social Media**
- **Instagram DMs**
- **Facebook Messenger**
- **Twitter/X DMs**
- **Google Business Messages**

### 5. **Website Chat** (Custom Widget)
- Live chat widget
- Chatbot integration
- Handoff to human

---

## 🎨 DASHBOARD DESIGN

### **Layout:**

```
┌─────────────────────────────────────────────────────────────┐
│  SINGHANA HAVELI - UNIFIED INBOX                    [User▼] │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌────────────┬───────────────────────────────────────────┐│
│  │ CHANNELS   │  CONVERSATION THREAD                      ││
│  │            │                                           ││
│  │ 📞 Voice   │  ┌────────────────────────────────────┐  ││
│  │    (24)    │  │ Rajesh Sharma                      │  ││
│  │            │  │ +91 98765 43210                    │  ││
│  │ 💬 WhatsApp│  │ Last: 2 hours ago                  │  ││
│  │    (12)    │  └────────────────────────────────────┘  ││
│  │            │                                           ││
│  │ 📧 Email   │  [Voice Call - Oct 21, 2:30 PM]          ││
│  │    (5)     │  🔊 [Play Recording] 3m 20s              ││
│  │            │  "I want to book a room..."              ││
│  │ 📱 Social  │  ✅ Booking Completed                    ││
│  │    (8)     │  ✅ Lead Captured                        ││
│  │            │                                           ││
│  │ 💬 Chat    │  [WhatsApp - Oct 21, 4:15 PM]            ││
│  │    (3)     │  Rajesh: "Can you send the brochure?"   ││
│  │            │  Agent: "Sure! Sending now..."           ││
│  │            │  📎 Brochure.pdf                         ││
│  │────────────│                                           ││
│  │ QUICK      │  [Email - Oct 21, 5:00 PM]               ││
│  │ FILTERS    │  From: rajesh@example.com                ││
│  │            │  "Need vegetarian menu options"          ││
│  │ 🔴 Urgent  │                                           ││
│  │ 📋 Leads   │  ┌────────────────────────────────────┐  ││
│  │ ✅ Booked  │  │ [Type your message...]             │  ││
│  │ ⏰ Follow  │  │ 📎 😊 📞 📧                        │  ││
│  │            │  └────────────────────────────────────┘  ││
│  └────────────┴───────────────────────────────────────────┘│
│                                                              │
│  ┌────────────────────────────────────────────────────────┐ │
│  │ GUEST PROFILE - Rajesh Sharma                          │ │
│  │ 📞 +91 98765 43210  📧 rajesh@example.com             │ │
│  │ 🏨 3 total bookings  💰 ₹75,000 lifetime value        │ │
│  │ ⭐ VIP Status       🎂 Anniversary: Dec 25             │ │
│  │ ────────────────────────────────────────────────────   │ │
│  │ 📋 Notes: Prefers room with view, vegetarian meals    │ │
│  │ 📅 Next Visit: Dec 25-27, 2025                        │ │
│  │ [View Full History] [Add Note] [Schedule Followup]    │ │
│  └────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

---

## 🏗️ ARCHITECTURE

### **Frontend:**
- Next.js 14 (App Router)
- React 18
- TailwindCSS + shadcn/ui
- Real-time updates (Supabase Realtime)
- WebSocket for live chat

### **Backend:**
- Next.js API Routes
- Supabase PostgreSQL
- Redis (for caching and presence)
- Queue system (Bull/BullMQ)

### **Integrations:**
- ElevenLabs API (Voice) ✅
- AiSensy API (WhatsApp)
- Gmail API (Email)
- Meta Graph API (Instagram/Facebook)
- Twitter API v2 (X DMs)
- Custom WebSocket (Live Chat)

### **Database Schema:**

```sql
-- Extended schema for unified inbox

CREATE TABLE messages (
  id UUID PRIMARY KEY,
  conversation_id UUID REFERENCES conversations(id),
  channel TEXT NOT NULL, -- 'voice', 'whatsapp', 'email', 'instagram', 'facebook', 'twitter', 'chat'
  direction TEXT NOT NULL, -- 'inbound', 'outbound'
  sender_id TEXT,
  sender_name TEXT,
  sender_phone TEXT,
  sender_email TEXT,
  content TEXT,
  content_type TEXT, -- 'text', 'audio', 'image', 'video', 'document'
  media_urls JSONB,
  metadata JSONB,
  read_at TIMESTAMP,
  replied_at TIMESTAMP,
  assigned_to TEXT,
  tags TEXT[],
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE unified_conversations (
  id UUID PRIMARY KEY,
  guest_id UUID REFERENCES user_contexts(id),
  channel TEXT NOT NULL,
  status TEXT, -- 'active', 'resolved', 'snoozed', 'archived'
  priority TEXT, -- 'urgent', 'high', 'normal', 'low'
  assigned_to TEXT,
  last_message_at TIMESTAMP,
  last_message_preview TEXT,
  unread_count INTEGER DEFAULT 0,
  tags TEXT[],
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE channel_connections (
  id UUID PRIMARY KEY,
  channel TEXT UNIQUE NOT NULL,
  config JSONB, -- API keys, tokens, etc.
  status TEXT, -- 'active', 'inactive', 'error'
  last_sync TIMESTAMP,
  error_message TEXT
);

CREATE TABLE quick_replies (
  id UUID PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  channel TEXT,
  category TEXT,
  usage_count INTEGER DEFAULT 0,
  created_by TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE assignments (
  id UUID PRIMARY KEY,
  conversation_id UUID REFERENCES unified_conversations(id),
  assigned_to TEXT NOT NULL,
  assigned_by TEXT,
  assigned_at TIMESTAMP DEFAULT NOW(),
  notes TEXT
);
```

---

## 🎯 FEATURES

### **Core Features:**

1. **✅ Unified Inbox**
   - All channels in one view
   - Single conversation thread per guest
   - Switch between channels seamlessly

2. **✅ Guest 360° Profile**
   - Contact info (phone, email, social)
   - Conversation history (all channels)
   - Booking history
   - Lifetime value
   - Notes and tags
   - Special preferences

3. **✅ Smart Assignment**
   - Auto-assign by channel
   - Manual assignment
   - Round-robin distribution
   - VIP priority routing

4. **✅ Quick Replies**
   - Pre-saved templates
   - Category-based
   - Variable insertion (name, dates)
   - Usage tracking

5. **✅ Real-Time Updates**
   - Live message notifications
   - Typing indicators
   - Read receipts
   - Online/offline status

6. **✅ Advanced Search**
   - Full-text search across all channels
   - Filter by date, channel, status
   - Search by guest name, phone, email
   - Tag-based search

7. **✅ Analytics Dashboard**
   - Response time by channel
   - Resolution rate
   - Agent performance
   - Channel distribution
   - Peak times heatmap

8. **✅ Automation Rules**
   - Auto-tag by keywords
   - Auto-assign by time
   - Auto-response templates
   - Escalation rules

---

## 🚀 IMPLEMENTATION PLAN

### **Phase 1: Core Infrastructure (Days 1-2)**
- Extended database schema
- API integrations setup
- Real-time infrastructure (Supabase Realtime)
- Authentication system

### **Phase 2: Voice Integration (Day 3)**
- Enhance existing voice system
- Integrate into unified inbox
- Voice message playback
- Call history view

### **Phase 3: WhatsApp Integration (Days 4-5)**
- AiSensy API integration
- Message sending/receiving
- Template messages
- Media handling
- Webhook receiver

### **Phase 4: Email Integration (Day 6)**
- Gmail API integration
- Inbox sync
- Threading support
- Attachment handling
- Send/reply functionality

### **Phase 5: Social Media (Days 7-8)**
- Instagram DM integration
- Facebook Messenger integration
- Twitter DM integration
- Unified message format

### **Phase 6: Live Chat Widget (Day 9)**
- Custom chat widget
- WebSocket server
- Embed code generation
- Chatbot integration

### **Phase 7: UI/UX Polish (Days 10-11)**
- Beautiful design system
- Responsive layouts
- Dark mode
- Keyboard shortcuts
- Accessibility

### **Phase 8: Advanced Features (Days 12-14)**
- Analytics dashboard
- Automation rules
- Quick replies
- Team collaboration
- Export/reporting

---

## 🎨 DESIGN SYSTEM

### **Colors:**
```css
Primary: #8B4513 (Warm Brown - Rajasthani theme)
Secondary: #DAA520 (Golden)
Success: #22C55E
Warning: #F59E0B
Danger: #EF4444
Background: #FFFFFF
Surface: #F9FAFB
Text: #111827
```

### **Components:**
- Message bubbles (WhatsApp-style)
- Channel badges
- Status indicators
- Priority flags
- Avatar with online status
- Rich media previews
- Emoji picker
- File uploader

---

## 💰 TOTAL ESTIMATED TIME

**14 days of focused development**

- Days 1-2: Infrastructure
- Days 3-9: Channel integrations
- Days 10-11: UI/UX
- Days 12-14: Advanced features

---

## 🎯 DELIVERABLES

1. ✅ Fully functional unified inbox
2. ✅ All 6 channels integrated
3. ✅ Beautiful, responsive UI
4. ✅ Real-time updates
5. ✅ Guest 360° profiles
6. ✅ Analytics dashboard
7. ✅ Mobile-responsive
8. ✅ Production-ready deployment

---

**READY TO BUILD THE FUTURE OF HOTEL COMMUNICATION?** 🚀

This will be the BEST hotel dashboard in India. Period.

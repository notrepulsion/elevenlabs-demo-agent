-- Singhana Haveli Voice Agent System - Unified Inbox Schema
-- Migration: 003_unified_inbox_schema
-- Created: 2025-10-22
-- Purpose: Extend system for multi-channel unified inbox

-- ============================================================================
-- TABLE: messages
-- Purpose: Universal message storage across all channels
-- ============================================================================
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  thread_id UUID NOT NULL, -- Groups messages into conversations
  conversation_id TEXT, -- Link to conversations table if voice call
  channel TEXT NOT NULL CHECK (channel IN ('voice', 'whatsapp', 'email', 'instagram', 'facebook', 'twitter', 'chat')),
  direction TEXT NOT NULL CHECK (direction IN ('inbound', 'outbound')),
  
  -- Sender information
  sender_id TEXT,
  sender_name TEXT,
  sender_phone TEXT,
  sender_email TEXT,
  sender_handle TEXT, -- Social media handle
  
  -- Message content
  content TEXT,
  content_type TEXT DEFAULT 'text' CHECK (content_type IN ('text', 'audio', 'image', 'video', 'document', 'location', 'contact')),
  media_urls JSONB DEFAULT '[]',
  
  -- Message metadata
  external_id TEXT, -- ID from external system (WhatsApp msg ID, email msg ID, etc.)
  reply_to_id UUID REFERENCES messages(id),
  metadata JSONB DEFAULT '{}',
  
  -- Status tracking
  status TEXT DEFAULT 'sent' CHECK (status IN ('sent', 'delivered', 'read', 'failed')),
  read_at TIMESTAMP,
  replied_at TIMESTAMP,
  
  -- Assignment and tags
  assigned_to TEXT,
  tags TEXT[] DEFAULT '{}',
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

COMMENT ON TABLE messages IS 'Universal message storage across all communication channels';
COMMENT ON COLUMN messages.thread_id IS 'Groups messages into conversation threads (same guest, same topic)';
COMMENT ON COLUMN messages.external_id IS 'Message ID from external system for deduplication';

-- ============================================================================
-- TABLE: threads (conversation threads across channels)
-- Purpose: Group messages into conversations, support multi-channel per guest
-- ============================================================================
CREATE TABLE threads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  guest_id UUID REFERENCES user_contexts(id),
  
  -- Thread metadata
  subject TEXT,
  channel TEXT NOT NULL,
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'resolved', 'snoozed', 'archived')),
  priority TEXT DEFAULT 'normal' CHECK (priority IN ('urgent', 'high', 'normal', 'low')),
  
  -- Last message info (denormalized for performance)
  last_message_at TIMESTAMP,
  last_message_content TEXT,
  last_message_sender TEXT,
  
  -- Assignment
  assigned_to TEXT,
  assigned_at TIMESTAMP,
  
  -- Engagement tracking
  unread_count INTEGER DEFAULT 0,
  message_count INTEGER DEFAULT 0,
  
  -- Tags and categories
  tags TEXT[] DEFAULT '{}',
  category TEXT, -- 'booking', 'inquiry', 'complaint', 'feedback'
  
  -- Automation
  auto_replied BOOLEAN DEFAULT false,
  bot_handled BOOLEAN DEFAULT false,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

COMMENT ON TABLE threads IS 'Conversation threads grouping messages by guest and topic';
COMMENT ON COLUMN threads.unread_count IS 'Number of unread messages in this thread';

-- ============================================================================
-- TABLE: channel_configs
-- Purpose: Store configuration and credentials for each channel
-- ============================================================================
CREATE TABLE channel_configs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  channel TEXT UNIQUE NOT NULL CHECK (channel IN ('whatsapp', 'email', 'instagram', 'facebook', 'twitter', 'chat')),
  
  -- Configuration
  config JSONB NOT NULL DEFAULT '{}',
  credentials JSONB DEFAULT '{}', -- Encrypted API keys, tokens
  
  -- Status
  enabled BOOLEAN DEFAULT true,
  status TEXT DEFAULT 'inactive' CHECK (status IN ('active', 'inactive', 'error', 'pending')),
  
  -- Sync tracking
  last_sync_at TIMESTAMP,
  last_error TEXT,
  error_count INTEGER DEFAULT 0,
  
  -- Webhook info
  webhook_url TEXT,
  webhook_secret TEXT,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

COMMENT ON TABLE channel_configs IS 'Channel integration configurations and credentials';

-- ============================================================================
-- TABLE: quick_replies
-- Purpose: Pre-saved message templates for quick responses
-- ============================================================================
CREATE TABLE quick_replies (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  -- Template info
  title TEXT NOT NULL,
  shortcut TEXT UNIQUE, -- e.g., '/brochure', '/price'
  content TEXT NOT NULL,
  
  -- Scope
  channel TEXT, -- NULL means all channels
  category TEXT, -- 'greeting', 'booking', 'pricing', 'closing'
  
  -- Variables support
  variables JSONB DEFAULT '[]', -- e.g., ["name", "check_in_date"]
  
  -- Usage tracking
  usage_count INTEGER DEFAULT 0,
  last_used_at TIMESTAMP,
  
  -- Ownership
  created_by TEXT,
  is_shared BOOLEAN DEFAULT false,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

COMMENT ON TABLE quick_replies IS 'Quick reply templates with variable substitution';
COMMENT ON COLUMN quick_replies.shortcut IS 'Keyboard shortcut for quick access (e.g., /brochure)';

-- ============================================================================
-- TABLE: assignments
-- Purpose: Track conversation assignments to team members
-- ============================================================================
CREATE TABLE assignments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  thread_id UUID NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
  
  -- Assignment details
  assigned_to TEXT NOT NULL,
  assigned_by TEXT,
  assignment_reason TEXT,
  
  -- Status
  status TEXT DEFAULT 'active' CHECK (status IN ('active', 'completed', 'reassigned')),
  
  -- Timing
  assigned_at TIMESTAMP DEFAULT NOW(),
  completed_at TIMESTAMP,
  first_response_at TIMESTAMP,
  
  -- Performance tracking
  response_time_secs INTEGER,
  resolution_time_secs INTEGER,
  
  notes TEXT,
  
  created_at TIMESTAMP DEFAULT NOW()
);

COMMENT ON TABLE assignments IS 'Assignment history and performance tracking';

-- ============================================================================
-- TABLE: automation_rules
-- Purpose: Define automation rules for message handling
-- ============================================================================
CREATE TABLE automation_rules (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  -- Rule definition
  name TEXT NOT NULL,
  description TEXT,
  enabled BOOLEAN DEFAULT true,
  
  -- Trigger conditions
  trigger_type TEXT NOT NULL CHECK (trigger_type IN ('keyword', 'channel', 'time', 'guest_type', 'manual')),
  trigger_config JSONB NOT NULL DEFAULT '{}',
  
  -- Actions
  actions JSONB NOT NULL DEFAULT '[]', -- Array of action objects
  
  -- Scope
  channels TEXT[] DEFAULT '{}',
  priority INTEGER DEFAULT 0,
  
  -- Usage tracking
  execution_count INTEGER DEFAULT 0,
  last_executed_at TIMESTAMP,
  
  created_by TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

COMMENT ON TABLE automation_rules IS 'Automation rules for message routing, tagging, and auto-responses';

-- ============================================================================
-- TABLE: team_members
-- Purpose: Team members who can handle conversations
-- ============================================================================
CREATE TABLE team_members (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  -- Member info
  user_id TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  avatar_url TEXT,
  
  -- Role and permissions
  role TEXT NOT NULL CHECK (role IN ('admin', 'manager', 'agent', 'viewer')),
  permissions JSONB DEFAULT '{}',
  
  -- Availability
  status TEXT DEFAULT 'offline' CHECK (status IN ('online', 'busy', 'away', 'offline')),
  max_concurrent_chats INTEGER DEFAULT 5,
  
  -- Channel assignments
  assigned_channels TEXT[] DEFAULT '{}',
  
  -- Performance
  total_conversations INTEGER DEFAULT 0,
  avg_response_time_secs INTEGER,
  avg_resolution_time_secs INTEGER,
  satisfaction_score DECIMAL(3,2),
  
  -- Status
  is_active BOOLEAN DEFAULT true,
  last_seen_at TIMESTAMP,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

COMMENT ON TABLE team_members IS 'Team members handling customer conversations';

-- ============================================================================
-- TABLE: canned_responses
-- Purpose: Longer, formatted responses for common scenarios
-- ============================================================================
CREATE TABLE canned_responses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  
  title TEXT NOT NULL,
  category TEXT,
  
  -- Multi-language support
  content_en TEXT,
  content_hi TEXT,
  
  -- Rich formatting
  has_media BOOLEAN DEFAULT false,
  media_urls JSONB DEFAULT '[]',
  
  -- Attachments
  attachments JSONB DEFAULT '[]',
  
  usage_count INTEGER DEFAULT 0,
  created_by TEXT,
  
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- ============================================================================
-- INDEXES for unified inbox
-- ============================================================================

-- Messages table indexes
CREATE INDEX idx_messages_thread_id ON messages(thread_id);
CREATE INDEX idx_messages_channel ON messages(channel);
CREATE INDEX idx_messages_created_at_desc ON messages(created_at DESC);
CREATE INDEX idx_messages_sender_phone ON messages(sender_phone) WHERE sender_phone IS NOT NULL;
CREATE INDEX idx_messages_sender_email ON messages(sender_email) WHERE sender_email IS NOT NULL;
CREATE INDEX idx_messages_external_id ON messages(external_id) WHERE external_id IS NOT NULL;
CREATE INDEX idx_messages_unread ON messages(read_at) WHERE read_at IS NULL;
CREATE INDEX idx_messages_assigned ON messages(assigned_to) WHERE assigned_to IS NOT NULL;
CREATE INDEX idx_messages_content_search ON messages USING gin(to_tsvector('english', content));

-- Threads table indexes
CREATE INDEX idx_threads_guest_id ON threads(guest_id);
CREATE INDEX idx_threads_channel ON threads(channel);
CREATE INDEX idx_threads_status ON threads(status);
CREATE INDEX idx_threads_assigned_to ON threads(assigned_to) WHERE assigned_to IS NOT NULL;
CREATE INDEX idx_threads_priority ON threads(priority);
CREATE INDEX idx_threads_last_message_at_desc ON threads(last_message_at DESC);
CREATE INDEX idx_threads_unread ON threads(unread_count) WHERE unread_count > 0;
CREATE INDEX idx_threads_active ON threads(status, last_message_at DESC) WHERE status = 'active';

-- Quick replies indexes
CREATE INDEX idx_quick_replies_shortcut ON quick_replies(shortcut) WHERE shortcut IS NOT NULL;
CREATE INDEX idx_quick_replies_category ON quick_replies(category);
CREATE INDEX idx_quick_replies_usage ON quick_replies(usage_count DESC);

-- Assignments indexes
CREATE INDEX idx_assignments_thread_id ON assignments(thread_id);
CREATE INDEX idx_assignments_assigned_to ON assignments(assigned_to);
CREATE INDEX idx_assignments_status ON assignments(status);
CREATE INDEX idx_assignments_assigned_at_desc ON assignments(assigned_at DESC);

-- Team members indexes
CREATE INDEX idx_team_members_user_id ON team_members(user_id);
CREATE INDEX idx_team_members_status ON team_members(status);
CREATE INDEX idx_team_members_active ON team_members(is_active) WHERE is_active = true;

-- ============================================================================
-- TRIGGERS
-- ============================================================================

-- Auto-update updated_at for messages
CREATE TRIGGER update_messages_updated_at
BEFORE UPDATE ON messages
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Auto-update updated_at for threads
CREATE TRIGGER update_threads_updated_at
BEFORE UPDATE ON threads
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- Update thread stats when message is added
CREATE OR REPLACE FUNCTION update_thread_stats()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE threads
  SET 
    last_message_at = NEW.created_at,
    last_message_content = LEFT(NEW.content, 100),
    last_message_sender = NEW.sender_name,
    message_count = message_count + 1,
    unread_count = CASE 
      WHEN NEW.direction = 'inbound' THEN unread_count + 1 
      ELSE unread_count 
    END,
    updated_at = NOW()
  WHERE id = NEW.thread_id;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_thread_on_message_insert
AFTER INSERT ON messages
FOR EACH ROW
EXECUTE FUNCTION update_thread_stats();

-- Mark thread as read when message is read
CREATE OR REPLACE FUNCTION mark_thread_read()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.read_at IS NOT NULL AND OLD.read_at IS NULL AND NEW.direction = 'inbound' THEN
    UPDATE threads
    SET unread_count = GREATEST(0, unread_count - 1)
    WHERE id = NEW.thread_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER mark_thread_read_on_message_update
AFTER UPDATE ON messages
FOR EACH ROW
EXECUTE FUNCTION mark_thread_read();

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE channel_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE quick_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE automation_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE canned_responses ENABLE ROW LEVEL SECURITY;

-- Service role policies
CREATE POLICY "Service role can do everything on messages"
  ON messages FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Service role can do everything on threads"
  ON threads FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Service role can do everything on channel_configs"
  ON channel_configs FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Service role can do everything on quick_replies"
  ON quick_replies FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Service role can do everything on assignments"
  ON assignments FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Service role can do everything on automation_rules"
  ON automation_rules FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Service role can do everything on team_members"
  ON team_members FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Service role can do everything on canned_responses"
  ON canned_responses FOR ALL
  USING (auth.role() = 'service_role');

-- Singhana Haveli Voice Agent System - Database Schema
-- Migration: 001_initial_schema
-- Created: 2025-10-22

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- TABLE: conversations
-- Purpose: Master record of all voice calls with ElevenLabs agent
-- ============================================================================
CREATE TABLE conversations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id TEXT UNIQUE NOT NULL,
  agent_id TEXT NOT NULL,
  agent_name TEXT,
  user_phone TEXT,
  started_at TIMESTAMP NOT NULL,
  duration_secs INTEGER,
  message_count INTEGER,
  status TEXT,
  call_successful TEXT CHECK (call_successful IN ('success', 'failure', 'unknown')),
  transcript_summary TEXT,
  call_summary_title TEXT,
  full_transcript JSONB,
  audio_url TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

COMMENT ON TABLE conversations IS 'Master record of all voice calls with complete transcripts and metadata';
COMMENT ON COLUMN conversations.conversation_id IS 'Unique ID from ElevenLabs';
COMMENT ON COLUMN conversations.call_successful IS 'Overall call outcome from ElevenLabs analysis';
COMMENT ON COLUMN conversations.full_transcript IS 'Complete conversation with timestamps as JSONB array';

-- ============================================================================
-- TABLE: evaluation_results
-- Purpose: Store success/failure evaluation for each criterion per call
-- ============================================================================
CREATE TABLE evaluation_results (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id TEXT NOT NULL REFERENCES conversations(conversation_id) ON DELETE CASCADE,
  criterion_name TEXT NOT NULL,
  result TEXT NOT NULL CHECK (result IN ('success', 'failure', 'unknown')),
  rationale TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

COMMENT ON TABLE evaluation_results IS 'Quality assessment results for each evaluation criterion (5 per call)';
COMMENT ON COLUMN evaluation_results.criterion_name IS 'One of: booking_completed, lead_captured, customer_satisfied, language_mirrored, followup_scheduled';
COMMENT ON COLUMN evaluation_results.rationale IS 'LLM-generated explanation for the evaluation result';

-- ============================================================================
-- TABLE: collected_data
-- Purpose: Store structured data extracted from conversations
-- ============================================================================
CREATE TABLE collected_data (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id TEXT NOT NULL REFERENCES conversations(conversation_id) ON DELETE CASCADE,
  field_name TEXT NOT NULL,
  field_value TEXT,
  data_type TEXT CHECK (data_type IN ('string', 'integer', 'boolean', 'number')),
  created_at TIMESTAMP DEFAULT NOW()
);

COMMENT ON TABLE collected_data IS 'Structured data extracted from conversations (10 fields per call)';
COMMENT ON COLUMN collected_data.field_name IS 'One of: customer_name, customer_phone, customer_email, check_in_date, check_out_date, num_guests, booking_type, event_guest_count, special_requests, lead_quality';

-- ============================================================================
-- TABLE: user_contexts
-- Purpose: Guest memory profiles for returning customer recognition
-- ============================================================================
CREATE TABLE user_contexts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id TEXT UNIQUE NOT NULL,
  phone_number TEXT UNIQUE NOT NULL,
  full_name TEXT,
  email TEXT,
  conversation_count INTEGER DEFAULT 0,
  last_conversation_id TEXT,
  last_check_in TEXT,
  last_check_out TEXT,
  last_booking_type TEXT,
  preferred_language TEXT,
  memory_summary TEXT,
  preferences JSONB DEFAULT '{}',
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

COMMENT ON TABLE user_contexts IS 'Guest memory profiles for cross-call recognition and personalization';
COMMENT ON COLUMN user_contexts.user_id IS 'Unique identifier (typically phone number)';
COMMENT ON COLUMN user_contexts.memory_summary IS 'AI-generated summary of guest history and preferences';
COMMENT ON COLUMN user_contexts.preferences IS 'Structured preferences (room type, dietary, etc.) as JSONB';

-- ============================================================================
-- TRIGGER: Auto-update timestamps
-- ============================================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = NOW();
   RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_conversations_updated_at
BEFORE UPDATE ON conversations
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_contexts_updated_at
BEFORE UPDATE ON user_contexts
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- GRANT PERMISSIONS
-- ============================================================================
-- Grant necessary permissions for service role
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE evaluation_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE collected_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_contexts ENABLE ROW LEVEL SECURITY;

-- Create policies for service role access
CREATE POLICY "Service role can do everything on conversations"
  ON conversations FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Service role can do everything on evaluation_results"
  ON evaluation_results FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Service role can do everything on collected_data"
  ON collected_data FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Service role can do everything on user_contexts"
  ON user_contexts FOR ALL
  USING (auth.role() = 'service_role');

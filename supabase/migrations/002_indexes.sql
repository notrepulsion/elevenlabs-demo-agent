-- Singhana Haveli Voice Agent System - Performance Indexes
-- Migration: 002_indexes
-- Created: 2025-10-22

-- ============================================================================
-- CONVERSATIONS TABLE INDEXES
-- ============================================================================
-- Lookup by phone number (for guest history)
CREATE INDEX idx_conversations_user_phone ON conversations(user_phone) WHERE user_phone IS NOT NULL;

-- Chronological listing (most common query)
CREATE INDEX idx_conversations_started_at_desc ON conversations(started_at DESC);

-- Filter by status
CREATE INDEX idx_conversations_status ON conversations(status) WHERE status IS NOT NULL;

-- Filter by call outcome
CREATE INDEX idx_conversations_call_successful ON conversations(call_successful) WHERE call_successful IS NOT NULL;

-- Search by conversation ID (for webhook lookups)
CREATE INDEX idx_conversations_conversation_id ON conversations(conversation_id);

-- Filter by agent
CREATE INDEX idx_conversations_agent_id ON conversations(agent_id);

-- ============================================================================
-- EVALUATION_RESULTS TABLE INDEXES
-- ============================================================================
-- Join back to conversations
CREATE INDEX idx_evaluation_conversation_id ON evaluation_results(conversation_id);

-- Filter by criterion for analytics
CREATE INDEX idx_evaluation_criterion_name ON evaluation_results(criterion_name);

-- Filter by result for success rate calculations
CREATE INDEX idx_evaluation_result ON evaluation_results(result);

-- Composite for analytics queries (criterion + result)
CREATE INDEX idx_evaluation_criterion_result ON evaluation_results(criterion_name, result);

-- ============================================================================
-- COLLECTED_DATA TABLE INDEXES
-- ============================================================================
-- Join back to conversations
CREATE INDEX idx_collected_conversation_id ON collected_data(conversation_id);

-- Search by field name for analytics
CREATE INDEX idx_collected_field_name ON collected_data(field_name);

-- Search by field value (for finding specific bookings)
CREATE INDEX idx_collected_field_value ON collected_data(field_value) WHERE field_value IS NOT NULL;

-- Composite for field-specific queries
CREATE INDEX idx_collected_field_name_value ON collected_data(field_name, field_value);

-- ============================================================================
-- USER_CONTEXTS TABLE INDEXES
-- ============================================================================
-- Primary lookup by phone number
CREATE INDEX idx_user_contexts_phone_number ON user_contexts(phone_number);

-- Lookup by user_id
CREATE INDEX idx_user_contexts_user_id ON user_contexts(user_id);

-- Search by name
CREATE INDEX idx_user_contexts_full_name ON user_contexts(full_name) WHERE full_name IS NOT NULL;

-- Find recent users
CREATE INDEX idx_user_contexts_updated_at_desc ON user_contexts(updated_at DESC);

-- ============================================================================
-- FULL-TEXT SEARCH INDEXES (for transcript search)
-- ============================================================================
-- Create GIN index for JSONB full-text search on transcripts
CREATE INDEX idx_conversations_transcript_gin ON conversations USING gin(full_transcript jsonb_path_ops);

-- Create text search index for transcript summaries
CREATE INDEX idx_conversations_summary_text ON conversations USING gin(to_tsvector('english', coalesce(transcript_summary, '')));

-- ============================================================================
-- PARTIAL INDEXES (for common filtered queries)
-- ============================================================================
-- Only index successful calls
CREATE INDEX idx_conversations_successful ON conversations(started_at DESC) WHERE call_successful = 'success';

-- Only index calls with phone numbers (for memory lookup)
CREATE INDEX idx_conversations_with_phone ON conversations(user_phone, started_at DESC) WHERE user_phone IS NOT NULL;

-- Only index recent conversations (last 90 days)
CREATE INDEX idx_conversations_recent ON conversations(started_at DESC) WHERE started_at > NOW() - INTERVAL '90 days';

-- ============================================================================
-- STATISTICS
-- ============================================================================
-- Analyze tables to update query planner statistics
ANALYZE conversations;
ANALYZE evaluation_results;
ANALYZE collected_data;
ANALYZE user_contexts;

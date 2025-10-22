# 🚀 QUICK DEPLOYMENT GUIDE

## Step 1: Setup Supabase (5 minutes)

1. Go to [supabase.com](https://supabase.com) and sign up
2. Click **"New Project"**
3. Fill in:
   - Name: `singhana-voice-system`
   - Database Password: (generate strong password)
   - Region: Select closest to India (Singapore or Mumbai)
4. Click **"Create new project"** and wait 2-3 minutes

5. Once ready, go to **SQL Editor** (left sidebar)
6. Click **"New Query"**
7. Copy the ENTIRE contents of this file and paste:
   ```
   /Users/astrifer/Desktop/opencode/Singhana Haveli Voice Agent Production/singhana-voice-system/supabase/migrations/001_initial_schema.sql
   ```
8. Click **"RUN"** (bottom right)
9. Repeat for:
   ```
   /Users/astrifer/Desktop/opencode/Singhana Haveli Voice Agent Production/singhana-voice-system/supabase/migrations/002_indexes.sql
   ```

10. Go to **Settings** → **API**
11. Copy these two values:
    - **Project URL:** `https://xxxxx.supabase.co`
    - **service_role key** (in "Project API keys" section)

---

## Step 2: Create .env.local file

```bash
cd "/Users/astrifer/Desktop/opencode/Singhana Haveli Voice Agent Production/singhana-voice-system"

# Create .env.local file
cat > .env.local << 'EOF'
# ElevenLabs Configuration
ELEVENLABS_API_KEY=sk_28060b6bbf4616b07eac45ce95a48c31aeebf9a00b3a5f49
AGENT_ID=agent_0601k83bqxd9f1x9h9dfqkj22t3q
WEBHOOK_SECRET=WILL_GENERATE_AFTER_DEPLOY

# Supabase Configuration (PASTE YOUR VALUES HERE)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your-service-role-key-here

# Access Control
HOTEL_ACCESS_TOKEN=hotel_access_$(openssl rand -hex 16)
INTERNAL_ACCESS_PASSWORD=your_secure_password_here
EOF
```

**Edit the file and replace:**
- `NEXT_PUBLIC_SUPABASE_URL` with your Project URL
- `SUPABASE_SERVICE_KEY` with your service_role key

---

## Step 3: Deploy to Vercel

```bash
# Login to Vercel (will open browser)
npx vercel login

# Deploy
npx vercel --prod
```

Follow the prompts:
- **Set up and deploy?** Yes
- **Which scope?** Select your account
- **Link to existing project?** No
- **Project name?** `singhana-voice-system`
- **Directory?** `.` (current directory)
- **Override settings?** No

**Wait for deployment... (~2 minutes)**

You'll get a URL like: `https://singhana-voice-system.vercel.app`

---

## Step 4: Add Environment Variables to Vercel

Go to: [vercel.com/dashboard](https://vercel.com/dashboard)

1. Click on your project: **singhana-voice-system**
2. Go to **Settings** → **Environment Variables**
3. Add each variable from your `.env.local` file:

```
ELEVENLABS_API_KEY = sk_28060b6bbf4616b07eac45ce95a48c31aeebf9a00b3a5f49
AGENT_ID = agent_0601k83bqxd9f1x9h9dfqkj22t3q
WEBHOOK_SECRET = (leave empty for now)
NEXT_PUBLIC_SUPABASE_URL = (your supabase URL)
SUPABASE_SERVICE_KEY = (your service role key)
HOTEL_ACCESS_TOKEN = (generate random string)
INTERNAL_ACCESS_PASSWORD = (your password)
```

4. Click **"Save"**
5. Go to **Deployments** tab
6. Click **"Redeploy"** on the latest deployment

---

## Step 5: Configure ElevenLabs Webhook

1. Go to [elevenlabs.io/app/agents/settings](https://elevenlabs.io/app/agents/settings)
2. Scroll to **"Post-call Webhooks"**
3. Click **"Add Webhook"**
4. **Webhook URL:** `https://YOUR-VERCEL-URL.vercel.app/api/webhook/elevenlabs`
   (Replace YOUR-VERCEL-URL with your actual deployment URL)
5. Click **"Generate Secret"**
6. **COPY THE SECRET** (you'll only see it once!)

7. Go back to Vercel → Settings → Environment Variables
8. Edit `WEBHOOK_SECRET` and paste the secret
9. Click **"Save"**
10. Redeploy again

---

## Step 6: Configure Analysis (5 min - MANUAL)

**Open this file and follow it exactly:**
```
ELEVENLABS_SETUP.md
```

This is a ONE-TIME configuration in ElevenLabs dashboard.
Takes 5 minutes, just copy-paste the prompts.

---

## Step 7: Test Everything

1. Make a test call to your ElevenLabs agent
2. Wait 15 seconds for processing
3. Check Vercel logs:
   ```bash
   npx vercel logs --prod --follow
   ```
4. Look for: `[Webhook] Processing post_call_transcription`
5. Check Supabase dashboard → Table Editor → `conversations` table
6. You should see your test call!

---

## ✅ DEPLOYMENT COMPLETE!

**Your system is now LIVE:**
- Webhook: `https://YOUR-URL.vercel.app/api/webhook/elevenlabs`
- API: `https://YOUR-URL.vercel.app/api/conversations`
- Analytics: `https://YOUR-URL.vercel.app/api/analytics`

**Check it works:**
```bash
curl https://YOUR-URL.vercel.app/api/webhook/elevenlabs
```

You should see: `{"status":"ok","message":"Singhana Haveli Voice Agent Webhook Endpoint",...}`

---

## 🐛 Troubleshooting

**"vercel: command not found"**
- Use `npx vercel` instead of `vercel`

**"Unauthorized" error in logs**
- Check `WEBHOOK_SECRET` matches ElevenLabs
- Regenerate if needed

**"Database connection failed"**
- Verify `NEXT_PUBLIC_SUPABASE_URL` is correct
- Check `SUPABASE_SERVICE_KEY` (not anon key!)
- Run migrations again

**"No data in database"**
- Make a test call
- Check ElevenLabs webhook status (should be green)
- Check Vercel logs for errors

---

## 🎉 NEXT: UNIFIED DASHBOARD

Once deployment is confirmed working, we'll build the complete unified dashboard with:
- Voice calls ✅ (already working)
- WhatsApp integration
- Email integration
- Social media DMs
- Live chat widget
- Beautiful UI

**Ready to continue?** 🚀

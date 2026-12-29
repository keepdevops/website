# 🚀 Supabase Fresh Setup Guide

**Complete reset and setup from scratch**

**Time:** ~15 minutes  
**Cost:** $0 (free tier)

---

## ✅ Step-by-Step Setup

### **Step 1: Create/Access Supabase Project** (5 minutes)

#### **Option A: Create New Project**

1. Go to: **https://supabase.com**
2. Click **"Start your project"** or **"Sign in"**
3. Sign in with GitHub (recommended) or email
4. Click **"New Project"**
5. Fill in:
   - **Organization:** Select or create new
   - **Project Name:** `redline-app` (or any name you want)
   - **Database Password:** Generate a strong password (**SAVE THIS!**)
   - **Region:** Choose closest to you (e.g., `us-east-1`)
   - **Pricing Plan:** Free (already selected)
6. Click **"Create new project"**
7. **Wait 2-3 minutes** for provisioning ☕

#### **Option B: Use Existing Project**

If you already have a project (`raipzmzbuiknaxgsxpwc`):
1. Go to: https://app.supabase.com
2. Click on your project
3. Continue to Step 2

---

### **Step 2: Get Your API Keys** (2 minutes)

1. In your Supabase project dashboard
2. Click **Settings** (gear icon) in the left sidebar
3. Click **API** in the left menu
4. You'll see these values:

```
┌──────────────────────────────────────────────────────┐
│  Project URL                                         │
│  https://xxxxx.supabase.co                          │
│                                                      │
│  API Keys                                           │
│                                                      │
│  anon public                                        │
│  your_supabase_jwt_key_here           │
│  [Show]  [Copy]                                     │
│                                                      │
│  service_role secret ⚠️                              │
│  your_supabase_jwt_key_here           │
│  [Show]  [Copy]  ← CLICK THIS!                     │
└──────────────────────────────────────────────────────┘
```

**Copy these 3 values:**
- ✅ **Project URL** → Save as `SUPABASE_URL`
- ✅ **anon public** → Save as `SUPABASE_ANON_KEY`
- ✅ **service_role** → Save as `SUPABASE_SERVICE_KEY` ⚠️ Keep secret!

---

### **Step 3: Create Storage Bucket** (1 minute)

1. In Supabase dashboard, click **Storage** in sidebar
2. Click **"New bucket"**
3. Settings:
   - **Name:** `uploads`
   - **Public bucket:** ✅ Yes (or No for private files)
   - **File size limit:** 50 MB (default)
4. Click **"Create bucket"**

✅ Bucket created!

---

### **Step 4: Configure Backend .env** (2 minutes)

Run this interactive script:

```bash
cd /Users/caribou/WebSite/backend
./configure-supabase.sh
```

**OR manually create `.env`:**

```bash
cd /Users/caribou/WebSite/backend
cat > .env << 'EOF'
# Environment
ENVIRONMENT=development

# Supabase - REPLACE WITH YOUR ACTUAL VALUES!
SUPABASE_URL=https://YOUR-PROJECT.supabase.co
SUPABASE_ANON_KEY=your_supabase_jwt_key_here
SUPABASE_SERVICE_KEY=your_supabase_jwt_key_here
SUPABASE_STORAGE_BUCKET=uploads

# Providers (using free tiers)
CACHE_PROVIDER=memory
STORAGE_PROVIDER=supabase
EMAIL_PROVIDER=resend
SMS_PROVIDER=console
PAYMENT_PROVIDER=stripe
PUSH_NOTIFICATION_PROVIDER=onesignal
LOGGING_PROVIDER=console
MONITORING_PROVIDERS=console
ANALYTICS_PROVIDERS=internal
RATE_LIMIT_PROVIDER=memory

# Stripe (test mode - dummy for now)
STRIPE_SECRET_KEY=sk_test_dummy
STRIPE_PUBLISHABLE_KEY=pk_test_dummy
STRIPE_WEBHOOK_SECRET=whsec_dummy

# Other services (dummy for now)
RESEND_API_KEY=re_dummy
ONESIGNAL_APP_ID=dummy_app_id
ONESIGNAL_API_KEY=dummy_api_key

# Redis
REDIS_URL=redis://localhost:6379

# App config
API_URL=http://localhost:8000
FRONTEND_URL=http://localhost:3000
CORS_ORIGINS=["http://localhost:3000","http://127.0.0.1:3000"]
JWT_SECRET=***REMOVED***-12345678
JWT_EXPIRATION_MINUTES=60
EOF
```

**Then edit and replace the 3 Supabase values with yours!**

---

### **Step 5: Run Database Migrations** (2 minutes)

Your Supabase database needs these tables:

```sql
-- Run in Supabase SQL Editor (Dashboard → SQL Editor)

-- 1. Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Create profiles table
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT UNIQUE NOT NULL,
    full_name TEXT NOT NULL,
    is_admin BOOLEAN DEFAULT FALSE,
    stripe_customer_id TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Create subscriptions table
CREATE TABLE IF NOT EXISTS public.subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
    payment_provider VARCHAR(50) DEFAULT 'stripe',
    stripe_customer_id TEXT,
    stripe_subscription_id TEXT,
    status TEXT,
    current_period_start TIMESTAMPTZ,
    current_period_end TIMESTAMPTZ,
    cancel_at_period_end BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

-- 5. RLS Policies
CREATE POLICY "Users can view own profile" ON public.profiles
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON public.profiles
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can view own subscription" ON public.subscriptions
    FOR SELECT USING (user_id = auth.uid());

-- 6. Auto-create profile trigger
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name)
    VALUES (
        NEW.id,
        NEW.email,
        COALESCE(NEW.raw_user_meta_data->>'full_name', 'User')
    )
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_new_user();

-- 7. Create indexes
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON public.subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON public.subscriptions(status);
```

**Copy all of this, paste in Supabase SQL Editor, and click "Run"**

---

### **Step 6: Start Backend** (1 minute)

```bash
cd /Users/caribou/WebSite/backend
uvicorn main:app --reload
```

**You should see:**
```
INFO:     Started server process
INFO:     Waiting for application startup...
INFO:     Application startup complete
INFO:     Uvicorn running on http://127.0.0.1:8000
```

✅ Backend is ready!

---

### **Step 7: Configure Frontend** (1 minute)

```bash
cd /Users/caribou/WebSite

# Edit .env.local
cat > .env.local << 'EOF'
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGci...your_anon_key
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_PRODUCT=redline
EOF
```

**Replace with your actual Supabase URL and ANON key!**

---

### **Step 8: Test Everything** (2 minutes)

#### **Test Backend:**
```bash
# Should return API version
curl http://localhost:8000/

# Should see Swagger UI with all routes
open http://localhost:8000/docs
```

#### **Test Frontend:**
```bash
# Should show login page
open http://localhost:3000/login

# Should show Redline pricing
open http://localhost:3000/pricing
```

#### **Test Registration:**
1. Go to http://localhost:3000/register
2. Enter:
   - **Name:** Test User
   - **Email:** user@example.com
   - **Password:** (use a strong password of your own)
3. Click "Create account"
4. Should redirect to dashboard ✅

---

## 📋 Quick Reference Card

**Save this for later:**

```bash
# Your Supabase Project
Project: raipzmzbuiknaxgsxpwc
URL: https://raipzmzbuiknaxgsxpwc.supabase.co
Dashboard: https://app.supabase.com

# Backend URLs
API: http://localhost:8000
Docs: http://localhost:8000/docs
Health: http://localhost:8000/health

# Frontend URLs
App: http://localhost:3000
Pricing: http://localhost:3000/pricing
Login: http://localhost:3000/login

# Start Commands
Backend:  cd backend && uvicorn main:app --reload
Frontend: npm run dev
```

---

## 🆘 Troubleshooting

### **Backend won't start**
- Check `.env` has real Supabase keys (no placeholders!)
- Check logs: `tail -f /tmp/backend.log`
- Try: `cd backend && python -c "from main import app; print('OK')"`

### **Login fails**
- Check backend is running: `curl http://localhost:8000/health`
- Check browser console for errors (F12)
- Try incognito mode

### **Registration duplicate error**
- User already exists - just login instead
- Or delete user in Supabase: Authentication → Users

---

## ✅ Summary

**What you need:**
1. Supabase project (free)
2. 3 API keys from Supabase
3. Update backend/.env
4. Run SQL migrations
5. Start backend
6. Test login!

**Total time:** ~15 minutes  
**Total cost:** $0

---

**Ready to start? Get your Supabase keys and I'll help you configure everything!** 🚀




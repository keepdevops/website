#!/bin/bash

echo "🔧 Supabase Configuration Wizard"
echo "================================"
echo ""
echo "This will create a fresh backend/.env file"
echo ""

# Prompt for Supabase credentials
echo "📋 Enter your Supabase credentials:"
echo "(Get from: https://app.supabase.com → Your Project → Settings → API)"
echo ""

read -p "Project URL (https://xxx.supabase.co): " SUPABASE_URL
read -p "Anon Public Key (eyJ...): " SUPABASE_ANON_KEY  
read -p "Service Role Key (eyJ...): " SUPABASE_SERVICE_KEY

echo ""
echo "✅ Creating backend/.env file..."

cat > .env << EOF
# Supabase Configuration
ENVIRONMENT=development

SUPABASE_URL=$SUPABASE_URL
SUPABASE_ANON_KEY=$SUPABASE_ANON_KEY
SUPABASE_SERVICE_KEY=$SUPABASE_SERVICE_KEY
SUPABASE_STORAGE_BUCKET=uploads

# Plugin Providers (Free Tier)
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

# Payment (Stripe Test Mode - add real keys later)
STRIPE_SECRET_KEY=sk_test_dummy
STRIPE_PUBLISHABLE_KEY=pk_test_dummy
STRIPE_WEBHOOK_SECRET=whsec_dummy

# Email (Resend - add real key later)
RESEND_API_KEY=re_dummy

# Push Notifications (OneSignal - add real keys later)
ONESIGNAL_APP_ID=dummy_app_id
ONESIGNAL_API_KEY=dummy_api_key

# Redis (local)
REDIS_URL=redis://localhost:6379

# Application URLs
API_URL=http://localhost:8000
FRONTEND_URL=http://localhost:3000
CORS_ORIGINS=["http://localhost:3000","http://127.0.0.1:3000"]

# JWT
JWT_SECRET_KEY=***REMOVED***
JWT_ALGORITHM=HS256
JWT_EXPIRATION_MINUTES=60
EOF

echo "✅ .env file created!"
echo ""
echo "📝 Next steps:"
echo "1. Run database migrations in Supabase (see SUPABASE_FRESH_SETUP.md)"
echo "2. Start backend: uvicorn main:app --reload"
echo "3. Test at: http://localhost:8000/docs"
echo ""




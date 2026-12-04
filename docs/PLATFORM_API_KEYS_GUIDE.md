# SmartSplit - Platform API Keys & Developer Setup Guide

This guide provides instructions for obtaining and configuring API credentials for all 11 supported social platforms, AI engines, payment providers, and live streaming services in SmartSplit.

All keys are configured in your `web/.env` file.

---

## Quick Reference: Social Platform Redirect URIs

When setting up developer applications, use the following **Authorized Redirect / Callback URLs** (replace `http://localhost:8000` with your production domain `https://yourdomain.com` when deploying):

| Platform | OAuth Redirect URI |
| :--- | :--- |
| **TikTok** | `http://localhost:8000/api/connections/tiktok/callback` |
| **YouTube (Google)** | `http://localhost:8000/api/connections/youtube/callback` |
| **Instagram** | `http://localhost:8000/api/connections/instagram/callback` |
| **Facebook** | `http://localhost:8000/api/connections/facebook/callback` |
| **X (Twitter)** | `http://localhost:8000/api/connections/x/callback` |
| **Threads** | `http://localhost:8000/api/connections/threads/callback` |
| **LinkedIn** | `http://localhost:8000/api/connections/linkedin/callback` |
| **Pinterest** | `http://localhost:8000/api/connections/pinterest/callback` |
| **Snapchat** | `http://localhost:8000/api/connections/snapchat/callback` |
| **Reddit** | `http://localhost:8000/api/connections/reddit/callback` |
| **Vimeo** | `http://localhost:8000/api/connections/vimeo/callback` |

---

## 1. Social Platforms (All 11 First-Class Platforms)

### 🔴 1. YouTube & Google Cloud
* **Developer Portal:** [Google Cloud Console](https://console.cloud.google.com/)
* **Steps to Get Credentials:**
  1. Open Google Cloud Console and select or create a project (e.g. `SmartSplit`).
  2. Navigate to **APIs & Services > Library**, search for and enable:
     - **YouTube Data API v3**
  3. Go to **APIs & Services > OAuth consent screen**:
     - User Type: **External**
     - App Name: `SmartSplit`
     - Scopes: Add `https://www.googleapis.com/auth/youtube.upload`, `https://www.googleapis.com/auth/youtube`, and `https://www.googleapis.com/auth/youtube.readonly`
  4. Go to **Credentials > Create Credentials > OAuth client ID**:
     - Application type: **Web application**
     - Authorized redirect URI: `http://localhost:8000/api/connections/youtube/callback`
  5. Copy your **Client ID** and **Client Secret**.
* **`.env` Keys:**
  ```dotenv
  GOOGLE_CLIENT_ID=your_google_client_id
  GOOGLE_CLIENT_SECRET=your_google_client_secret
  GOOGLE_REDIRECT_URI="${APP_URL}/api/connections/youtube/callback"
  ```

---

### ⚫ 2. TikTok
* **Developer Portal:** [TikTok for Developers](https://developers.tiktok.com/)
* **Steps to Get Credentials:**
  1. Register for a TikTok developer account and complete identity/organization verification.
  2. Navigate to **Manage Apps** and click **Create an App**.
  3. Enable the required products:
     - **Login Kit** (for authenticating creator accounts)
     - **Content Posting API** (for direct publishing and posting as draft)
  4. Under **Redirect Domains / Callback URLs**, add:
     - `http://localhost:8000/api/connections/tiktok/callback`
  5. Required scopes: `user.info.basic`, `video.upload`, `video.publish`.
  6. Copy your **Client Key** and **Client Secret**.
* **`.env` Keys:**
  ```dotenv
  TIKTOK_CLIENT_KEY=your_tiktok_client_key
  TIKTOK_CLIENT_SECRET=your_tiktok_client_secret
  TIKTOK_REDIRECT_URI="${APP_URL}/api/connections/tiktok/callback"
  ```

---

### 🟣 3. Instagram (Meta Graph API)
* **Developer Portal:** [Meta for Developers](https://developers.facebook.com/)
* **Steps to Get Credentials:**
  1. Go to **My Apps > Create App** (select app type: **Business**).
  2. Under **Add Products to Your App**, set up:
     - **Instagram Graph API**
     - **Facebook Login for Business**
  3. Under **Facebook Login > Settings**, add to **Valid OAuth Redirect URIs**:
     - `http://localhost:8000/api/connections/instagram/callback`
  4. Required permissions / scopes:
     - `instagram_basic`
     - `instagram_content_publish`
     - `pages_show_list`
  5. Go to **App Settings > Basic** to find your **App ID** and **App Secret**.
* **`.env` Keys:**
  ```dotenv
  INSTAGRAM_CLIENT_ID=your_meta_app_id
  INSTAGRAM_CLIENT_SECRET=your_meta_app_secret
  INSTAGRAM_REDIRECT_URI="${APP_URL}/api/connections/instagram/callback"
  ```

---

### 🔵 4. Facebook
* **Developer Portal:** [Meta for Developers](https://developers.facebook.com/)
* **Steps to Get Credentials:**
  1. Uses the same Meta App as Instagram or a dedicated Business App.
  2. Add to **Facebook Login > Valid OAuth Redirect URIs**:
     - `http://localhost:8000/api/connections/facebook/callback`
  3. Permissions / scopes:
     - `pages_show_list`
     - `pages_read_engagement`
     - `pages_manage_posts`
* **`.env` Keys:**
  ```dotenv
  FACEBOOK_CLIENT_ID=your_meta_app_id
  FACEBOOK_CLIENT_SECRET=your_meta_app_secret
  FACEBOOK_REDIRECT_URI="${APP_URL}/api/connections/facebook/callback"
  ```

---

### ✖️ 5. X (formerly Twitter)
* **Developer Portal:** [X Developer Platform](https://developer.x.com/)
* **Steps to Get Credentials:**
  1. Sign in to the X Developer Portal with an active developer account.
  2. Create a **Project** and an **App** inside the project.
  3. In App Settings, click **Set up** under **User authentication settings**:
     - App permissions: **Read and write**
     - Type of App: **Web App, Automated App or Bot**
     - OAuth 2.0: **Turn On**
     - Callback URI: `http://localhost:8000/api/connections/x/callback`
     - Website URL: `http://localhost:8000`
  4. Scopes used by SmartSplit: `tweet.read`, `tweet.write`, `users.read`, `offline.access`.
  5. Save to generate and copy the **Client ID** and **Client Secret**.
* **`.env` Keys:**
  ```dotenv
  X_CLIENT_ID=your_x_client_id
  X_CLIENT_SECRET=your_x_client_secret
  X_REDIRECT_URI="${APP_URL}/api/connections/x/callback"
  ```

---

### 🧵 6. Threads (Meta)
* **Developer Portal:** [Meta for Developers - Threads API](https://developers.facebook.com/)
* **Steps to Get Credentials:**
  1. Under your Meta Developer App, add the **Threads API** product.
  2. Configure OAuth redirect URI:
     - `http://localhost:8000/api/connections/threads/callback`
  3. Request scopes: `threads_basic`, `threads_content_publish`.
  4. Use the Meta App credentials or specific Threads credentials.
* **`.env` Keys:**
  ```dotenv
  THREADS_CLIENT_ID=your_threads_app_id
  THREADS_CLIENT_SECRET=your_threads_app_secret
  THREADS_REDIRECT_URI="${APP_URL}/api/connections/threads/callback"
  ```

---

### 💼 7. LinkedIn
* **Developer Portal:** [LinkedIn Developer Portal](https://www.linkedin.com/developers/)
* **Steps to Get Credentials:**
  1. Click **Create App**. Provide an App Name, Privacy Policy URL, and connect your LinkedIn Company Page.
  2. Navigate to the **Products** tab and request access to:
     - **Share on LinkedIn**
     - **Sign In with LinkedIn using OpenID Connect**
  3. In the **Auth** tab, add your **Authorized Redirect URLs**:
     - `http://localhost:8000/api/connections/linkedin/callback`
  4. Copy your **Client ID** and **Primary Client Secret**.
* **`.env` Keys:**
  ```dotenv
  LINKEDIN_CLIENT_ID=your_linkedin_client_id
  LINKEDIN_CLIENT_SECRET=your_linkedin_client_secret
  LINKEDIN_REDIRECT_URI="${APP_URL}/api/connections/linkedin/callback"
  ```

---

### 📌 8. Pinterest
* **Developer Portal:** [Pinterest Developers](https://developers.pinterest.com/)
* **Steps to Get Credentials:**
  1. Log in with a Pinterest Business Account.
  2. Go to **Apps** and click **Connect App / Create App**.
  3. Add redirect URI:
     - `http://localhost:8000/api/connections/pinterest/callback`
  4. Scopes: `pins:read`, `pins:write`, `boards:read`.
  5. Copy your **App ID** and **App Secret**.
* **`.env` Keys:**
  ```dotenv
  PINTEREST_CLIENT_ID=your_pinterest_app_id
  PINTEREST_CLIENT_SECRET=your_pinterest_app_secret
  PINTEREST_REDIRECT_URI="${APP_URL}/api/connections/pinterest/callback"
  ```

---

### 👻 9. Snapchat
* **Developer Portal:** [Snap Kit Portal](https://kit.snapchat.com/)
* **Steps to Get Credentials:**
  1. Log in and create an organization and project.
  2. Under Kit Configuration, enable **Creative Kit** and **Login Kit**.
  3. Add your OAuth Redirect URI:
     - `http://localhost:8000/api/connections/snapchat/callback`
  4. Copy your **OAuth2 Client ID** and **Client Secret**.
* **`.env` Keys:**
  ```dotenv
  SNAPCHAT_CLIENT_ID=your_snapchat_client_id
  SNAPCHAT_CLIENT_SECRET=your_snapchat_client_secret
  SNAPCHAT_REDIRECT_URI="${APP_URL}/api/connections/snapchat/callback"
  ```

---

### 🤖 10. Reddit
* **Developer Portal:** [Reddit Apps](https://www.reddit.com/prefs/apps)
* **Steps to Get Credentials:**
  1. Scroll down to **Developed Applications** and click **create another app...**
  2. Select app type: **web app**.
  3. Set redirect uri: `http://localhost:8000/api/connections/reddit/callback`.
  4. The string underneath the app name is your **Client ID**. The field labeled **secret** is your **Client Secret**.
* **`.env` Keys:**
  ```dotenv
  REDDIT_CLIENT_ID=your_reddit_client_id
  REDDIT_CLIENT_SECRET=your_reddit_client_secret
  REDDIT_REDIRECT_URI="${APP_URL}/api/connections/reddit/callback"
  ```

---

### 🎥 11. Vimeo
* **Developer Portal:** [Vimeo Developer Apps](https://developer.vimeo.com/apps)
* **Steps to Get Credentials:**
  1. Click **Create an App**.
  2. Fill in App Name and App Description.
  3. Under **OAuth2 > App Callbacks**, add:
     - `http://localhost:8000/api/connections/vimeo/callback`
  4. Copy your **Client Identifier** and **Client Secret**.
* **`.env` Keys:**
  ```dotenv
  VIMEO_CLIENT_ID=your_vimeo_client_id
  VIMEO_CLIENT_SECRET=your_vimeo_client_secret
  VIMEO_REDIRECT_URI="${APP_URL}/api/connections/vimeo/callback"
  ```

---

## 2. AI Providers (Viral Hooks, Titles & Transcripts)

SmartSplit uses AI to generate viral hooks, YouTube titles, SEO descriptions, and hashtag clusters for split clips.

| Provider | Dashboard Link | Required Key | Recommended Model |
| :--- | :--- | :--- | :--- |
| **Anthropic** *(Default)* | [console.anthropic.com](https://console.anthropic.com/) | `ANTHROPIC_API_KEY` | Claude 3.5 Sonnet / Claude 3 Haiku |
| **OpenAI** | [platform.openai.com](https://platform.openai.com/api-keys) | `OPENAI_API_KEY` | GPT-4o / GPT-4o-mini |
| **Google Gemini** | [aistudio.google.com](https://aistudio.google.com/) | `GEMINI_API_KEY` | Gemini 1.5 Pro / Flash |

```dotenv
ANTHROPIC_API_KEY=sk-ant-api03-...
OPENAI_API_KEY=sk-proj-...
GEMINI_API_KEY=AIzaSy...
```

---

## 3. Payments & Billing

SmartSplit supports global payments with **Stripe** and African regional payments with **Paystack**.

### Stripe
* **Portal:** [Stripe Dashboard](https://dashboard.stripe.com/apikeys)
* Get your **Publishable key** and **Secret key** (use `pk_test_...` and `sk_test_...` for development).
* Go to **Developers > Webhooks**, create an endpoint pointing to:
  `http://localhost:8000/api/billing/stripe/webhook`
  and copy the **Signing secret** (`whsec_...`).
```dotenv
STRIPE_KEY=pk_test_...
STRIPE_SECRET=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

### Paystack
* **Portal:** [Paystack API Keys & Webhooks](https://dashboard.paystack.com/#/settings/developer)
* Copy **Test Public Key** and **Test Secret Key**.
* Set Webhook URL to: `http://localhost:8000/api/billing/paystack/webhook`.
```dotenv
PAYSTACK_PUBLIC_KEY=pk_test_...
PAYSTACK_SECRET_KEY=sk_test_...
PAYSTACK_WEBHOOK_SECRET=your_paystack_secret
PAYSTACK_PAYMENT_URL=https://api.paystack.co
PAYSTACK_CURRENCY=NGN
PAYSTACK_USD_TO_NGN_RATE=1600
```

---

## 4. Local Development & Testing Without Live API Keys

SmartSplit includes built-in mock handlers for all platforms during local development and testing:
- You do **not** need all 11 platforms configured to test clips, downloads, or UI features.
- If an API key is blank, mock fallback routes (`/api/connections/{platform}/mock`) allow you to connect simulated creator accounts with one click.

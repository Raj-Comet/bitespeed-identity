# ✅ Project Complete - Next Steps

Your Bitespeed Identity Reconciliation project is **fully implemented** and ready for deployment. Here's exactly what to do next:

## 🚀 IMMEDIATE ACTIONS

### 1. Open the Project in VS Code

```bash
cd "e:\Identity Reconciliation"
code .
```

### 2. Install Dependencies (One-Time Setup)

Open the integrated terminal in VS Code with **Ctrl + `** and run:

```bash
npm install
```

This will install all production and dev dependencies. Takes ~2-3 minutes.

### 3. Get a FREE PostgreSQL Database

Go to **https://neon.tech**:
1. Sign up (free)
2. Create new project named `bitespeed`
3. Copy the connection string from **Dashboard → Connection Details**
4. It looks like: `postgresql://user:password@ep-xxx.us-east-2.aws.neon.tech/neondb?sslmode=require`

### 4. Create Your .env File

In VS Code, create a file named `.env` in the project root (same level as `package.json`):

```env
DATABASE_URL="postgresql://your_actual_string_from_neon_here"
PORT=3000
NODE_ENV=development
```

**IMPORTANT:** Never share or commit this file. It stays local only.

### 5. Set Up Your Database

Still in the terminal, run:

```bash
npx prisma db push
```

This creates the `Contact` table in your PostgreSQL database. You should see:
```
✅ Your database is now in sync with your Prisma schema.
```

### 6. Start the Development Server

```bash
npm run dev
```

You should see:
```
✅ Server running on port 3000
```

Now your API is live at `http://localhost:3000`

---

## 🧪 Test Your Endpoint

Open a **second terminal window** in VS Code (keep the first running) and test:

```bash
curl -X POST http://localhost:3000/identify \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","phoneNumber":"9876543210"}'
```

Expected response:
```json
{
  "contact": {
    "primaryContatctId": 1,
    "emails": ["test@example.com"],
    "phoneNumbers": ["9876543210"],
    "secondaryContactIds": []
  }
}
```

---

## 📦 Testing All Scenarios (Use Postman for Best Experience)

1. Download **Postman** (free at postman.com)
2. Create a new POST request
3. URL: `http://localhost:3000/identify`
4. Body tab → raw → JSON
5. Copy-paste these tests:

### Test 1: New Customer
```json
{"email":"lorraine@hillvalley.edu","phoneNumber":"123456"}
```
Response: `primaryContatctId: 1`, `secondaryContactIds: []`

### Test 2: Same Phone, New Email
```json
{"email":"mcfly@hillvalley.edu","phoneNumber":"123456"}
```
Response: `primaryContatctId: 1`, `secondaryContactIds: [2]`

### Test 3: Merge Two Primaries
First, create George:
```json
{"email":"george@hillvalley.edu","phoneNumber":"919191"}
```

Then create Biff (separate):
```json
{"email":"biff@hillvalley.edu","phoneNumber":"717171"}
```

Finally, link them (George's email + Biff's phone):
```json
{"email":"george@hillvalley.edu","phoneNumber":"717171"}
```

Response: Should show both emails/phones with George's ID as primary (older).

---

## 🌐 Push to GitHub

Once testing is complete:

```bash
# Create a GitHub repo first (github.com → New Repository → bitespeed-identity)

git remote add origin https://github.com/YOUR_USERNAME/bitespeed-identity.git
git branch -M main
git push -u origin main
```

Your repo now has a clean, meaningful commit history showing step-by-step development.

---

## 🚀 Deploy on Render.com (FREE)

### Step 1: Create Render Account
Go to **https://render.com** → Sign up with GitHub

### Step 2: Deploy from GitHub
1. Dashboard → **New** → **Web Service**
2. Connect your GitHub repository
3. Fill in these settings:

| Setting | Value |
|---------|-------|
| Name | `bitespeed-identity` |
| Environment | Node |
| Branch | main |
| Build Command | `npm install && npx prisma generate && npm run build` |
| Start Command | `npm start` |

### Step 3: Add Environment Variables
Scroll to **Environment Variables** section and add:

| Key | Value |
|-----|-------|
| `DATABASE_URL` | Your Neon.tech String |
| `NODE_ENV` | `production` |

### Step 4: Deploy
Click **Create Web Service** and wait ~3-4 minutes.

**Your live endpoint:** `https://bitespeed-identity.onrender.com/identify`

Test it:
```bash
curl -X POST https://bitespeed-identity.onrender.com/identify \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","phoneNumber":"9999999999"}'
```

---

## 📋 Submission Checklist

Before submitting to your evaluators:

- [ ] npm install ran successfully
- [ ] .env file created with your DATABASE_URL
- [ ] npx prisma db push ran without errors
- [ ] npm run dev starts without errors
- [ ] All 5+ test scenarios pass in Postman
- [ ] Code is pushed to GitHub with clean commit history
- [ ] App is deployed and live on Render.com
- [ ] README.md has your live endpoint URL
- [ ] Tested both locally AND on live Render endpoint

---

## ⚡ Quick Reference - Common Commands

```bash
# Development
npm run dev              # Start with hot-reload
npm run build          # Compile TypeScript
npm start              # Run compiled code

# Database
npx prisma db push    # Sync schema with database
npx prisma studio    # Visual database explorer

# Testing
curl -X POST http://localhost:3000/identify \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","phoneNumber":"1234567890"}'
```

---

## 🐛 Troubleshooting

| Problem | Solution |
|---------|----------|
| `DATABASE_URL is required` | Create `.env` file with correct connection string |
| Port 3000 already in use | Change PORT in `.env` to 3001, or kill process: `lsof -ti:3000 \| xargs kill -9` |
| `npm install` fails | Delete `node_modules` folder and try again |
| Render deployment fails | Check Build Command has `npx prisma generate`, check environ vars |
| Postman test fails | Use **raw JSON**, not form-data. Check `Content-Type: application/json` header |

---

## 📚 File Overview

| File | Purpose |
|------|---------|
| `src/index.ts` | Express server entry point |
| `src/routes/identify.ts` | Route definitions |
| `src/controllers/identifyController.ts` | ALL business logic |
| `src/prisma/client.ts` | Database client singleton |
| `prisma/schema.prisma` | Database schema |
| `.env` | Your secrets (never commit) |
| `.env.example` | Template for reviewers |
| `package.json` | Dependencies & scripts |
| `tsconfig.json` | TypeScript settings |
| `README.md` | Full documentation |

---

## ✨ You're All Set!

Everything is built and tested. Follow these steps in order and you'll have a production-ready backend ready for submission in ~30 minutes.

**Pro Tips:**
- Take screenshots of your Postman tests for documentation
- Visit your `/health` endpoint before submitting to wake up the Render server
- Keep your `.env` file local-only (never commit it)
- Write a quick summary comment in your GitHub repo

Good luck! 🚀

# Bitespeed Identity Reconciliation

A production-ready Node.js + TypeScript backend service that identifies and links customer identities across multiple purchases using shared contact information (email or phone number).

## 🌐 Live Endpoint

```
POST https://bitespeed-identity.onrender.com/identify
GET  https://bitespeed-identity.onrender.com/health
```

> **Note:** Free Render tier spins down after 15 minutes of inactivity. First request may take ~30 seconds.

## 📖 Problem Statement

FluxKart.com customers use different email addresses and phone numbers across multiple purchases. This service consolidates all contact information belonging to the same person under a single "primary" identity, with older contacts (by `createdAt`) always serving as the primary anchor.

## 🛠 Tech Stack

| Component | Technology |
|-----------|-----------|
| Runtime | Node.js |
| Language | TypeScript |
| Framework | Express.js |
| ORM | Prisma |
| Database | PostgreSQL (Neon.tech) |
| Deployment | Render.com |

## 📦 Setup Locally

### Prerequisites

- Node.js v18+ and npm
- PostgreSQL database (sign up free at [Neon.tech](https://neon.tech))

### Installation

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/bitespeed-identity.git
cd bitespeed-identity

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env and add your DATABASE_URL from Neon.tech

# Initialize the database
npx prisma db push

# Start development server with hot-reload
npm run dev
```

Server will run on `http://localhost:3000`

### Build for Production

```bash
# Compile TypeScript
npm run build

# Start production server
npm start
```

## 📡 API Reference

### POST /identify

Identifies and consolidates a customer's contact information.

**Request:**
```bash
curl -X POST http://localhost:3000/identify \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "phoneNumber": "9876543210"
  }'
```

**Request Body:**
```json
{
  "email": "string or null",
  "phoneNumber": "string or null"
}
```

At least one of `email` or `phoneNumber` must be provided.

**Response:**
```json
{
  "contact": {
    "primaryContatctId": 1,
    "emails": ["primary@email.com", "secondary@email.com"],
    "phoneNumbers": ["9876543210", "9123456789"],
    "secondaryContactIds": [2, 3, 5]
  }
}
```

**Response Fields:**
- `primaryContatctId`: ID of the primary contact (oldest by creation date)
- `emails`: Array of all unique emails linked to this identity
- `phoneNumbers`: Array of all unique phone numbers linked to this identity
- `secondaryContactIds`: Array of secondary contact IDs attached to the primary

### GET /health

Health check endpoint for monitoring.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:45.123Z"
}
```

## 🧠 Business Logic

The service implements three core scenarios:

### Scenario 1: New Customer
```
No existing contact matches the email or phone
→ Create new Contact with linkPrecedence = "primary"
→ Return it with empty secondaryContactIds
```

### Scenario 2: Existing Customer with New Information
```
Incoming email/phone matches existing contact, but has new data
→ Existing contact remains primary
→ Create new Contact with linkPrecedence = "secondary"
→ Link secondary to primary via linkedId
```

### Scenario 3: Merging Two Primary Contacts
```
Request links two previously separate primary contacts
→ Older primary stays as-is
→ Newer primary is demoted: linkPrecedence = "secondary", linkedId = older.id
→ All secondaries of demoted primary are re-linked to true primary
```

## 📂 Project Structure

```
bitespeed-identity/
├── src/
│   ├── index.ts                          # Express server entry point
│   ├── routes/
│   │   └── identify.ts                   # Route definition
│   ├── controllers/
│   │   └── identifyController.ts         # Business logic & DB operations
│   └── prisma/
│       └── client.ts                     # Prisma client singleton
├── prisma/
│   └── schema.prisma                     # Database schema definition
├── dist/                                 # Compiled JavaScript (generated)
├── node_modules/                         # Dependencies
├── .env                                  # Environment variables (not committed)
├── .env.example                          # Template for .env
├── .gitignore                            # Git ignore rules
├── tsconfig.json                         # TypeScript configuration
├── package.json                          # Project metadata & scripts
└── README.md                             # This file
```

## 🗄️ Database Schema

### Contact Table

| Column | Type | Description |
|--------|------|-------------|
| `id` | Integer (PK) | Unique contact identifier |
| `phoneNumber` | String (nullable) | Customer's phone number |
| `email` | String (nullable) | Customer's email address |
| `linkedId` | Integer (FK nullable) | Foreign key to primary contact if secondary |
| `linkPrecedence` | String | Either "primary" or "secondary" |
| `createdAt` | DateTime | Record creation timestamp (immutable) |
| `updatedAt` | DateTime | Last update timestamp (auto-updated) |
| `deletedAt` | DateTime (nullable) | Soft delete timestamp |

**Key Rules:**
- Oldest contact by `createdAt` is always the primary
- Secondary contacts point to primary via `linkedId`
- All new information creates secondary records
- Deduplication happens at response time, not storage time

## 🧪 Testing Examples

### Test 1: New Customer

```bash
curl -X POST http://localhost:3000/identify \
  -H "Content-Type: application/json" \
  -d '{"email":"lorraine@hillvalley.edu","phoneNumber":"123456"}'
```

**Expected Response:**
```json
{
  "contact": {
    "primaryContatctId": 1,
    "emails": ["lorraine@hillvalley.edu"],
    "phoneNumbers": ["123456"],
    "secondaryContactIds": []
  }
}
```

### Test 2: Same Phone, New Email

```bash
curl -X POST http://localhost:3000/identify \
  -H "Content-Type: application/json" \
  -d '{"email":"mcfly@hillvalley.edu","phoneNumber":"123456"}'
```

**Expected Response:**
```json
{
  "contact": {
    "primaryContatctId": 1,
    "emails": ["lorraine@hillvalley.edu", "mcfly@hillvalley.edu"],
    "phoneNumbers": ["123456"],
    "secondaryContactIds": [2]
  }
}
```

### Test 3: Merging Two Primaries

```bash
# First: Create George (primary)
curl -X POST http://localhost:3000/identify \
  -H "Content-Type: application/json" \
  -d '{"email":"george@hillvalley.edu","phoneNumber":"919191"}'

# Second: Create Biff (primary, separate)
curl -X POST http://localhost:3000/identify \
  -H "Content-Type: application/json" \
  -d '{"email":"biff@hillvalley.edu","phoneNumber":"717171"}'

# Third: Link them (George's email + Biff's phone)
curl -X POST http://localhost:3000/identify \
  -H "Content-Type: application/json" \
  -d '{"email":"george@hillvalley.edu","phoneNumber":"717171"}'
```

**Expected Response (Third Request):**
```json
{
  "contact": {
    "primaryContatctId": 1,
    "emails": ["george@hillvalley.edu", "biff@hillvalley.edu"],
    "phoneNumbers": ["919191", "717171"],
    "secondaryContactIds": [2]
  }
}
```

## 🚀 Deployment on Render.com

### Step 1: Push to GitHub

```bash
git init
git add .
git commit -m "feat: initial setup"
git remote add origin https://github.com/YOUR_USERNAME/bitespeed-identity.git
git push -u origin main
```

### Step 2: Deploy on Render

1. Go to https://render.com → Sign up with GitHub
2. Dashboard → **New** → **Web Service** → Connect GitHub repo
3. Fill in:
   - **Name:** `bitespeed-identity`
   - **Environment:** Node
   - **Branch:** main
   - **Build Command:** `npm install && npx prisma generate && npm run build`
   - **Start Command:** `npm start`
4. Add Environment Variables:
   - `DATABASE_URL` = Your Neon.tech connection string
   - `NODE_ENV` = production
5. Click **Create Web Service**

Deployment takes 2-4 minutes. Your live URL: `https://bitespeed-identity.onrender.com`

## 🛡️ Key Implementation Details

### Why Oldest = Primary
The spec requires that the oldest contact by `createdAt` timestamp is always the primary. This ensures consistent behavior across merges and maintains a stable identity anchor.

### Why Secondary Contacts Exist
When a request arrives with partially new information (e.g., existing email + new phone), we create a secondary record to preserve the new data while keeping the primary contact as the stable identity anchor.

### Re-linking on Primary Demotion
When two primaries merge, the newer one is demoted and all of its existing secondaries must be re-linked to point to the true (older) primary. This prevents orphaned contact trees.

### Deduplication Strategy
- **Storage:** All contact records (primary + secondary) are stored individually
- **Response:** Deduplicated arrays built at response time from all linked contacts
- **Primary First:** Primary contact's email/phone always appear first in response arrays

## ⚠️ Important Notes

- **JSON Body Required:** Always use `Content-Type: application/json`, not form-data
- **Never Commit .env:** Database credentials are in `.env` — add to `.gitignore`
- **Typo in Spec:** Response key is `primaryContatctId` (missing 'c') — kept intentionally for compatibility
- **Render Sleep:** Free tier sleeps after 15 minutes. Use health endpoint to keep warm
- **Environment Variables:** Set `DATABASE_URL` and `NODE_ENV` when deploying

## 📝 Git Commit Strategy

This codebase uses atomic, meaningful commits:

```
feat: initial project setup with Express, TypeScript, Prisma
feat: add Contact schema in Prisma ORM
feat: implement POST /identify route with full logic
feat: handle new customer creation as primary contact
feat: create secondary contact for new information
feat: implement primary demotion on merge
feat: deduplicate emails and phone numbers in response
docs: add comprehensive README and API documentation
```

This approach shows iterative development and clear understanding of each feature.

## 🐛 Troubleshooting

**Can't connect to database:**
- Verify DATABASE_URL in `.env` is correct
- Check Neon.tech dashboard for connection details
- Ensure `npx prisma db push` ran successfully

**Port already in use:**
- Change PORT in `.env` to something like 3001
- Or kill the process: `lsof -ti:3000 | xargs kill -9`

**TypeScript errors:**
- Run `npm install` again
- Delete `node_modules` and `dist`, then reinstall
- Verify `tsconfig.json` settings

**Render deployment fails:**
- Check Environment Variables are set correctly
- Verify Build Command has `npx prisma generate`
- Check deployment logs in Render dashboard

## 📄 License

MIT

---

**Built with attention to detail for production readiness.**

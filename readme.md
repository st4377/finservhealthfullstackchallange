# BFHL — Node Hierarchy Explorer
### Bajaj Finserv Health Limited · Full Stack Challenge · Round 1

---

## 🚀 Quick Deploy

### Backend → Render (Free)

1. Push this repo to GitHub
2. Go to [render.com](https://render.com) → New Web Service
3. Connect your GitHub repo, set **Root Directory** to `backend`
4. Build command: `npm install`
5. Start command: `npm start`
6. Copy your URL e.g. `https://bfhl-api.onrender.com`

### Frontend → Netlify (Free)

1. Go to [netlify.com](https://netlify.com) → New Site → Deploy manually
2. Drag & drop the `frontend/` folder
3. Open the deployed site, enter your Render API URL in the "API URL" field

---

## ⚙️ Local Development

```bash
# Backend
cd backend
npm install
npm start       # runs on http://localhost:3001

# Frontend — just open in browser
open frontend/index.html
```

---

## 📡 API

**POST /bfhl**

```json
{
  "data": ["A->B", "A->C", "B->D", "X->Y", "Y->Z", "Z->X"]
}
```

**Response** includes:
- `user_id`, `email_id`, `college_roll_number`
- `hierarchies` — array of tree/cycle objects
- `invalid_entries` — malformed inputs
- `duplicate_edges` — repeated edges
- `summary` — total_trees, total_cycles, largest_tree_root

---

## 📁 Project Structure

```
bfhl/
├── backend/
│   ├── index.js         ← Express API (POST /bfhl)
│   ├── package.json
│   └── render.yaml      ← Render deployment config
└── frontend/
    └── index.html       ← Single-page UI
```

---

## ✏️ Before Submitting

Update these 3 lines in `backend/index.js`:

```js
const USER_ID = "yourname_ddmmyyyy";       // e.g. "johndoe_17091999"
const EMAIL_ID = "you@srmist.edu.in";      // your college email
const COLLEGE_ROLL = "RA2111003010001";    // your roll number
```

---

> Built for BFHL Full Stack Engineering Challenge — Round 1
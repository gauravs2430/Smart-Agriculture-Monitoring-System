# 🌾 Smart Agriculture Monitoring & Decision Support System

> A full-stack web application that simulates an IoT-based soil monitoring environment, providing real-time data visualization and AI-assisted crop recommendations for Indian farmers and agronomists.

---

## 📋 Table of Contents
- [What is this project?](#-what-is-this-project)
- [For Users](#-for-users--farmers--researchers)
- [For Developers](#-for-developers)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [API Reference](#-api-reference)
- [Installation & Setup](#-installation--setup)

---

## 🌿 What is this project?

The **Smart Agriculture Monitoring & Decision Support System** is a full-stack web application that bridges the gap between IoT sensor data and actionable farming decisions. Instead of relying on guesswork, farmers and agricultural researchers can:

1. **Select their Indian state** — the system auto-loads the regional soil profile (pH, NPK baselines, avg. temperature, moisture, humidity) for all **36 Indian States & Union Territories**.
2. **Input or simulate sensor readings** — either log real sensor data or use the built-in simulator to test different scenarios.
3. **Get instant, scientific recommendations** — the rule-based Decision Engine compares live data against thresholds for **20+ major crops** and tells you exactly what action to take.

---

## 👨‍🌾 For Users — Farmers & Researchers

### How to Use the App

| Step | Action | What Happens |
|------|--------|--------------|
| 1 | Open the app → **Select your State** | Regional soil baseline (pH, NPK, Temp, Humidity) is loaded |
| 2 | Pick your **Crop** from the dropdown | System loads crop-specific thresholds (e.g., Rice needs 70% moisture) |
| 3 | View the **Live Dashboard** | Charts show real-time Moisture, pH, Temperature, Humidity, and NPK levels |
| 4 | Use the **Simulator** to tweak values | Adjust moisture to 10%, click "Simulate Reading" |
| 5 | Read the **Decision Panel** | Get exact advice: *"Irrigation Required"*, *"Add Nitrogen Fertilizer"*, or *"All Good ✅"* |

### Key Features at a Glance
- 🌍 **Regional Intelligence** — Covers all 28 states + 8 UTs with pre-researched soil data
- 🧠 **Smart Recommendations** — Tells you *what to do*, not just *what the data is*
- 📊 **Live Charts** — Visual trend tracking for all soil parameters
- 🧪 **Scenario Simulator** — Test "what-if" conditions without physical hardware
- 💡 **Crop-Specific Advice** — Supports Rice, Wheat, Cotton, Sugarcane, Coffee, Tea, Soybean, Potato & more

---

## 👨‍💻 For Developers

### Architecture Overview

```
┌───────────────────────────────┐      ┌─────────────────────────────────────┐
│        React Frontend         │ HTTP │         Express.js Backend          │
│  (Vite + Tailwind + Chart.js) │◄────►│  (Node.js + Mongoose + JWT-ready)   │
└───────────────────────────────┘      └─────────────────┬───────────────────┘
                                                         │
                                              ┌──────────▼──────────┐
                                              │     MongoDB Atlas    │
                                              │  StateProfile Model  │
                                              │  CropRule Model      │
                                              │  Reading Model       │
                                              └─────────────────────┘
```

### Core Components

#### Backend — `/server`

| File | Purpose |
|------|---------|
| `index.js` | Express app entry point, CORS, middleware, route mounting |
| `routes/dataRoutes.js` | `/api/data/states` — serves StateProfile data from DB |
| `routes/readingRoutes.js` | `/api/readings` — CRUD for sensor logs |
| `utils/decisionEngine.js` | 🧠 Core logic — compares sensor data vs crop rules, returns recommendations |
| `models/StateProfile.js` | Mongoose schema for 36 Indian States (soil type, avg temp, NPK, pH baselines) |
| `models/CropRule.js` | Mongoose schema for 20+ crops (min/max pH, temp, moisture thresholds, fertilizers) |
| `models/Reading.js` | Mongoose schema for individual sensor readings (timestamp, NPK, moisture, crop, state) |
| `seedData.js` | One-time script to seed DB with all State and Crop data |

#### Frontend — `/client/src`

| Component | Purpose |
|-----------|---------|
| `LandingPage.jsx` | Entry page — project intro |
| `RegionSelection.jsx` | State search + API call to fetch regional soil profile |
| `Dashboard.jsx` | Main page — live data charts, sensor display, decision panel |
| `Simulator.jsx` | Panel for manually inputting/randomizing sensor readings |
| `Recommendations.jsx` | Displays output from Decision Engine |

#### Decision Engine Logic (`decisionEngine.js`)

The engine follows a 4-step process:

```
Input → Moisture Check → NPK Check → Output Recommendation
```

1. **Moisture Check**: Compares current moisture vs. crop's `minMoisture`. Adjusts threshold by soil type:
   - Sandy Soil → +5% (drains fast, needs more water)
   - Clay Soil → -5% (retains water, needs less)
2. **NPK Check**: If any nutrient is below **80% of the ideal target**, a fertilizer flag is raised.
3. **Recommendation**:
   - `"Irrigation Required"` — moisture too low
   - `"Add [Nutrient] Fertilizer"` — NPK deficient
   - `"Irrigation + Fertilizer"` — both deficient
   - `"All Parameters Optimal"` — nothing needed

### Database Models (Mongoose)

#### `StateProfile`
```js
{ name, soilType, avgTemp, avgMoisture, avgHumidity, nitrogen, phosphorus, potassium, ph }
// Example: Punjab → Alluvial Soil, avgTemp: 26°C, ph: 7.5
```

#### `CropRule`
```js
{ name, soilTypes[], minTemp, maxTemp, minPh, maxPh, minMoisture, idealNPK, fertilizers[] }
// Example: Rice → minMoisture: 70, idealNPK: { N: 120, P: 60, K: 60 }
```

#### `Reading`
```js
{ timestamp, moisture, ph, temperature, humidity, nitrogen, phosphorus, potassium, cropSelected, stateSelected, source }
```

### API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/data/states` | Get all 36 State Profiles |
| `GET` | `/api/data/crops` | Get all Crop Rules |
| `POST` | `/api/readings` | Submit a new sensor reading + triggers Decision Engine |
| `GET` | `/api/readings` | Get historical readings |
| `GET` | `/api/stats` | Get aggregated stats for dashboard analytics |

---

## 🛠 Tech Stack

| Layer | Technology | Why |
|-------|-----------|-----|
| **Frontend UI** | React.js (Vite) | Component-based, fast dev experience |
| **Styling** | Tailwind CSS | Utility-first, rapid UI development |
| **Charts** | Chart.js | Lightweight, flexible data visualization |
| **Icons** | Lucide React | Clean, consistent icon set |
| **Backend** | Node.js + Express.js | Lightweight REST API server |
| **Database** | MongoDB + Mongoose | Schema-flexible, great for sensor data |
| **Dev Tools** | Nodemon, dotenv | Hot reload, env config |

---

## 📁 Project Structure

```
Crop soil Project/
├── client/                  # React Frontend
│   ├── src/
│   │   ├── pages/           # LandingPage, RegionSelection, Dashboard
│   │   ├── components/      # Reusable UI components
│   │   └── App.jsx          # Router setup
│   └── package.json
│
├── server/                  # Node.js Backend
│   ├── models/              # Mongoose schemas (StateProfile, CropRule, Reading)
│   ├── routes/              # Express route handlers
│   ├── utils/
│   │   └── decisionEngine.js # Core recommendation logic
│   ├── seedData.js          # DB seeder script
│   ├── index.js             # Server entry point
│   └── package.json
│
└── README.md
```

---

## ⚙️ Installation & Setup

### Prerequisites
- **Node.js** v14+
- **MongoDB** (local or Atlas)

### 1. Clone the Repository
```bash
git clone <repository-url>
cd "Crop soil Project"
```

### 2. Backend Setup
```bash
cd server
npm install
```

Create a `.env` file in `/server`:
```env
PORT=5001
MONGO_URI=mongodb://localhost:27017/crop_monitoring
```

Seed the database (run once):
```bash
node seedData.js
```

Start the server:
```bash
npx nodemon index.js
# Server runs on http://localhost:5001
```

### 3. Frontend Setup
```bash
cd ../client
npm install
npm run dev
# Client runs on http://localhost:5173
```

---

## 💼 Resume Summary

> **Smart Agriculture Monitoring & Decision Support System** — Built a full-stack IoT simulation web app using **React.js**, **Node.js/Express.js**, and **MongoDB**. Engineered a rule-based Decision Engine that processes real-time soil sensor data (Moisture, pH, NPK, Temperature, Humidity) against scientific crop thresholds for **20+ crops** and provides instant irrigation/fertilization recommendations. Integrated a **Regional Intelligence Engine** pre-loaded with soil profiles for all **36 Indian States & UTs**, enabling hyper-local, context-aware advice. Implemented data visualization using **Chart.js** and a built-in sensor simulator for scenario testing.

---

*Built with ❤️ for smarter, data-driven agriculture 🌱*

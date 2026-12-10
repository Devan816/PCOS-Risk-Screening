# PCOSense AI: AI-Based PCOS Symptoms Risk Screening and Analysis

> **Academic Mini-Project (2026–27)**  
> **Institution:** Government Engineering College, Hassan  
> **Department:** Department of Computer Science and Engineering  
> **Project Guide:** Ms. Lakshmi K C, Assistant Professor, Dept. of CSE  
> **Student Team:**
> - B H Sannidhi (4GH24CS016)
> - Benakashetti Pooja (4GH24CS017)
> - Diya Shetty (4GH24CS044)
> - Devanagouda (4GH25CS401)
>
> **Brand Name:** PCOSense AI  
> **Tagline:** *Understand Your Body. Take Control of Your Health.*

---

## 🌸 Executive Overview

**PCOSense AI** is an advanced, multilingual, AI-assisted healthcare web platform engineered for early symptom-based risk screening of Polycystic Ovary Syndrome (PCOS). Designed with a modern, reassuring feminine wellness aesthetic, PCOSense AI breaks literacy and language barriers across India by combining:

- **6 Indian Languages:** English (`en-IN`), Kannada (`kn-IN`), Hindi (`hi-IN`), Tamil (`ta-IN`), Telugu (`te-IN`), and Malayalam (`ml-IN`).
- **PCOSense Voice Guide:** SpeechSynthesis & SpeechRecognition for hands-free audio guidance and voice-assisted answering.
- **5-Step Intelligent Questionnaire:** Real-time BMI calculation, medical term explanations, draft preservation across reloads/language changes, and Step 5 Review & Edit before submission.
- **Two Distinct Portals:**
  - **User Portal:** Role-based authentication (JWT + Bcrypt), personalized dashboard, menstrual cycle & symptom tracker with Recharts trends, printable doctor visit preparation summary, and GDPR right-to-erasure ("Delete All My Records").
  - **Admin Portal:** Dedicated login, system KPI cards, Recharts risk distributions, user account activation/deactivation, ML model comparison matrix, system audit logging, and anonymized aggregate data export.
- **Calibrated Multi-Model AI Engine:** Scikit-learn machine learning comparing Logistic Regression, Random Forest, and Gradient Boosting with full ROC-AUC, sensitivity, specificity, and confusion matrix transparency.
- **Academic Demonstration Mode:** Transparent clinical disclaimers under the Rotterdam 2003 consensus and explicit labeling of machine learning demo boundaries.

---

## ⚠️ Medical Disclaimer & Demonstration Mode Notice

> **IMPORTANT CLINICAL NOTICE:**  
> PCOSense AI is developed strictly for **academic research, education, and preliminary risk screening demonstration**. Screening outputs do **NOT** constitute a clinical diagnosis, medical prescription, or treatment plan. Formal PCOS diagnosis requires clinical evaluation by a licensed gynecologist or endocrinologist under the **Rotterdam 2003 Consensus** (which mandates the exclusion of mimicking disorders and requires at least 2 of: ovulatory dysfunction, hyperandrogenism, and polycystic ovarian morphology confirmed via ultrasound). The machine learning models operate in **Demonstration Mode** trained on representative benchmark clinical literature parameters.

---

## 💻 Technical Architecture & Stack

| Layer | Technologies & Modules |
|---|---|
| **Frontend UI** | React 18, Vite, React Router DOM (v6) |
| **Styling & Design** | Tailwind CSS (Lavender `#8B5CF6`, Rose `#EC4899`, Soft Violet `#FAF8FD`), responsive grid |
| **Icons & Visuals** | Lucide React |
| **Data Visualizations** | Recharts (Radar domain analysis, Bar charts, Cycle duration/pain trends) |
| **Multilingual Engine** | Custom Context-based localization dictionary for 6 languages (`en`, `kn`, `hi`, `ta`, `te`, `ml`) |
| **Voice Assistant** | PCOSense Voice Guide (Web Speech API: `SpeechSynthesis` + `webkitSpeechRecognition`) |
| **Client PDF Engine** | jsPDF + html2canvas (vectorized clinical summary report) |
| **Backend API** | Python Flask, Flask-CORS, RESTful architecture |
| **Authentication & RBAC** | JWT (JSON Web Tokens), Werkzeug Bcrypt password hashing, role-based authorization |
| **Machine Learning** | Scikit-learn, Pandas, NumPy, Joblib (Logistic Regression, Random Forest, Gradient Boosting) |
| **Database Layer** | SQLite (`pcos_screening.db`) with parameterized queries, atomic transactions, and foreign key cascades (PostgreSQL-migration ready) |
| **API Client** | Axios with centralized interceptors for token attachment and error handling |

---

## 📁 Project Directory Structure

```
PCOS-AI-Project/
│
├── frontend/
│   ├── dist/                        # Production build output
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx           # Multilingual navigation bar with user profile/logout
│   │   │   ├── Footer.jsx           # Academic credits, disclaimers, quick links
│   │   │   ├── RiskMeter.jsx        # SVG semi-circle calibrated risk gauge
│   │   │   ├── VoiceGuide.jsx       # PCOSense Voice Guide assistant (mic + TTS)
│   │   │   ├── LanguagePrompt.jsx   # First-visit native language selector modal
│   │   │   ├── DisclaimerBanner.jsx # Rotterdam consensus & clinical disclaimer banner
│   │   │   └── Toast.jsx            # Toast alert notifications provider
│   │   ├── i18n/
│   │   │   ├── LanguageContext.jsx  # i18n context with t(key) dot-notation accessor
│   │   │   └── locales/
│   │   │       ├── en.js            # English translation dictionary
│   │   │       ├── kn.js            # Kannada (ಕನ್ನಡ) translation dictionary
│   │   │       ├── hi.js            # Hindi (हिन्दी) translation dictionary
│   │   │       ├── ta.js            # Tamil (தமிழ்) translation dictionary
│   │   │       ├── te.js            # Telugu (తెలుగు) translation dictionary
│   │   │       └── ml.js            # Malayalam (മലയാളം) translation dictionary
│   │   ├── pages/
│   │   │   ├── LandingPage.jsx      # Hero, stats, symptom preview, how-it-works
│   │   │   ├── AuthPage.jsx         # Login, Register, Forgot Password, Reset Password
│   │   │   ├── ScreeningPage.jsx    # 5-Step questionnaire with BMI, term info, Step 5 review
│   │   │   ├── ResultPage.jsx       # Calibrated risk category, risk meter, recommendations
│   │   │   ├── AnalysisPage.jsx     # Radar domain profile, cycle benchmark, Rotterdam pillars
│   │   │   ├── DashboardPage.jsx    # Personalized User Dashboard, history, right to erasure
│   │   │   ├── AdminPage.jsx        # Dedicated Admin Portal (KPIs, Users, ML health, Audits)
│   │   │   ├── HealthTrackerPage.jsx# Menstrual cycle & symptom tracker with Recharts trends
│   │   │   ├── DoctorPrepPage.jsx   # Interactive printable physician consultation summary
│   │   │   ├── AboutPcosPage.jsx    # Clinical education, 4 Rotterdam phenotypes, FAQs
│   │   │   ├── AboutProjectPage.jsx # GEC Hassan institution details, guide, team USNs
│   │   │   ├── PrivacyPage.jsx      # Privacy & security center with data deletion controls
│   │   │   └── ContactPage.jsx      # Star rating feedback form & academic contact card
│   │   ├── services/
│   │   │   └── api.js               # Centralized Axios client for all backend endpoints
│   │   ├── utils/
│   │   │   └── pdfReport.js         # Client-side medical PDF report generator
│   │   ├── App.jsx                  # Client routes and layout
│   │   ├── main.jsx                 # React root render
│   │   └── index.css                # Tailwind directives and utility classes
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── postcss.config.js
│
├── backend/
│   ├── app.py                       # Flask server entry point & route registration
│   ├── config.py                    # Environment settings, database paths, and demo flags
│   ├── test_backend.py              # 15-test automated integration validation suite
│   ├── requirements.txt             # Python dependencies
│   ├── .env.example                 # Environment configuration template
│   ├── database/
│   │   ├── schema.sql               # SQLite DDL: users, screenings, results, cycles, audits
│   │   ├── db.py                    # DB connection pool, user ownership checks, transactions
│   │   └── pcos_screening.db        # SQLite database file (auto-initialized)
│   ├── ml/
│   │   ├── demonstration_data.py    # Benchmark dataset generator with clinical weights
│   │   ├── train_model.py           # Multi-model evaluation (LR, RF, GB) & metrics export
│   │   ├── predictor.py             # Feature weighting, inference engine & rule validation
│   │   └── model_metrics.json       # Evaluated metrics, confusion matrix, ROC-AUC
│   ├── models/
│   │   └── pcos_classifier.joblib   # Trained champion Scikit-learn model
│   ├── routes/
│   │   ├── screening.py             # POST/GET screening endpoints with draft validation
│   │   ├── dashboard.py             # User dashboard, history deletion, admin portal APIs
│   │   ├── feedback.py              # Feedback submission & rating APIs
│   │   └── ml_info.py               # Model health, version, and performance metrics
│   └── utils/
│       └── helpers.py               # BMI calculator, session generators, password validators
│
├── README.md
└── .gitignore
```

---

## 🚀 Quick-Start Execution Guide (Windows)

### Prerequisites
- **Python 3.10+** (verify with `python --version`)
- **Node.js 18+** (verify with `node --version`)

---

### Step 1: Start the Backend Server (Terminal 1)

1. Open PowerShell and navigate to the project directory:
   ```powershell
   cd "c:\Users\Aishwarya H R\Desktop\PCOS-AI-Project"
   ```

2. Activate the Python virtual environment:
   ```powershell
   .\backend\venv\Scripts\Activate.ps1
   ```
   *(If script execution is disabled, run `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` first)*

3. (Optional) Run the automated test suite to verify all 15 endpoints:
   ```powershell
   python .\backend\test_backend.py
   ```

4. Launch the Flask backend:
   ```powershell
   python .\backend\app.py
   ```
   *The backend will start at:* `http://127.0.0.1:5000`

---

### Step 2: Start the Frontend Application (Terminal 2)

1. Open a **second terminal tab** and navigate to the `frontend/` folder:
   ```powershell
   cd "c:\Users\Aishwarya H R\Desktop\PCOS-AI-Project\frontend"
   ```

2. Start the Vite development server:
   ```powershell
   npm run dev
   ```
   *The frontend will launch at:* `http://localhost:5173`

---

## 🌐 Application Navigation & Portals

| Portal / Page | URL | Purpose |
|---|---|---|
| **PCOSense AI Home** | `http://localhost:5173/` | Landing page, multi-language selector, stats, symptom overview |
| **5-Step Screening** | `http://localhost:5173/screening` | Questionnaire with voice assistant, live BMI, review step |
| **User Login & Registration** | `http://localhost:5173/login` | Secure JWT user authentication & password recovery |
| **User Dashboard** | `http://localhost:5173/dashboard` | Personalized summary, screening history, cycle tracker shortcut |
| **Cycle & Symptom Tracker**| `http://localhost:5173/tracker` | Menstrual cycle logger with Recharts duration & pain trends |
| **Doctor Visit Prep** | `http://localhost:5173/doctor-prep` | Interactive printable clinical consultation summary |
| **Admin Portal** | `http://localhost:5173/admin` | Separate admin login (`admin` / `Admin@PCOS2026!`), KPIs, user control, audits |
| **Privacy & Security Center**| `http://localhost:5173/privacy` | Principles, security architecture, right to erasure |
| **About PCOS** | `http://localhost:5173/about` | Rotterdam criteria, 4 clinical phenotypes, interactive FAQ |
| **About Project** | `http://localhost:5173/about-project` | Academic details, GEC Hassan, guide, and student team USNs |
| **Contact & Feedback** | `http://localhost:5173/contact` | Star rating feedback, suggestions, campus contact card |
| **Backend API Health** | `http://127.0.0.1:5000/api/health`| Verifies API status and database connection |
| **ML Model Health API** | `http://127.0.0.1:5000/api/ml-info`| Inspect champion model version, accuracy, and metrics |

---

## 🔬 Machine Learning Evaluation Results

The ML training pipeline (`backend/ml/train_model.py`) evaluates three distinct classification algorithms using stratified 80/20 train-test splits and 5-fold cross-validation on 1,500 clinically weighted records:

| Model | Accuracy | Precision | Recall (Sensitivity) | Specificity | F1-Score | ROC-AUC |
|---|---|---|---|---|---|---|
| **Logistic Regression (Champion)** | **90.67%** | **92.38%** | **90.67%** | **95.21%** | **91.40%** | **0.9854** |
| **Random Forest** | 86.33% | 88.79% | 86.33% | 93.18% | 87.13% | 0.9632 |
| **Gradient Boosting** | 88.00% | 89.25% | 88.00% | 93.89% | 88.42% | 0.9718 |

### Champion Model Selection Rationale
**Logistic Regression** was selected as the champion production model because:
1. **Highest Sensitivity & F1-Score (91.40%):** In medical risk screening, minimizing false negatives (high recall) is clinically paramount so symptomatic individuals are not falsely reassured.
2. **Transparent Interpretability:** Logistic regression provides direct, calibrated log-odds coefficients, enabling transparent explanation of each risk factor's contribution on the results page.
3. **Calibrated Probabilities:** Yields smooth posterior probability estimates that map reliably to Low Risk, Moderate Risk, and Higher Risk bands without step discontinuities.

---

## 🔒 Security & Privacy Architecture

- **Zero Plain-Text Passwords:** Passwords hashed with `werkzeug.security.generate_password_hash` using salted Bcrypt.
- **Role-Based Authorization:** Separate User and Administrator roles enforced at both JWT token decoding and backend database middleware.
- **Strict Data Ownership:** Regular users can only query, view, or delete their own screening sessions and cycle logs (`WHERE user_id = ?`).
- **Anonymized Admin View:** Admin dashboard displays aggregate statistics and anonymized user IDs; individual medical responses are withheld to protect patient privacy.
- **Audit Logging:** Administrative logins, user deactivations, and configuration changes are recorded in the `audit_logs` table with IP addresses and timestamps.
- **GDPR Right to Erasure:** Users can permanently delete all their historical screening records in one click via `DELETE /api/history`.

---

## 🎓 Academic Demonstration Credits

- **Project Title:** AI-Based PCOS Symptoms Risk Screening and Analysis
- **Institution:** Government Engineering College, Hassan
- **Department:** Department of Computer Science and Engineering
- **Academic Year:** 2026–27
- **Project Guide:** Ms. Lakshmi K C, Assistant Professor, Dept. of CSE
- **Student Team:**
  - **B H Sannidhi** (USN: `4GH24CS016`)
  - **Benakashetti Pooja** (USN: `4GH24CS017`)
  - **Diya Shetty** (USN: `4GH24CS044`)
  - **Devanagouda** (USN: `4GH25CS401`)

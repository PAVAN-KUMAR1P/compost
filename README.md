# CompostQA — Compost Quality Analysis System

## Overview
CompostQA is a full-stack application that analyzes compost samples using a trained Random Forest regression model and provides plant suitability guidance, improvement actions, and overall recommendations.

This repository contains a Flask backend that:
- Loads `dtl.csv` (compost parameter dataset) and `plant.csv` (plant suitability thresholds).
- Trains a Random Forest model on startup.
- Exposes REST API endpoints to analyze compost samples and check server health.

Files of interest:
- [backend/app.py](backend/app.py#L1) — Flask app, model training, analysis system, and API endpoints.
- [backend/requirements.txt](backend/requirements.txt#L1) — Python dependencies.
- `dtl.csv`, `plant.csv` — datasets used at runtime (loaded by `app.py`).

## Features
- Predicts a compost quality `Score` (0–100).
- Classifies maturity stage (Initial, Active, Stabilization, Mature).
- Estimates days to maturity.
- Provides parameter-specific improvement actions (temperature, moisture, pH, C/N, GI, EC, etc.).
- Analyzes plant suitability (Suitable, Conditional, Not suitable) with species-specific suggestions.

## Quickstart (Backend)
Prerequisites: Python 3.10+ recommended, pip.

1. Create and activate a virtual environment (Windows example):

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

2. Install dependencies:

```powershell
pip install -r backend/requirements.txt
```

3. Place `dtl.csv` and `plant.csv` in the same folder as `backend/app.py` (they are already present in this repo's root backend folder).

4. Run the server:

```powershell
python backend/app.py
```

Note: On startup the server will load datasets and train the Random Forest model — this may take some seconds depending on your CPU.

Server defaults to http://localhost:5000

## API
Base URL: `http://<host>:5000`

- GET `/api/health`
  - Returns a JSON health object with model performance metrics, number of plants loaded, and training sample count.

- POST `/api/analyze`
  - Accepts JSON body with the following required fields (features used by the model):

```
Temperature, MC(%), pH, C/N Ratio, Ammonia(mg/kg), Nitrate(mg/kg), TN(%), TOC(%), EC(ms/cm), OM(%), T Value, GI(%)
```

  - Example payload (JSON):

```json
{
  "Temperature": 35.2,
  "MC(%)": 55.0,
  "pH": 7.2,
  "C/N Ratio": 22.5,
  "Ammonia(mg/kg)": 5.1,
  "Nitrate(mg/kg)": 12.3,
  "TN(%)": 1.8,
  "TOC(%)": 20.5,
  "EC(ms/cm)": 1.2,
  "OM(%)": 45.0,
  "T Value": 0.0,
  "GI(%)": 88
}
```

  - Example `curl` call:

```bash
curl -X POST http://localhost:5000/api/analyze \
  -H "Content-Type: application/json" \
  -d '@sample_payload.json'
```

  - Successful response: JSON object containing `Compost_Quality_Assessment` and `Plant_Usability_Guide`.

## Implementation notes
- The model is trained on `dtl.csv` at server start using `StandardScaler` + `RandomForestRegressor`.
- The analysis logic is encapsulated in the `CompostAnalysisSystem` class inside `backend/app.py`.
- If you want to avoid retraining on each start, persist the trained model (e.g., with `joblib`) and load it instead.

## Next steps / Suggestions
- Add unit tests for the analysis methods.
- Add a persisted model artifact and a CLI to retrain separately.
- Document frontend integration examples (how to post to `/api/analyze`).

---

If you want, I can also:
- Generate a small `sample_payload.json` file in the repo.
- Add a `backend/README.md` near `backend/app.py` with the same content.
- Create docs for the frontend integration.

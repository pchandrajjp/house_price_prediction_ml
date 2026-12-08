# House Price Prediction Web Application (MERN + TypeScript + MongoDB + Python ML)

This project implements your House Price Prediction notebook as a full web application using:

- React.js + TypeScript frontend
- Node.js + Express + TypeScript backend
- MongoDB (`mongodb://localhost:27017/aiagent`)
- Python ML service (scikit-learn) for training + inference

## Structure

- `client/` → React TypeScript app
- `server/` → Node/Express API + MongoDB persistence
- `ml-service/` → Python scripts that train and predict

## Features

- Upload training CSV and train model from browser
- Single house price prediction (dynamic fields)
- Batch CSV predictions
- Store prediction + training history in MongoDB

## ML Logic (matched to your notebook)

- Drop duplicates
- Drop `Id` column if present
- Impute `SalePrice` mean if missing
- Fill remaining nulls with `0`
- Remove `LotArea` outliers using IQR bounds
- One-hot encode categorical columns
- Scale with MinMaxScaler
- Train LinearRegression

## Prerequisites

- Node.js 20+
- Python 3.10+
- MongoDB running locally

## Install

### 1) ML service dependencies

```bash
cd ml-service
pip install -r requirements.txt
```

### 2) Backend dependencies

```bash
cd ../server
npm install
```

### 3) Frontend dependencies

```bash
cd ../client
npm install
```

## Run

Open 3 terminals:

### Terminal A: Backend API

```bash
cd webapp/server
npm run dev
```

### Terminal B: Frontend

```bash
cd webapp/client
npm run dev
```

### Terminal C: MongoDB

Run your local MongoDB service so `mongodb://localhost:27017/aiagent` is available.

## API Endpoints

- `GET /api/health`
- `POST /api/ml/train` (`multipart/form-data`, file key: `dataset`)
- `POST /api/ml/predict` (JSON: `{ "input": { ... } }`)
- `POST /api/ml/predict-batch` (`multipart/form-data`, file key: `dataset`)
- `GET /api/ml/history`

## Notes

- Train once before prediction.
- Training CSV must include `SalePrice`.
- Batch CSV should include feature columns and exclude `SalePrice`.

"""
CRIMEVERSE AI - Machine Learning Integration Service
Modular service for loading and executing trained ML models:
1. Financial Transaction Fraud Detection (Random Forest & Temporal Random Forest)
2. Crime Rate Clustering (KMeans & RobustScaler)
"""

import os
import json
import logging
from typing import Dict, List, Any, Optional, Tuple
from datetime import datetime
import joblib
import numpy as np
import pandas as pd

logger = logging.getLogger("crimeverse.ml")
logging.basicConfig(level=logging.INFO)

BACKEND_DIR = os.path.dirname(os.path.abspath(__file__))

# Model filenames
CRIME_KMEANS_FILE = os.path.join(BACKEND_DIR, "crime_kmeans_improved.pkl")
CRIME_SCALER_FILE = os.path.join(BACKEND_DIR, "crime_robust_scaler.pkl")
CRIME_METADATA_FILE = os.path.join(BACKEND_DIR, "model_metadata.json")
CRIME_CLUSTER_CSV = os.path.join(BACKEND_DIR, "improved_cluster_results.csv")

FRAUD_RF_FILE = os.path.join(BACKEND_DIR, "random_forest_model.pkl")
FRAUD_TEMPORAL_RF_FILE = os.path.join(BACKEND_DIR, "temporal_random_forest_model.pkl")
FRAUD_FEATURE_META_FILE = os.path.join(BACKEND_DIR, "feature_metadata.json")
FRAUD_MODEL_INFO_FILE = os.path.join(BACKEND_DIR, "model_info.json")

class MLService:
    def __init__(self):
        self.crime_kmeans = None
        self.crime_scaler = None
        self.crime_metadata = {}
        self.crime_cluster_data = []

        self.fraud_rf = None
        self.fraud_temporal_rf = None
        self.fraud_feature_meta = {}
        self.fraud_model_info = {}

        self.status = {
            "crime_kmeans": False,
            "crime_scaler": False,
            "fraud_rf": False,
            "fraud_temporal_rf": False,
        }
        self.load_models()

    def load_models(self):
        """Safely load trained model artifacts and metadata with error handling."""
        # 1. Crime Metadata
        if os.path.exists(CRIME_METADATA_FILE):
            try:
                with open(CRIME_METADATA_FILE, "r") as f:
                    self.crime_metadata = json.load(f)
            except Exception as e:
                logger.error(f"Failed to load crime metadata: {e}")

        # 2. Crime Cluster Results CSV
        if os.path.exists(CRIME_CLUSTER_CSV):
            try:
                df = pd.read_csv(CRIME_CLUSTER_CSV)
                self.crime_cluster_data = df.to_dict(orient="records")
            except Exception as e:
                logger.error(f"Failed to load crime cluster CSV: {e}")

        # 3. Crime KMeans and Scaler
        if os.path.exists(CRIME_KMEANS_FILE):
            try:
                self.crime_kmeans = joblib.load(CRIME_KMEANS_FILE)
                self.status["crime_kmeans"] = True
                logger.info("Successfully loaded crime_kmeans_improved.pkl")
            except Exception as e:
                logger.error(f"Error loading crime kmeans: {e}")

        if os.path.exists(CRIME_SCALER_FILE):
            try:
                self.crime_scaler = joblib.load(CRIME_SCALER_FILE)
                self.status["crime_scaler"] = True
                logger.info("Successfully loaded crime_robust_scaler.pkl")
            except Exception as e:
                logger.error(f"Error loading crime scaler: {e}")

        # 4. Fraud Metadata
        if os.path.exists(FRAUD_FEATURE_META_FILE):
            try:
                with open(FRAUD_FEATURE_META_FILE, "r") as f:
                    self.fraud_feature_meta = json.load(f)
            except Exception as e:
                logger.error(f"Failed to load fraud feature metadata: {e}")

        if os.path.exists(FRAUD_MODEL_INFO_FILE):
            try:
                with open(FRAUD_MODEL_INFO_FILE, "r") as f:
                    self.fraud_model_info = json.load(f)
            except Exception as e:
                logger.error(f"Failed to load fraud model info: {e}")

        # 5. Fraud Random Forest Models
        if os.path.exists(FRAUD_RF_FILE):
            try:
                self.fraud_rf = joblib.load(FRAUD_RF_FILE)
                self.status["fraud_rf"] = True
                logger.info("Successfully loaded random_forest_model.pkl")
            except Exception as e:
                logger.error(f"Error loading fraud random forest: {e}")

        if os.path.exists(FRAUD_TEMPORAL_RF_FILE):
            try:
                self.fraud_temporal_rf = joblib.load(FRAUD_TEMPORAL_RF_FILE)
                self.status["fraud_temporal_rf"] = True
                logger.info("Successfully loaded temporal_random_forest_model.pkl")
            except Exception as e:
                logger.error(f"Error loading temporal random forest: {e}")

    def get_status(self) -> Dict[str, Any]:
        """Return loading status and summary of all models."""
        return {
            "status": "ready" if all(self.status.values()) else "partial",
            "models": {
                "crime_kmeans": {
                    "loaded": self.status["crime_kmeans"],
                    "n_clusters": getattr(self.crime_kmeans, "n_clusters", None) if self.crime_kmeans else None,
                    "metadata": self.crime_metadata,
                },
                "crime_scaler": {
                    "loaded": self.status["crime_scaler"],
                    "type": "RobustScaler" if self.status["crime_scaler"] else None,
                },
                "fraud_random_forest": {
                    "loaded": self.status["fraud_rf"],
                    "trees": self.fraud_model_info.get("random_forest", {}).get("trees", 50),
                    "threshold": self.fraud_feature_meta.get("random_forest_threshold", 0.5),
                },
                "fraud_temporal_random_forest": {
                    "loaded": self.status["fraud_temporal_rf"],
                    "trees": self.fraud_model_info.get("temporal_random_forest", {}).get("trees", 50),
                    "threshold": self.fraud_feature_meta.get("temporal_random_forest_threshold", 0.5),
                    "disclaimer": "Trained using time-based split of synthetic PaySim data; not proof of real-world banking fraud.",
                },
            },
            "timestamp": datetime.utcnow().isoformat(),
        }

    # -------------------------------------------------------------------------
    # FRAUD PREDICTION LOGIC
    # -------------------------------------------------------------------------
    def prepare_fraud_features(self, item: Dict[str, Any], feature_list: List[str]) -> Tuple[np.ndarray, Dict[str, Any]]:
        """
        Validate and preprocess raw transaction data into exact 15 model features:
        ['step', 'amount', 'oldbalanceOrg', 'newbalanceOrig', 'oldbalanceDest',
         'newbalanceDest', 'balance_orig_error', 'balance_dest_error',
         'orig_balance_zero', 'dest_balance_zero', 'type_CASH_IN', 'type_CASH_OUT',
         'type_DEBIT', 'type_PAYMENT', 'type_TRANSFER']
        """
        step = float(item.get("step", 1))
        amount = float(item.get("amount", 0.0))
        old_orig = float(item.get("oldbalanceOrg", item.get("oldbalance_org", 0.0)))

        # Balance after transaction:
        # If newbalanceOrig is provided, use it; otherwise estimate retrospective value
        if "newbalanceOrig" in item and item["newbalanceOrig"] is not None:
            new_orig = float(item["newbalanceOrig"])
            has_post_info = True
        elif "newbalance_orig" in item and item["newbalance_orig"] is not None:
            new_orig = float(item["newbalance_orig"])
            has_post_info = True
        else:
            new_orig = max(0.0, old_orig - amount)
            has_post_info = False

        old_dest = float(item.get("oldbalanceDest", item.get("oldbalance_dest", 0.0)))
        if "newbalanceDest" in item and item["newbalanceDest"] is not None:
            new_dest = float(item["newbalanceDest"])
        elif "newbalance_dest" in item and item["newbalance_dest"] is not None:
            new_dest = float(item["newbalance_dest"])
        else:
            new_dest = old_dest + amount

        # Derived error features according to PaySim standard model formulation
        balance_orig_error = float(item.get("balance_orig_error", (old_orig - amount) - new_orig))
        balance_dest_error = float(item.get("balance_dest_error", (old_dest + amount) - new_dest))

        orig_zero = 1 if old_orig == 0.0 else 0
        dest_zero = 1 if old_dest == 0.0 else 0

        raw_type = str(item.get("type", "TRANSFER")).upper().strip()
        type_cash_in = 1 if raw_type in ["CASH_IN", "CASH-IN"] else 0
        type_cash_out = 1 if raw_type in ["CASH_OUT", "CASH-OUT"] else 0
        type_debit = 1 if raw_type == "DEBIT" else 0
        type_payment = 1 if raw_type == "PAYMENT" else 0
        type_transfer = 1 if raw_type == "TRANSFER" else 0

        feature_map = {
            "step": step,
            "amount": amount,
            "oldbalanceOrg": old_orig,
            "newbalanceOrig": new_orig,
            "oldbalanceDest": old_dest,
            "newbalanceDest": new_dest,
            "balance_orig_error": balance_orig_error,
            "balance_dest_error": balance_dest_error,
            "orig_balance_zero": orig_zero,
            "dest_balance_zero": dest_zero,
            "type_CASH_IN": type_cash_in,
            "type_CASH_OUT": type_cash_out,
            "type_DEBIT": type_debit,
            "type_PAYMENT": type_payment,
            "type_TRANSFER": type_transfer,
        }

        # Ensure exact ordering according to feature_list
        row = [feature_map[feat] for feat in feature_list]
        features_dict = {f: feature_map[f] for f in feature_list}
        features_dict["_has_post_info"] = has_post_info
        return np.array(row, dtype=np.float64), features_dict

    def predict_fraud(
        self,
        transaction: Dict[str, Any],
        model_name: str = "random_forest",
        threshold: Optional[float] = None
    ) -> Dict[str, Any]:
        """Run single transaction fraud detection."""
        use_temporal = "temporal" in model_name.lower()
        model = self.fraud_temporal_rf if use_temporal else self.fraud_rf
        active_model_name = "Temporal Random Forest" if use_temporal else "Random Forest"

        if model is None:
            raise ValueError(f"Model {active_model_name} is not loaded.")

        feature_list = (
            self.fraud_feature_meta.get("temporal_random_forest_features")
            if use_temporal
            else self.fraud_feature_meta.get("random_forest_features")
        )
        if not feature_list:
            feature_list = getattr(model, "feature_names_in_", None)
            if feature_list is not None:
                feature_list = list(feature_list)
            else:
                feature_list = [
                    "step", "amount", "oldbalanceOrg", "newbalanceOrig", "oldbalanceDest",
                    "newbalanceDest", "balance_orig_error", "balance_dest_error",
                    "orig_balance_zero", "dest_balance_zero", "type_CASH_IN", "type_CASH_OUT",
                    "type_DEBIT", "type_PAYMENT", "type_TRANSFER"
                ]

        default_threshold = (
            self.fraud_feature_meta.get("temporal_random_forest_threshold", 0.5)
            if use_temporal
            else self.fraud_feature_meta.get("random_forest_threshold", 0.5)
        )
        effective_threshold = float(threshold) if threshold is not None else float(default_threshold)

        features_vector, features_info = self.prepare_fraud_features(transaction, feature_list)
        # Pass as DataFrame with exact feature names to maintain feature identity and avoid warnings
        X_df = pd.DataFrame([features_vector], columns=feature_list)

        # Model inference via predict_proba
        probabilities = model.predict_proba(X_df)[0]
        # Class 1 is fraud
        fraud_prob = float(probabilities[1]) if len(probabilities) > 1 else float(probabilities[0])
        is_fraud = bool(fraud_prob >= effective_threshold)

        # Risk categorization (never states proof of guilt, but risk level for review)
        if fraud_prob >= 0.75:
            risk_category = "High Risk"
            explanation = f"Flagged with high statistical confidence ({fraud_prob*100:.1f}% probability) exceeding threshold {effective_threshold}."
        elif fraud_prob >= 0.5:
            risk_category = "High Risk"
            explanation = f"Elevated anomaly score ({fraud_prob*100:.1f}% probability) exceeding decision threshold {effective_threshold}."
        elif fraud_prob >= 0.25:
            risk_category = "Medium Risk"
            explanation = f"Moderate anomaly pattern ({fraud_prob*100:.1f}% probability) below primary threshold {effective_threshold}."
        else:
            risk_category = "Low Risk"
            explanation = f"Normal transaction profile ({fraud_prob*100:.1f}% probability)."

        if not features_info.get("_has_post_info", True):
            explanation += " (Estimated using pre-transaction balance)."

        disclaimer = None
        if use_temporal:
            disclaimer = "Trained using time-based split of synthetic PaySim data; not proof of real-world banking fraud."

        return {
            "transaction_id": transaction.get("id", transaction.get("transaction_id", "TX-" + datetime.utcnow().strftime("%Y%m%d%H%M%S"))),
            "model_name": active_model_name,
            "is_fraud": is_fraud,
            "fraud_probability": round(fraud_prob, 4),
            "risk_category": risk_category,
            "threshold": effective_threshold,
            "explanation": explanation,
            "disclaimer": disclaimer,
            "features_used": {k: v for k, v in features_info.items() if not k.startswith("_")},
            "timestamp": datetime.utcnow().isoformat(),
        }

    def predict_fraud_batch(
        self,
        transactions: List[Dict[str, Any]],
        model_name: str = "random_forest",
        threshold: Optional[float] = None
    ) -> Dict[str, Any]:
        """Batch predict transactions for uploaded files or datasets."""
        results = []
        flagged_count = 0
        total = len(transactions)

        for tx in transactions:
            pred = self.predict_fraud(tx, model_name=model_name, threshold=threshold)
            results.append(pred)
            if pred["is_fraud"]:
                flagged_count += 1

        risk_dist = {"High Risk": 0, "Medium Risk": 0, "Low Risk": 0}
        for r in results:
            cat = r["risk_category"]
            risk_dist[cat] = risk_dist.get(cat, 0) + 1

        return {
            "total_analyzed": total,
            "flagged_for_review": flagged_count,
            "flagged_percentage": round((flagged_count / total * 100), 2) if total > 0 else 0.0,
            "model_used": model_name,
            "risk_distribution": risk_dist,
            "predictions": results,
            "timestamp": datetime.utcnow().isoformat(),
        }

    # -------------------------------------------------------------------------
    # CRIME CLUSTERING LOGIC
    # -------------------------------------------------------------------------
    def get_crime_clusters(self) -> Dict[str, Any]:
        """Return historical state-level cluster results and model metadata."""
        cluster_0 = [r for r in self.crime_cluster_data if r.get("IMPROVED_CLUSTER") == 0]
        cluster_1 = [r for r in self.crime_cluster_data if r.get("IMPROVED_CLUSTER") == 1]

        features = self.crime_metadata.get("features", ["CRIME_RATE_2016", "CRIME_CHANGE_PERCENT", "CRIME_VARIATION"])
        
        # Summary statistics per cluster
        def summarize_cluster(items):
            if not items:
                return {}
            c_rate = [float(x.get("CRIME_RATE_2016", 0)) for x in items]
            c_change = [float(x.get("CRIME_CHANGE_PERCENT", 0)) for x in items]
            c_var = [float(x.get("CRIME_VARIATION", 0)) for x in items]
            return {
                "count": len(items),
                "avg_crime_rate": round(float(np.mean(c_rate)), 2),
                "avg_crime_change_pct": round(float(np.mean(c_change)), 2),
                "avg_crime_variation": round(float(np.mean(c_var)), 2),
                "states": [x.get("STATE NAME") for x in items]
            }

        return {
            "model_name": self.crime_metadata.get("model_name", "Crime Rate Clustering (KMeans)"),
            "algorithm": "KMeans (k=2) with RobustScaler",
            "silhouette_score": self.crime_metadata.get("silhouette_score", 0.7618),
            "features": features,
            "total_states": len(self.crime_cluster_data),
            "clusters": {
                "cluster_0": {
                    "label": "Cluster 0 (Moderate/Stable Crime Profile)",
                    "summary": summarize_cluster(cluster_0),
                },
                "cluster_1": {
                    "label": "Cluster 1 (High Rate / High Growth Profile)",
                    "summary": summarize_cluster(cluster_1),
                }
            },
            "state_records": self.crime_cluster_data,
            "disclaimer": "Cluster assignments are statistical groupings based on historical aggregate trends and do not classify states or individuals as inherently dangerous or safe.",
        }

    def predict_crime_cluster(self, state_data: Dict[str, Any]) -> Dict[str, Any]:
        """Predict cluster assignment for a new state or region crime record."""
        if self.crime_kmeans is None or self.crime_scaler is None:
            raise ValueError("Crime KMeans model or RobustScaler is not loaded.")

        features = self.crime_metadata.get("features", ["CRIME_RATE_2016", "CRIME_CHANGE_PERCENT", "CRIME_VARIATION"])
        
        # Extract features
        row = []
        for feat in features:
            if feat not in state_data:
                raise ValueError(f"Missing required feature '{feat}' for crime clustering.")
            row.append(float(state_data[feat]))

        X_df = pd.DataFrame([row], columns=features)
        X_scaled = self.crime_scaler.transform(X_df)
        cluster_id = int(self.crime_kmeans.predict(X_scaled)[0])

        # Cluster label
        cluster_label = "Cluster 1 (High Rate / High Growth)" if cluster_id == 1 else "Cluster 0 (Moderate / Baseline Trend)"

        return {
            "state_name": state_data.get("STATE NAME", state_data.get("state", "Custom Region")),
            "cluster_id": cluster_id,
            "cluster_label": cluster_label,
            "input_features": {feat: float(state_data[feat]) for feat in features},
            "scaled_features": X_scaled[0].tolist(),
            "disclaimer": "Statistical clustering result based on 3-variable distance metric. Not a crime forecast.",
            "timestamp": datetime.utcnow().isoformat(),
        }

ml_service = MLService()

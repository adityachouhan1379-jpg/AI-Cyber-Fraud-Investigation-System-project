from typing import Dict, List, Tuple, Any, Optional
import pandas as pd
from collections import defaultdict
import networkx as nx

class RiskEngine:
    """Explainable rule-based risk calculation engine."""

    @staticmethod
    def calculate_entity_risks(
        devices_df: pd.DataFrame,
        transactions_df: pd.DataFrame,
        cdr_df: Optional[pd.DataFrame] = None
    ) -> Dict[str, Dict[str, Any]]:
        """Calculates transparent, explainable risk score and factors for every discovered entity."""
        scores = defaultdict(int)
        reasons = defaultdict(list)
        entity_types = {}

        # 1. Device correlations (Shared IMEI / MAC)
        if not devices_df.empty:
            if "imei" in devices_df.columns and "phone" in devices_df.columns:
                for imei, phones in devices_df.groupby("imei")["phone"].apply(lambda s: list(set(s.astype(str)))).items():
                    entity_types[str(imei)] = "IMEI"
                    if len(phones) > 1:
                        scores[str(imei)] += 20
                        reasons[str(imei)].append(f"+20: Shared IMEI used across {len(phones)} phone numbers")
                        for phone in phones:
                            entity_types[str(phone)] = "PHONE"
                            scores[str(phone)] += 20
                            reasons[str(phone)].append(f"+20: Device associated with shared IMEI {imei}")

            if "mac" in devices_df.columns and "phone" in devices_df.columns:
                for mac, phones in devices_df.groupby("mac")["phone"].apply(lambda s: list(set(s.astype(str)))).items():
                    entity_types[str(mac)] = "MAC"
                    if len(phones) > 1:
                        scores[str(mac)] += 15
                        reasons[str(mac)].append(f"+15: Shared MAC used across {len(phones)} phone numbers")
                        for phone in phones:
                            entity_types[str(phone)] = "PHONE"
                            scores[str(phone)] += 15
                            reasons[str(phone)].append(f"+15: Device associated with shared MAC {mac}")

            if "imsi" in devices_df.columns:
                for _, row in devices_df.iterrows():
                    entity_types[str(row["imsi"])] = "IMSI"

        # 2. Financial Transaction Flow Rules
        if not transactions_df.empty:
            money_graph = nx.DiGraph()
            for _, row in transactions_df.iterrows():
                s = str(row["sender_account"])
                r = str(row["receiver_account"])
                amt = float(row.get("amount", 0))
                entity_types[s] = "ACCOUNT"
                entity_types[r] = "ACCOUNT"
                if "upi_id" in row and pd.notna(row["upi_id"]):
                    entity_types[str(row["upi_id"])] = "UPI"
                if "phone" in row and pd.notna(row["phone"]):
                    entity_types[str(row["phone"])] = "PHONE"
                money_graph.add_edge(s, r, amount=amt)

            # Rule: Intermediary Account (Receives & Forwards funds)
            for account in money_graph.nodes:
                in_deg = money_graph.in_degree(account)
                out_deg = money_graph.out_degree(account)
                if in_deg > 0 and out_deg > 0:
                    scores[account] += 25
                    reasons[account].append("+25: Mule intermediary pattern — account receives and forwards funds")
                    scores[account] += 20
                    reasons[account].append("+20: Multi-hop fund routing participant")

            # Rule: High Connection Centrality
            for account in money_graph.nodes:
                total_conns = money_graph.in_degree(account) + money_graph.out_degree(account)
                if total_conns >= 2:
                    scores[account] += 15
                    reasons[account].append(f"+15: Multiple transactional connections ({total_conns} counter-parties)")

            # Rule: Rapid Velocity / Short time intervals
            tx_sorted = transactions_df.copy()
            if "timestamp" in tx_sorted.columns:
                tx_sorted["timestamp"] = pd.to_datetime(tx_sorted["timestamp"])
                tx_sorted = tx_sorted.sort_values("timestamp")
                for i in range(len(tx_sorted) - 1):
                    t1 = tx_sorted.iloc[i]
                    t2 = tx_sorted.iloc[i + 1]
                    diff_mins = (t2["timestamp"] - t1["timestamp"]).total_seconds() / 60.0
                    if 0 <= diff_mins <= 10:
                        rx = str(t1["receiver_account"])
                        scores[rx] += 20
                        reasons[rx].append(f"+20: Rapid fund pass-through ({diff_mins:.1f} min between hop transactions)")

        # Combine results into structured profiles
        all_entities = set(scores.keys()) | set(entity_types.keys())
        profiles = {}

        for entity in all_entities:
            raw_score = scores.get(entity, 0)
            final_score = min(raw_score, 100)
            
            if final_score >= 70:
                level = "HIGH"
            elif final_score >= 40:
                level = "MEDIUM"
            elif final_score >= 15:
                level = "LOW"
            else:
                level = "LOW"

            profiles[entity] = {
                "entity": entity,
                "type": entity_types.get(entity, "UNKNOWN"),
                "score": final_score,
                "level": level,
                "reasons": reasons.get(entity, [])
            }

        return profiles

from typing import List, Dict, Any, Set
import pandas as pd
from collections import defaultdict

class CorrelationEngine:
    """Correlates entities across CDR, Transactions, and Device datasets."""

    @staticmethod
    def correlate_devices(device_df: pd.DataFrame) -> List[Dict[str, Any]]:
        """Identify devices sharing IMEI or MAC across multiple phone numbers."""
        correlations = []
        if device_df.empty:
            return correlations

        # Shared IMEI check
        if "imei" in device_df.columns and "phone" in device_df.columns:
            imei_groups = device_df.groupby("imei")["phone"].apply(lambda s: list(set(s.astype(str)))).items()
            for imei, phones in imei_groups:
                if len(phones) > 1:
                    correlations.append({
                        "type": "SHARED_IMEI",
                        "entity": str(imei),
                        "linked_entities": phones,
                        "risk_points": 20,
                        "description": f"IMEI {imei} is shared across {len(phones)} phone numbers ({', '.join(phones)})"
                    })

        # Shared MAC check
        if "mac" in device_df.columns and "phone" in device_df.columns:
            mac_groups = device_df.groupby("mac")["phone"].apply(lambda s: list(set(s.astype(str)))).items()
            for mac, phones in mac_groups:
                if len(phones) > 1:
                    correlations.append({
                        "type": "SHARED_MAC",
                        "entity": str(mac),
                        "linked_entities": phones,
                        "risk_points": 15,
                        "description": f"MAC Address {mac} is shared across {len(phones)} phone numbers ({', '.join(phones)})"
                    })

        return correlations

    @staticmethod
    def build_transaction_chains(transactions_df: pd.DataFrame) -> List[Dict[str, Any]]:
        """Reconstruct multi-hop transaction flows (e.g. V001 -> A001 -> A002 -> A003)."""
        if transactions_df.empty:
            return []

        adj = defaultdict(list)
        for _, row in transactions_df.iterrows():
            sender = str(row["sender_account"])
            receiver = str(row["receiver_account"])
            adj[sender].append(receiver)

        detected_chains = []
        visited_nodes = set()

        def dfs(current: str, path: List[str]):
            if len(path) >= 3 and path not in detected_chains:
                detected_chains.append(list(path))
            for next_node in adj.get(current, []):
                if next_node not in path: # avoid cycles
                    dfs(next_node, path + [next_node])

        for sender in adj:
            dfs(sender, [sender])

        # Filter out subchains if a longer chain contains them
        longest_chains = []
        detected_chains.sort(key=len, reverse=True)
        for chain in detected_chains:
            is_sub = False
            for existing in longest_chains:
                chain_str = "->".join(chain)
                exist_str = "->".join(existing)
                if chain_str in exist_str and chain != existing:
                    is_sub = True
                    break
            if not is_sub:
                longest_chains.append(chain)

        results = []
        for chain in longest_chains:
            results.append({
                "chain": chain,
                "length": len(chain),
                "hops": len(chain) - 1,
                "origin": chain[0],
                "destination": chain[-1],
                "intermediaries": chain[1:-1]
            })

        return results

    @staticmethod
    def cross_source_correlate(
        device_df: pd.DataFrame,
        transactions_df: pd.DataFrame,
        cdr_df: Optional[pd.DataFrame] = None
    ) -> List[Dict[str, Any]]:
        """Link phone, imei, imsi, mac, upi, and bank accounts together."""
        links = []
        if transactions_df.empty:
            return links

        for _, tx in transactions_df.iterrows():
            phone = str(tx.get("phone", ""))
            account = str(tx.get("receiver_account", ""))
            upi = str(tx.get("upi_id", ""))
            
            matching_devices = device_df[device_df["phone"].astype(str) == phone] if not device_df.empty and "phone" in device_df.columns else pd.DataFrame()
            
            if not matching_devices.empty:
                for _, dev in matching_devices.iterrows():
                    links.append({
                        "phone": phone,
                        "account": account,
                        "upi": upi,
                        "imei": str(dev.get("imei", "")),
                        "imsi": str(dev.get("imsi", "")),
                        "mac": str(dev.get("mac", ""))
                    })
            else:
                links.append({
                    "phone": phone,
                    "account": account,
                    "upi": upi,
                    "imei": None,
                    "imsi": None,
                    "mac": None
                })

        return links

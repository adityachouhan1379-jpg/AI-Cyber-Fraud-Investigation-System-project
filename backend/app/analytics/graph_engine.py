from typing import Dict, List, Any, Optional
import networkx as nx
import pandas as pd
from app.analytics.risk_engine import RiskEngine

class GraphEngine:
    """Builds and queries the investigation network graph."""

    @staticmethod
    def build_network(
        devices_df: pd.DataFrame,
        transactions_df: pd.DataFrame,
        cdr_df: Optional[pd.DataFrame] = None
    ) -> Dict[str, Any]:
        """Constructs the complete heterogeneous entity-relationship graph."""
        graph = nx.DiGraph()
        risk_profiles = RiskEngine.calculate_entity_risks(devices_df, transactions_df, cdr_df)

        # 1. Add Device edges
        if not devices_df.empty:
            for _, dev in devices_df.iterrows():
                phone = str(dev["phone"])
                imei = str(dev["imei"])
                imsi = str(dev["imsi"])
                mac = str(dev["mac"])

                graph.add_node(phone, entity_type="PHONE")
                graph.add_node(imei, entity_type="IMEI")
                graph.add_node(imsi, entity_type="IMSI")
                graph.add_node(mac, entity_type="MAC")

                graph.add_edge(phone, imei, relationship="USES_IMEI", label="Uses IMEI")
                graph.add_edge(phone, imsi, relationship="USES_IMSI", label="Uses IMSI")
                graph.add_edge(phone, mac, relationship="USES_MAC", label="Uses MAC")

        # 2. Add Transaction edges
        if not transactions_df.empty:
            for _, tx in transactions_df.iterrows():
                sender = str(tx["sender_account"])
                receiver = str(tx["receiver_account"])
                amount = float(tx.get("amount", 0))
                upi = str(tx.get("upi_id", ""))
                phone = str(tx.get("phone", ""))

                graph.add_node(sender, entity_type="ACCOUNT")
                graph.add_node(receiver, entity_type="ACCOUNT")

                graph.add_edge(
                    sender,
                    receiver,
                    relationship="TRANSFERRED_TO",
                    amount=amount,
                    label=f"₹{amount:,.0f}"
                )

                if upi:
                    graph.add_node(upi, entity_type="UPI")
                    graph.add_edge(upi, receiver, relationship="BENEFICIARY_OF", label="Beneficiary")
                    if phone:
                        graph.add_edge(phone, upi, relationship="LINKED_TO_UPI", label="Linked UPI")

                if phone:
                    graph.add_edge(phone, receiver, relationship="ASSOCIATED_WITH", label="Associated")

        # 3. Add CDR edges if present
        if cdr_df is not None and not cdr_df.empty:
            for _, call in cdr_df.iterrows():
                caller = str(call.get("caller", ""))
                receiver = str(call.get("receiver", ""))
                if caller and receiver:
                    graph.add_node(caller, entity_type="PHONE")
                    graph.add_node(receiver, entity_type="PHONE")
                    graph.add_edge(caller, receiver, relationship="CALLED", label="Called")

        # Export formatted node & edge lists
        nodes = []
        for node_id, attrs in graph.nodes(data=True):
            profile = risk_profiles.get(node_id, {
                "score": 0,
                "level": "LOW",
                "reasons": []
            })
            nodes.append({
                "id": node_id,
                "label": node_id,
                "type": attrs.get("entity_type", "UNKNOWN"),
                "risk_score": profile["score"],
                "risk_level": profile["level"],
                "risk_reasons": profile["reasons"],
                "metadata": {
                    "in_degree": graph.in_degree(node_id),
                    "out_degree": graph.out_degree(node_id)
                }
            })

        edges = []
        edge_idx = 0
        for u, v, attrs in graph.edges(data=True):
            edge_idx += 1
            edges.append({
                "id": f"e_{edge_idx}_{u}_{v}",
                "source": u,
                "target": v,
                "relationship": attrs.get("relationship", "CONNECTED"),
                "label": attrs.get("label", ""),
                "amount": attrs.get("amount", None),
                "properties": attrs
            })

        return {
            "nodes": nodes,
            "edges": edges,
            "total_nodes": len(nodes),
            "total_edges": len(edges)
        }

    @staticmethod
    def find_fraud_path(
        devices_df: pd.DataFrame,
        transactions_df: pd.DataFrame,
        source: str,
        target: str
    ) -> Optional[Dict[str, Any]]:
        """Find all directed or shortest paths between source and destination accounts."""
        money_graph = nx.DiGraph()
        for _, row in transactions_df.iterrows():
            s = str(row["sender_account"])
            r = str(row["receiver_account"])
            amt = float(row.get("amount", 0))
            ts = str(row.get("timestamp", ""))
            money_graph.add_edge(s, r, amount=amt, timestamp=ts)

        if not money_graph.has_node(source) or not money_graph.has_node(target):
            return None

        try:
            path = nx.shortest_path(money_graph, source=source, target=target)
        except nx.NetworkXNoPath:
            return None

        # Calculate path metrics
        total_amount = 0.0
        relevant_txs = []
        timestamps = []

        for i in range(len(path) - 1):
            u, v = path[i], path[i + 1]
            tx_data = money_graph.get_edge_data(u, v)
            if tx_data:
                amt = tx_data.get("amount", 0)
                total_amount += amt
                ts = tx_data.get("timestamp", "")
                if ts:
                    timestamps.append(pd.to_datetime(ts))
                relevant_txs.append({
                    "from": u,
                    "to": v,
                    "amount": amt,
                    "timestamp": ts
                })

        time_span_mins = 0.0
        if len(timestamps) >= 2:
            time_span_mins = (max(timestamps) - min(timestamps)).total_seconds() / 60.0

        risk_scores = RiskEngine.calculate_entity_risks(devices_df, transactions_df)
        path_entities = [risk_scores.get(node, {"score": 0, "level": "LOW", "reasons": []}) for node in path]

        return {
            "path": path,
            "hops": len(path) - 1,
            "total_amount": total_amount,
            "time_span_minutes": time_span_mins,
            "entities": path_entities,
            "transactions": relevant_txs,
            "risk_score": max([e["score"] for e in path_entities], default=0),
            "risk_factors": [
                f"{len(path)-1}-hop money laundering chain",
                f"₹{total_amount:,.0f} moved across {len(path)} accounts",
                f"Rapid completion within {time_span_mins:.1f} minutes"
            ]
        }

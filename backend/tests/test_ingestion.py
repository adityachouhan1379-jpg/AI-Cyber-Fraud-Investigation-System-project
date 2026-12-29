import io
import sys
import os
from pathlib import Path

# Add backend root to path
BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

import pandas as pd
from fastapi.testclient import TestClient
from app.main import app
from app.services.validation_service import ValidationService
from app.services.dataset_service import DatasetService

client = TestClient(app)

def test_valid_cdr_validation():
    csv_data = """timestamp,caller,receiver,imei,imsi,ip
2026-09-18 10:30,9876543210,9000000001,IMEI001,IMSI001,103.45.12.8
2026-09-18 10:35,9876500000,9000000002,IMEI001,IMSI003,103.45.12.8"""
    df = pd.read_csv(io.StringIO(csv_data))
    analysis = ValidationService.analyze_dataset(df, "test_cdr.csv")
    
    assert analysis["dataset_type"] == "CDR"
    assert analysis["records"] == 2
    assert analysis["columns"] == 6
    assert analysis["valid_records"] == 2
    assert analysis["quality_score"] == 100.0
    assert analysis["is_usable"] is True
    print("[PASS] test_valid_cdr_validation")

def test_valid_transactions_validation():
    csv_data = """timestamp,sender_account,receiver_account,upi_id,phone,amount
2026-09-18 10:31,V001,A001,victim@upi,9876543210,50000
2026-09-18 10:34,A001,A002,mule@upi,9876500000,48000"""
    df = pd.read_csv(io.StringIO(csv_data))
    analysis = ValidationService.analyze_dataset(df, "test_tx.csv")
    
    assert analysis["dataset_type"] == "TRANSACTIONS"
    assert analysis["records"] == 2
    assert analysis["valid_records"] == 2
    assert analysis["quality_score"] == 100.0
    print("[PASS] test_valid_transactions_validation")

def test_empty_csv_validation():
    df = pd.DataFrame()
    analysis = ValidationService.analyze_dataset(df, "empty.csv")
    assert analysis["records"] == 0
    assert analysis["is_usable"] is False
    print("[PASS] test_empty_csv_validation")

def test_missing_required_columns():
    csv_data = """timestamp,sender_account,amount
2026-09-18 10:31,V001,50000"""
    df = pd.read_csv(io.StringIO(csv_data))
    detected, missing = ValidationService.detect_schema(df)
    assert "receiver_account" in missing or detected == "UNKNOWN"
    print("[PASS] test_missing_required_columns")

def test_duplicate_records_detection():
    csv_data = """phone,imei,imsi,mac
9876543210,IMEI001,IMSI001,MAC001
9876543210,IMEI001,IMSI001,MAC001"""
    df = pd.read_csv(io.StringIO(csv_data))
    analysis = ValidationService.analyze_dataset(df, "dup_device.csv")
    assert analysis["duplicates"] == 1
    print("[PASS] test_duplicate_records_detection")

def test_missing_values_detection():
    csv_data = """timestamp,sender_account,receiver_account,amount
2026-09-18 10:31,V001,,50000
2026-09-18 10:34,,A002,48000"""
    df = pd.read_csv(io.StringIO(csv_data))
    analysis = ValidationService.analyze_dataset(df, "missing_tx.csv")
    assert analysis["missing_values"] == 2
    print("[PASS] test_missing_values_detection")

def test_api_evidence_endpoints():
    # 1. Get all evidence
    res = client.get("/api/evidence/")
    assert res.status_code == 200
    assert isinstance(res.json(), list)

    # 2. Get dashboard stats
    dash_res = client.get("/api/evidence/dashboard-stats")
    assert dash_res.status_code == 200
    stats = dash_res.json()
    assert "total_records" in stats
    assert "overall_quality_score" in stats
    assert "recent_activities" in stats

    # 3. Get preview for evidence 1
    ev_list = res.json()
    if ev_list:
        ev_id = ev_list[0]["id"]
        preview_res = client.get(f"/api/evidence/{ev_id}/preview")
        assert preview_res.status_code == 200
        preview_data = preview_res.json()
        assert "rows" in preview_data
        assert "columns" in preview_data

        # 4. Get quality breakdown
        qual_res = client.get(f"/api/evidence/{ev_id}/quality")
        assert qual_res.status_code == 200
        qual_data = qual_res.json()
        assert "column_breakdown" in qual_data
    print("[PASS] test_api_evidence_endpoints")

def test_api_upload_and_validation():
    csv_content = b"phone,imei,imsi,mac\n9876543210,IMEI001,IMSI001,MAC001\n9876500000,IMEI001,IMSI003,MAC001"
    files = {"file": ("test_upload_dev.csv", csv_content, "text/csv")}
    upload_res = client.post("/api/evidence/upload", files=files, data={"case_id": 1, "file_type_override": "DEVICE"})
    assert upload_res.status_code == 200
    data = upload_res.json()
    assert data["success"] is True
    assert data["dataset_type"] == "DEVICE"
    assert data["records"] == 2
    print("[PASS] test_api_upload_and_validation")

if __name__ == "__main__":
    test_valid_cdr_validation()
    test_valid_transactions_validation()
    test_empty_csv_validation()
    test_missing_required_columns()
    test_duplicate_records_detection()
    test_missing_values_detection()
    test_api_evidence_endpoints()
    test_api_upload_and_validation()
    print("\n=======================================================")
    print("  ALL 8 INGESTION & VALIDATION TESTS PASSED (100%)")
    print("=======================================================")

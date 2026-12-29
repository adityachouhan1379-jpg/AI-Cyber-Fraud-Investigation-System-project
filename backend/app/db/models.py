import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, Text, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.db.database import Base

class Case(Base):
    __tablename__ = "cases"

    id = Column(Integer, primary_key=True, index=True)
    case_number = Column(String(50), unique=True, index=True, nullable=False)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    status = Column(String(50), default="ACTIVE") # ACTIVE, UNDER_REVIEW, RESOLVED, CLOSED
    risk_level = Column(String(20), default="HIGH") # LOW, MEDIUM, HIGH, CRITICAL
    total_amount = Column(Float, default=0.0)
    lead_investigator = Column(String(100), default="Agent In-Charge")
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.datetime.utcnow, onupdate=datetime.datetime.utcnow)

    evidences = relationship("EvidenceFile", back_populates="case", cascade="all, delete-orphan")
    entities = relationship("Entity", back_populates="case", cascade="all, delete-orphan")
    transactions = relationship("Transaction", back_populates="case", cascade="all, delete-orphan")
    timeline_events = relationship("TimelineEvent", back_populates="case", cascade="all, delete-orphan")

class EvidenceFile(Base):
    __tablename__ = "evidence_files"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    filename = Column(String(255), nullable=False)
    file_type = Column(String(50), nullable=False) # CDR, TRANSACTIONS, DEVICE, IPDATA
    record_count = Column(Integer, default=0)
    valid_count = Column(Integer, default=0)
    invalid_count = Column(Integer, default=0)
    status = Column(String(50), default="VALIDATED") # UPLOADED, PROCESSING, VALIDATED, FAILED
    uploaded_at = Column(DateTime, default=datetime.datetime.utcnow)
    metadata_info = Column(JSON, default=dict)

    case = relationship("Case", back_populates="evidences")

class Entity(Base):
    __tablename__ = "entities"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    entity_type = Column(String(50), nullable=False) # ACCOUNT, PHONE, IMEI, IMSI, MAC, UPI, IP, VICTIM
    value = Column(String(255), nullable=False, index=True)
    label = Column(String(255), nullable=True)
    risk_score = Column(Integer, default=0)
    risk_level = Column(String(20), default="LOW") # LOW, MEDIUM, HIGH, CRITICAL
    risk_reasons = Column(JSON, default=list)
    metadata_info = Column(JSON, default=dict)
    first_seen = Column(DateTime, nullable=True)
    last_seen = Column(DateTime, nullable=True)

    case = relationship("Case", back_populates="entities")

class Transaction(Base):
    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    transaction_id = Column(String(100), index=True, nullable=True)
    timestamp = Column(DateTime, nullable=False, index=True)
    sender_account = Column(String(100), nullable=False, index=True)
    receiver_account = Column(String(100), nullable=False, index=True)
    amount = Column(Float, nullable=False)
    upi_id = Column(String(100), nullable=True)
    phone = Column(String(50), nullable=True)
    status = Column(String(50), default="COMPLETED")
    hop_level = Column(Integer, default=1)
    risk_score = Column(Integer, default=0)
    risk_flags = Column(JSON, default=list)

    case = relationship("Case", back_populates="transactions")

class TimelineEvent(Base):
    __tablename__ = "timeline_events"

    id = Column(Integer, primary_key=True, index=True)
    case_id = Column(Integer, ForeignKey("cases.id"), nullable=False)
    timestamp = Column(DateTime, nullable=False, index=True)
    event_type = Column(String(50), nullable=False) # TRANSACTION, CALL, DEVICE_CHANGE, RISK_ALERT, SYSTEM
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    risk_level = Column(String(20), default="INFO")
    entity_ref = Column(String(100), nullable=True)
    amount = Column(Float, nullable=True)

    case = relationship("Case", back_populates="timeline_events")

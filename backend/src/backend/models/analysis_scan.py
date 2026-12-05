import uuid
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import (
    JSON,
    Boolean,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column

from backend.core.database import Base


class AnalysisScan(Base):
    __tablename__ = "analysis_scans"

    id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        primary_key=True,
        default=uuid.uuid4,
    )
    organization_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("organizations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    initiated_by_user_id: Mapped[str] = mapped_column(
        String(255),
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
        index=True,
    )
    status: Mapped[str] = mapped_column(
        String(50),
        default="COMPLETED",
        nullable=False,
        index=True,
    )
    security_alert_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid,
        ForeignKey("security_alerts.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    incident_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid,
        ForeignKey("incidents.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    event_details: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    candidates_evaluated: Mapped[int] = mapped_column(Integer, nullable=False)
    rerank_model: Mapped[str] = mapped_column(String(120), nullable=False)
    analysis_model: Mapped[str | None] = mapped_column(String(120), nullable=True)
    analysis_available: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        nullable=False,
    )
    top_suggestions: Mapped[list[dict[str, Any]]] = mapped_column(
        JSON,
        nullable=False,
    )
    business_summary: Mapped[str | None] = mapped_column(Text, nullable=True)
    observed_facts: Mapped[list[str] | None] = mapped_column(JSON, nullable=True)
    potential_business_impact: Mapped[list[str] | None] = mapped_column(JSON, nullable=True)
    recommended_actions: Mapped[dict[str, Any] | None] = mapped_column(JSON, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(UTC),
        nullable=False,
        index=True,
    )

    __table_args__ = (
        Index("ix_analysis_scans_org_created", "organization_id", "created_at"),
    )

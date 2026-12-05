"""add analysis_scans

Revision ID: f1a2b3c4d5e6
Revises: dcc7948f68b2
Create Date: 2026-12-05 00:00:00.000000

Additive-only migration: creates the persisted AI analysis table and indexes.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "f1a2b3c4d5e6"
down_revision: Union[str, Sequence[str], None] = "dcc7948f68b2"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "analysis_scans",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("organization_id", sa.Uuid(), nullable=False),
        sa.Column("initiated_by_user_id", sa.String(length=255), nullable=False),
        sa.Column("status", sa.String(length=50), nullable=False),
        sa.Column("security_alert_id", sa.Uuid(), nullable=True),
        sa.Column("incident_id", sa.Uuid(), nullable=True),
        sa.Column("event_details", sa.JSON(), nullable=True),
        sa.Column("candidates_evaluated", sa.Integer(), nullable=False),
        sa.Column("rerank_model", sa.String(length=120), nullable=False),
        sa.Column("analysis_model", sa.String(length=120), nullable=True),
        sa.Column("analysis_available", sa.Boolean(), nullable=False),
        sa.Column("top_suggestions", sa.JSON(), nullable=False),
        sa.Column("business_summary", sa.Text(), nullable=True),
        sa.Column("observed_facts", sa.JSON(), nullable=True),
        sa.Column("potential_business_impact", sa.JSON(), nullable=True),
        sa.Column("recommended_actions", sa.JSON(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["initiated_by_user_id"], ["users.id"], ondelete="RESTRICT"),
        sa.ForeignKeyConstraint(["security_alert_id"], ["security_alerts.id"], ondelete="SET NULL"),
        sa.ForeignKeyConstraint(["incident_id"], ["incidents.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(op.f("ix_analysis_scans_organization_id"), "analysis_scans", ["organization_id"], unique=False)
    op.create_index(op.f("ix_analysis_scans_initiated_by_user_id"), "analysis_scans", ["initiated_by_user_id"], unique=False)
    op.create_index(op.f("ix_analysis_scans_status"), "analysis_scans", ["status"], unique=False)
    op.create_index(op.f("ix_analysis_scans_security_alert_id"), "analysis_scans", ["security_alert_id"], unique=False)
    op.create_index(op.f("ix_analysis_scans_incident_id"), "analysis_scans", ["incident_id"], unique=False)
    op.create_index(op.f("ix_analysis_scans_created_at"), "analysis_scans", ["created_at"], unique=False)
    op.create_index("ix_analysis_scans_org_created", "analysis_scans", ["organization_id", "created_at"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_analysis_scans_org_created", table_name="analysis_scans")
    op.drop_index(op.f("ix_analysis_scans_created_at"), table_name="analysis_scans")
    op.drop_index(op.f("ix_analysis_scans_incident_id"), table_name="analysis_scans")
    op.drop_index(op.f("ix_analysis_scans_security_alert_id"), table_name="analysis_scans")
    op.drop_index(op.f("ix_analysis_scans_status"), table_name="analysis_scans")
    op.drop_index(op.f("ix_analysis_scans_initiated_by_user_id"), table_name="analysis_scans")
    op.drop_index(op.f("ix_analysis_scans_organization_id"), table_name="analysis_scans")
    op.drop_table("analysis_scans")

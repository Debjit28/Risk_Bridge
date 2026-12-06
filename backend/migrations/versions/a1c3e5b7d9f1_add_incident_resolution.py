"""add incident resolution

Revision ID: a1c3e5b7d9f1
Revises: f1a2b3c4d5e6
Create Date: 2026-12-06 00:00:00.000000

Additive-only: adds nullable resolution fields and resolver FK to incidents.
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "a1c3e5b7d9f1"
down_revision: Union[str, Sequence[str], None] = "f1a2b3c4d5e6"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("incidents", sa.Column("resolution_note", sa.Text(), nullable=True))
    op.add_column(
        "incidents", sa.Column("resolution_category", sa.String(length=50), nullable=True)
    )
    op.add_column("incidents", sa.Column("resolved_by", sa.String(length=255), nullable=True))
    op.create_foreign_key(
        "fk_incidents_resolved_by_users",
        "incidents",
        "users",
        ["resolved_by"],
        ["id"],
        ondelete="SET NULL",
    )
    op.create_index(
        op.f("ix_incidents_resolved_by"), "incidents", ["resolved_by"], unique=False
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_incidents_resolved_by"), table_name="incidents")
    op.drop_constraint("fk_incidents_resolved_by_users", "incidents", type_="foreignkey")
    op.drop_column("incidents", "resolved_by")
    op.drop_column("incidents", "resolution_category")
    op.drop_column("incidents", "resolution_note")

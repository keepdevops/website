#!/usr/bin/env python3
"""
Seed Supabase with demo data for products, campaigns, customers, and subscriptions.

Usage:
    ./scripts/seed_demo_data.py
"""

from __future__ import annotations

import sys
from datetime import datetime, timezone
from typing import Dict, List

from seed_utils import (
    API_TIMEOUT,
    DEMO_CAMPAIGNS,
    DEMO_PASSWORD,
    DEMO_PRODUCTS,
    DEMO_SUBSCRIPTIONS,
    DEMO_USERS,
    SeedError,
    column_exists,
    ensure_users,
    get_env_var,
    load_env,
    rest_upsert,
    table_exists,
)


def upsert_profiles(
    project_url: str,
    service_key: str,
    demo_users: List[Dict[str, str]],
    email_to_id: Dict[str, str],
) -> None:
    supports_full_name = column_exists(project_url, service_key, "profiles", "full_name")
    timestamp = datetime.now(timezone.utc).isoformat()
    rows: List[Dict[str, str]] = []
    for user in demo_users:
        row: Dict[str, str] = {
            "id": email_to_id[user["email"]],
            "email": user["email"],
            "is_admin": user["is_admin"],
            "stripe_customer_id": user["stripe_customer_id"],
            "created_at": timestamp,
            "updated_at": timestamp,
        }
        if supports_full_name:
            row["full_name"] = user["full_name"]
        rows.append(row)
    rest_upsert(project_url, service_key, "profiles", rows)
    print(f"✔ Upserted {len(rows)} profiles.")


def upsert_products(project_url: str, service_key: str) -> None:
    if not table_exists(project_url, service_key, "products"):
        print("⚠ Skipping products seed: table 'products' not found. Run Supabase migrations.")
        return
    timestamp = datetime.now(timezone.utc).isoformat()
    rows = [{**product, "created_at": timestamp} for product in DEMO_PRODUCTS]
    rest_upsert(project_url, service_key, "products", rows)
    print(f"✔ Upserted {len(rows)} products.")


def upsert_campaigns(project_url: str, service_key: str) -> None:
    if not table_exists(project_url, service_key, "campaigns"):
        print("⚠ Skipping campaigns seed: table 'campaigns' not found. Run Supabase migrations.")
        return

    rows: List[Dict[str, str]] = []
    timestamp = datetime.now(timezone.utc).isoformat()
    for campaign in DEMO_CAMPAIGNS:
        data = {**campaign}
        sent_at = data.get("sent_at")
        scheduled_at = data.get("scheduled_at")
        if isinstance(sent_at, datetime):
            data["sent_at"] = sent_at.isoformat()
        if isinstance(scheduled_at, datetime):
            data["scheduled_at"] = scheduled_at.isoformat()
        data.setdefault("created_at", timestamp)
        data.setdefault("total_recipients", 0)
        data.setdefault("opened_count", 0)
        data.setdefault("clicked_count", 0)
        rows.append(data)
    rest_upsert(project_url, service_key, "campaigns", rows)
    print(f"✔ Upserted {len(rows)} campaigns.")


def upsert_subscriptions(
    project_url: str,
    service_key: str,
    email_to_id: Dict[str, str],
) -> None:
    if not table_exists(project_url, service_key, "subscriptions"):
        print("⚠ Skipping subscriptions seed: table 'subscriptions' not found. Run Supabase migrations.")
        return

    required = {
        "user_id": column_exists(project_url, service_key, "subscriptions", "user_id"),
        "status": column_exists(project_url, service_key, "subscriptions", "status"),
    }
    if not all(required.values()):
        print("⚠ Skipping subscriptions seed: required columns missing on 'subscriptions'.")
        return

    optional = {
        "stripe_customer_id": column_exists(project_url, service_key, "subscriptions", "stripe_customer_id"),
        "stripe_subscription_id": column_exists(project_url, service_key, "subscriptions", "stripe_subscription_id"),
        "current_period_start": column_exists(project_url, service_key, "subscriptions", "current_period_start"),
        "current_period_end": column_exists(project_url, service_key, "subscriptions", "current_period_end"),
        "cancel_at_period_end": column_exists(project_url, service_key, "subscriptions", "cancel_at_period_end"),
        "created_at": column_exists(project_url, service_key, "subscriptions", "created_at"),
        "updated_at": column_exists(project_url, service_key, "subscriptions", "updated_at"),
        "tier": column_exists(project_url, service_key, "subscriptions", "tier"),
    }

    rows: List[Dict[str, str]] = []
    for subscription in DEMO_SUBSCRIPTIONS:
        user_id = email_to_id.get(subscription["user_email"])
        if not user_id:
            print(f"⚠ Skipping subscription for {subscription['user_email']}: user id not found.")
            continue

        row: Dict[str, str] = {"id": subscription["id"], "user_id": user_id, "status": subscription["status"]}
        if optional["stripe_customer_id"]:
            row["stripe_customer_id"] = subscription["stripe_customer_id"]
        if optional["stripe_subscription_id"]:
            row["stripe_subscription_id"] = subscription["stripe_subscription_id"]
        if optional["current_period_start"]:
            row["current_period_start"] = subscription["current_period_start"].isoformat()
        if optional["current_period_end"]:
            row["current_period_end"] = subscription["current_period_end"].isoformat()
        if optional["cancel_at_period_end"]:
            row["cancel_at_period_end"] = subscription["cancel_at_period_end"]
        if optional["tier"]:
            row["tier"] = subscription.get("tier", "standard")
        timestamp = datetime.now(timezone.utc).isoformat()
        if optional["created_at"]:
            row["created_at"] = timestamp
        if optional["updated_at"]:
            row["updated_at"] = timestamp
        rows.append(row)

    if rows:
        rest_upsert(project_url, service_key, "subscriptions", rows)
        print(f"✔ Upserted {len(rows)} subscriptions.")
    else:
        print("⚠ No subscriptions to upsert.")


def main() -> int:
    try:
        load_env()
        supabase_url = get_env_var("SUPABASE_URL")
        service_key = get_env_var("SUPABASE_SERVICE_KEY")

        email_to_id = ensure_users(supabase_url, service_key, DEMO_USERS)
        upsert_profiles(supabase_url, service_key, DEMO_USERS, email_to_id)
        upsert_products(supabase_url, service_key)
        upsert_campaigns(supabase_url, service_key)
        upsert_subscriptions(supabase_url, service_key, email_to_id)

        print("✅ Demo data seeded successfully.")
        return 0
    except SeedError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())

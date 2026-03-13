"""
System endpoints for administrative and scheduled tasks
"""
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends, HTTPException, Header
from sqlalchemy.orm import Session
from typing import Optional

from app.db.base import get_db
from app.core.config import settings
from app.services.reminder import ReminderService

router = APIRouter()

# Tashkent timezone (UTC+5)
TASHKENT_TZ = timezone(timedelta(hours=5))


def verify_cron_secret(x_cron_secret: Optional[str] = Header(None)):
    """
    Verify cron secret for protected endpoints.
    Set CRON_SECRET in environment to protect these endpoints.
    """
    cron_secret = getattr(settings, 'CRON_SECRET', None)
    if cron_secret and x_cron_secret != cron_secret:
        raise HTTPException(status_code=403, detail="Invalid cron secret")
    return True


@router.post("/process-reminders")
async def process_event_reminders(
    db: Session = Depends(get_db),
    _: bool = Depends(verify_cron_secret)
):
    """
    Process and send event reminder emails.

    This endpoint should be called by a cron job every hour.
    It will send:
    - 24-hour reminders for events happening in ~24 hours
    - 1-hour reminders for events happening in ~1 hour

    **Headers:**
    - X-Cron-Secret: Optional secret for authentication (if CRON_SECRET is set)

    **Returns:**
    - Summary of reminders processed and emails sent

    **Example cron job:**
    ```
    0 * * * * curl -X POST https://api.evnt.uz/api/v1/system/process-reminders -H "X-Cron-Secret: your-secret"
    ```
    """
    results = ReminderService.process_all_reminders(db)

    return {
        "success": True,
        "message": "Reminders processed successfully",
        "data": results
    }


@router.get("/health")
async def health_check():
    """
    Health check endpoint.

    **Returns:**
    - Status of the API
    """
    return {"status": "healthy", "service": "evnt-api"}


@router.get("/time")
async def get_server_time():
    """
    Get current server time in Tashkent timezone (UTC+5).

    This is used by the frontend to validate dates/times and prevent
    users from manipulating their local time to bypass restrictions.

    **Returns:**
    - Current server time in ISO format
    - Date and time components for easy use
    - Timezone information
    """
    now_utc = datetime.now(timezone.utc)
    now_tashkent = now_utc.astimezone(TASHKENT_TZ)

    return {
        "success": True,
        "data": {
            "iso": now_tashkent.isoformat(),
            "date": now_tashkent.strftime("%Y-%m-%d"),
            "time": now_tashkent.strftime("%H:%M"),
            "timestamp": int(now_tashkent.timestamp()),
            "timezone": "Asia/Tashkent",
            "utc_offset": "+05:00"
        }
    }

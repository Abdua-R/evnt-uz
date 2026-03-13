"""
Main API router that combines all endpoint routers
"""
from fastapi import APIRouter

from app.api.endpoints import auth, events, users, connections, notifications, interests, tags, universities, uni_admin, my_university, work_experience, system, super_admin, event_statistics, speakers, tickets, agenda, notification_preferences, event_messages, professor, badges, recruiter, reports

api_router = APIRouter()

# Include sub-routers
api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(event_statistics.router, prefix="/events", tags=["Event Statistics"])
api_router.include_router(events.router, prefix="/events", tags=["Events"])
api_router.include_router(users.router, prefix="/users", tags=["Users"])
api_router.include_router(connections.router, tags=["Connections"])
api_router.include_router(notifications.router, prefix="/notifications", tags=["Notifications"])
api_router.include_router(interests.router, tags=["Interests"])
api_router.include_router(tags.router, prefix="/tags", tags=["Tags"])
api_router.include_router(universities.router, prefix="/universities", tags=["Universities"])
api_router.include_router(uni_admin.router, prefix="/uni-admin", tags=["University Admin"])
api_router.include_router(my_university.router, prefix="/my-university", tags=["My University"])
api_router.include_router(super_admin.router, prefix="/super-admin", tags=["Super Admin"])
api_router.include_router(work_experience.router, prefix="/work-experience", tags=["Work Experience"])
api_router.include_router(system.router, prefix="/system", tags=["System"])
api_router.include_router(speakers.router, prefix="/speakers", tags=["Speakers"])
api_router.include_router(tickets.router, prefix="/tickets", tags=["Tickets & QR Codes"])
api_router.include_router(agenda.router, prefix="/events", tags=["Event Agenda"])
api_router.include_router(notification_preferences.router, prefix="/users/me", tags=["Notification Preferences"])
api_router.include_router(event_messages.router, prefix="/events", tags=["Event Messages"])
api_router.include_router(professor.router, prefix="/professor", tags=["Professor"])
api_router.include_router(badges.router, prefix="/badges", tags=["Badges & Competitions"])
api_router.include_router(recruiter.router, prefix="/recruiter", tags=["Recruiter"])
api_router.include_router(reports.router, prefix="/reports", tags=["Reports"])

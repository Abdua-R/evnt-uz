from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.db.base import get_db
from app.models.interest import Interest

router = APIRouter()

@router.get('/interests')
async def get_interests(db: Session = Depends(get_db)):
    """Get all available interests"""
    interests = db.query(Interest).order_by(Interest.category, Interest.name).all()
    return {
        'success': True,
        'data': [{'id': str(i.id), 'name': i.name, 'category': i.category} for i in interests]
    }

#!/usr/bin/env python3
"""
Script to update user role to host
"""
import sys
from app.db.base import SessionLocal
from app.models import User

def update_user_to_host(email: str):
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == email).first()
        if user:
            print(f'Found user: {user.email}')
            print(f'Current role: {user.role}')
            user.role = 'host'
            db.commit()
            print('✅ Successfully updated to HOST role!')
            print(f'New role: {user.role}')
            return True
        else:
            print(f'❌ User not found with email: {email}')
            print('\nAvailable users:')
            users = db.query(User).all()
            for u in users:
                print(f'  - {u.email} (role: {u.role})')
            return False
    finally:
        db.close()

if __name__ == '__main__':
    email = sys.argv[1] if len(sys.argv) > 1 else 'demo@evnthub.com'
    update_user_to_host(email)

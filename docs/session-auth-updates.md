# Authentication & Signup Flow Updates

**Session Date:** January 27, 2026
**Branch:** dev2

---

## Summary

This session implemented significant changes to the authentication and signup flow, including email verification with codes, Google OAuth improvements, and a new signup choice page.

---

## Changes Made

### 1. Block "admin" in Usernames

**Files Modified:**
- `front-main/components/Pages/SignUp/SignUp.tsx` - Frontend validation
- `backend/app/api/endpoints/auth.py` - `/check-username` endpoint
- `backend/app/services/auth.py` - `register_user` and `register_google_user` functions

**Behavior:** Any username containing "admin" (e.g., "admin", "admin123", "myadmin") is now rejected.

---

### 2. Google Login - Reject If No Account Exists

**Files Modified:**
- `backend/app/services/auth.py` - `authenticate_google_user` now throws 404 if no account
- `front-main/components/Pages/Login/Login.tsx` - Handles 404 error with message

**Behavior:** Google login only works for existing accounts. New users must sign up first.

---

### 3. Google Signup Flow (Username + Terms Only, No Password)

**Files Modified:**
- `backend/app/api/endpoints/auth.py` - Added `/auth/google/signup` endpoint
- `backend/app/schemas/token.py` - Added `GoogleSignupRequest` schema
- `backend/app/services/auth.py` - Added `register_google_user` function
- `front-main/services/authService.ts` - Added `signupWithGoogle` method
- `front-main/components/Pages/SignUp/SignUp.tsx` - Simplified Google signup UI

**Behavior:**
- Google signup shows simplified form (Google info, username, terms checkbox)
- No password field - users can set password later via "Forgot Password"
- Note displayed: "You can set a password later using Forgot Password"

---

### 4. Email Verification with 6-Digit Code After Step 1

**Backend Files Modified:**
- `backend/app/services/auth.py`:
  - Added `generate_verification_code()` - generates 6-digit code
  - Added `verify_email_code()` - verifies code and returns user
  - Added `resend_verification_code()` - resends new code
  - Modified `register_user()` - sends code instead of link
- `backend/app/services/email.py` - Added `send_verification_code_email()`
- `backend/app/api/endpoints/auth.py`:
  - Added `/auth/verify-code` endpoint (returns tokens for auto-login)
  - Updated `/auth/resend-verification` to use codes
- `backend/app/schemas/user.py` - Added `VerifyCodeRequest` schema

**Frontend Files Modified:**
- `front-main/services/authService.ts`:
  - Added `verifyCode()` - verifies code and stores tokens
  - Added `resendVerificationCode()`
- `front-main/components/Pages/SignUp/SignUp.tsx`:
  - Registration now happens at Step 1 (not at the end)
  - Shows 6-digit code input UI after registration
  - Auto-login after successful verification
  - Steps 2-4 update user profile (user is already logged in)

**New Flow:**
1. User fills Step 1 (credentials) → clicks "Next"
2. Backend creates account, sends 6-digit code to email
3. User enters code in UI
4. Code verified → user auto-logged in → proceeds to Step 2
5. Steps 2-4 update profile
6. Complete → redirect to events

---

### 5. New Signup Choice Page

**Files Created:**
- `front-main/components/Pages/SignUpChoice/SignUpChoice.tsx`
- `front-main/components/Pages/SignUpChoice/index.ts`

**Files Modified:**
- `front-main/types.ts` - Added `'signupchoice'` to PageType
- `front-main/App.tsx` - Added SignUpChoice page rendering
- `front-main/components/Home/HomeHeader.tsx`:
  - Removed hover dropdown from "Get Started"
  - Button now goes directly to `signupchoice`
  - Mobile menu updated
- `front-main/components/Pages/Login/Login.tsx` - "Sign up" → `signupchoice`
- `front-main/components/Home/HeroSection.tsx` - "Join the Network" → `signupchoice`
- `front-main/components/Pages/VerifyEmail/VerifyEmail.tsx` - "Create New Account" → `signupchoice`

**New Flow:**
1. "Get Started" or "Sign up" → **SignUpChoice page**
2. Choose "For University" → UniSignUp flow
3. Choose "For Professional" → SignUp flow

---

## Testing Checklist

### Google Login (Existing Account)
- [ ] Login with Google for existing account works
- [ ] Login with Google for non-existing account shows error message

### Google Signup
- [ ] Google signup shows simplified form (no password fields)
- [ ] Username validation works (including "admin" check)
- [ ] Terms checkbox required
- [ ] Account created successfully

### Regular Signup with Email Verification
- [ ] Step 1 → registration → verification code sent
- [ ] 6-digit code input UI appears
- [ ] Correct code → auto-login → proceeds to Step 2
- [ ] Invalid code → error message
- [ ] Resend code works
- [ ] Steps 2-4 work (profile update)
- [ ] Complete → redirect to events

### Username Validation
- [ ] Usernames with "admin" rejected (e.g., "admin", "myadmin123")
- [ ] Error message shown

### Signup Choice Page
- [ ] "Get Started" button goes to choice page
- [ ] "Sign up" link in login goes to choice page
- [ ] "For University" → UniSignUp
- [ ] "For Professional" → SignUp

---

## Database Accounts (for testing)

### Seeded Admin Accounts (created by seed scripts, available on any fresh deploy)

| Email | Username | Password | User Type | University |
|-------|----------|----------|-----------|------------|
| superadmin@evnt.uz | superadmin | Superadmin@1234 | super_admin | — |
| admin@centralasian.uz | cau_admin | Admin@1234 | uni_admin | Central Asian University |
| admin@webster.edu | webster_admin | Admin@1234 | uni_admin | Webster University |
| admin@wiut.uz | wiut_admin | Admin@1234 | uni_admin | WIUT |

**Seed command:** `cd backend && python -m app.db.seed_all`

---

## Running the Project

```bash
# Frontend (already running)
cd front-main && npm run dev
# http://localhost:3000

# Backend
cd backend
source venv/bin/activate
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
# http://localhost:8000
```

---

## Notes

- Email verification codes expire in **15 minutes**
- Google users have no password set initially - they must use "Forgot Password" to set one
- The old link-based email verification (`/verify-email/{token}`) still exists for backward compatibility

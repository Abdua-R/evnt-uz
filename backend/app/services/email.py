"""
Email service for sending transactional emails
Uses Gmail SMTP for sending emails
"""
import smtplib
import ssl
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Optional
import logging

from app.core.config import settings

logger = logging.getLogger(__name__)


class EmailService:
    """Email service using Gmail SMTP"""

    @staticmethod
    def send_email(
        to_email: str,
        subject: str,
        html_content: str,
        plain_content: Optional[str] = None
    ) -> bool:
        """
        Send an email via Gmail SMTP

        Args:
            to_email: Recipient email address
            subject: Email subject
            html_content: HTML content of the email
            plain_content: Plain text content (fallback)

        Returns:
            True if email sent successfully, False otherwise
        """
        try:
            # Create message
            message = MIMEMultipart("alternative")
            message["Subject"] = subject
            message["From"] = f"{settings.EMAILS_FROM_NAME} <{settings.EMAILS_FROM_EMAIL}>"
            message["To"] = to_email

            # Add plain text part (fallback)
            if plain_content:
                part1 = MIMEText(plain_content, "plain")
                message.attach(part1)

            # Add HTML part
            part2 = MIMEText(html_content, "html")
            message.attach(part2)

            # Create secure SSL context
            context = ssl.create_default_context()

            # Send email
            with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT) as server:
                server.starttls(context=context)
                server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
                server.sendmail(
                    settings.EMAILS_FROM_EMAIL,
                    to_email,
                    message.as_string()
                )

            logger.info(f"Email sent successfully to {to_email}")
            return True

        except smtplib.SMTPAuthenticationError as e:
            logger.error(f"SMTP Authentication failed: {e}")
            return False
        except smtplib.SMTPException as e:
            logger.error(f"SMTP error sending email to {to_email}: {e}")
            return False
        except Exception as e:
            logger.error(f"Unexpected error sending email to {to_email}: {e}")
            return False

    @staticmethod
    def send_password_reset_email(
        to_email: str,
        first_name: str,
        reset_token: str,
        frontend_url: str = settings.FRONTEND_URL
    ) -> bool:
        """
        Send password reset email with reset link

        Args:
            to_email: User's email address
            first_name: User's first name for personalization
            reset_token: The password reset token
            frontend_url: Frontend URL for building reset link

        Returns:
            True if email sent successfully, False otherwise
        """
        reset_link = f"{frontend_url}/reset-password?token={reset_token}"

        subject = "Reset Your Evnt.uz Password"

        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f7; color: #1a1a1a; margin: 0; padding: 40px 20px;">
            <div style="max-width: 500px; margin: 0 auto; background-color: #ffffff; border-radius: 24px; padding: 40px; box-shadow: 0 4px 24px rgba(0,0,0,0.08); border: 1px solid #e5e5e5;">
                <div style="text-align: center; margin-bottom: 30px;">
                    <h1 style="color: #1a1a1a; font-size: 28px; margin: 0;">EVNT<span style="color: #FF0000;">.</span>UZ</h1>
                </div>

                <h2 style="color: #1a1a1a; font-size: 22px; margin-bottom: 20px;">Password Reset Request</h2>

                <p style="color: #666666; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
                    Hi {first_name},
                </p>

                <p style="color: #666666; font-size: 16px; line-height: 1.6; margin-bottom: 30px;">
                    You requested to reset your password. Click the button below to set a new password:
                </p>

                <div style="text-align: center; margin-bottom: 30px;">
                    <a href="{reset_link}" style="display: inline-block; background-color: #FF0000; color: #ffffff; text-decoration: none; padding: 14px 40px; border-radius: 12px; font-weight: 600; font-size: 16px;">
                        Reset Password
                    </a>
                </div>

                <p style="color: #999999; font-size: 14px; line-height: 1.6; margin-bottom: 20px;">
                    This link will expire in {settings.PASSWORD_RESET_TOKEN_EXPIRE_MINUTES} minutes.
                </p>

                <p style="color: #999999; font-size: 14px; line-height: 1.6; margin-bottom: 20px;">
                    If you didn't request this password reset, you can safely ignore this email. Your password will remain unchanged.
                </p>

                <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 30px 0;">

                <p style="color: #999999; font-size: 12px; text-align: center;">
                    If the button doesn't work, copy and paste this link into your browser:<br>
                    <a href="{reset_link}" style="color: #FF0000; word-break: break-all;">{reset_link}</a>
                </p>
            </div>
        </body>
        </html>
        """

        plain_content = f"""
Hi {first_name},

You requested to reset your password. Click the link below to set a new password:

{reset_link}

This link will expire in {settings.PASSWORD_RESET_TOKEN_EXPIRE_MINUTES} minutes.

If you didn't request this password reset, you can safely ignore this email.

- Evnt.uz Team
        """

        return EmailService.send_email(to_email, subject, html_content, plain_content)

    @staticmethod
    def send_verification_email(
        to_email: str,
        first_name: str,
        verification_token: str,
        frontend_url: str = settings.FRONTEND_URL
    ) -> bool:
        """
        Send email verification email (for future use)

        Args:
            to_email: User's email address
            first_name: User's first name
            verification_token: Email verification token
            frontend_url: Frontend URL

        Returns:
            True if email sent successfully, False otherwise
        """
        verify_link = f"{frontend_url}/verify-email?token={verification_token}"

        subject = "Verify Your Evnt.uz Email"

        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f7; color: #1a1a1a; margin: 0; padding: 40px 20px;">
            <div style="max-width: 500px; margin: 0 auto; background-color: #ffffff; border-radius: 24px; padding: 40px; box-shadow: 0 4px 24px rgba(0,0,0,0.08); border: 1px solid #e5e5e5;">
                <div style="text-align: center; margin-bottom: 30px;">
                    <h1 style="color: #1a1a1a; font-size: 28px; margin: 0;">EVNT<span style="color: #FF0000;">.</span>UZ</h1>
                </div>

                <h2 style="color: #1a1a1a; font-size: 22px; margin-bottom: 20px;">Verify Your Email</h2>

                <p style="color: #666666; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
                    Hi {first_name},
                </p>

                <p style="color: #666666; font-size: 16px; line-height: 1.6; margin-bottom: 30px;">
                    Thank you for signing up! Please verify your email address by clicking the button below:
                </p>

                <div style="text-align: center; margin-bottom: 30px;">
                    <a href="{verify_link}" style="display: inline-block; background-color: #FF0000; color: #ffffff; text-decoration: none; padding: 14px 40px; border-radius: 12px; font-weight: 600; font-size: 16px;">
                        Verify Email
                    </a>
                </div>

                <p style="color: #999999; font-size: 14px; line-height: 1.6;">
                    If you didn't create an account with Evnt.uz, you can safely ignore this email.
                </p>

                <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 30px 0;">

                <p style="color: #999999; font-size: 12px; text-align: center;">
                    If the button doesn't work, copy and paste this link into your browser:<br>
                    <a href="{verify_link}" style="color: #FF0000; word-break: break-all;">{verify_link}</a>
                </p>
            </div>
        </body>
        </html>
        """

        plain_content = f"""
Hi {first_name},

Thank you for signing up! Please verify your email address by clicking the link below:

{verify_link}

If you didn't create an account with Evnt.uz, you can safely ignore this email.

- Evnt.uz Team
        """

        return EmailService.send_email(to_email, subject, html_content, plain_content)

    @staticmethod
    def send_verification_code_email(
        to_email: str,
        first_name: str,
        verification_code: str
    ) -> bool:
        """
        Send email verification code (6-digit code)

        Args:
            to_email: User's email address
            first_name: User's first name
            verification_code: 6-digit verification code

        Returns:
            True if email sent successfully, False otherwise
        """
        subject = "Your Evnt.uz Verification Code"

        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f7; color: #1a1a1a; margin: 0; padding: 40px 20px;">
            <div style="max-width: 500px; margin: 0 auto; background-color: #ffffff; border-radius: 24px; padding: 40px; box-shadow: 0 4px 24px rgba(0,0,0,0.08); border: 1px solid #e5e5e5;">
                <div style="text-align: center; margin-bottom: 30px;">
                    <h1 style="color: #1a1a1a; font-size: 28px; margin: 0;">EVNT<span style="color: #FF0000;">.</span>UZ</h1>
                </div>

                <h2 style="color: #1a1a1a; font-size: 22px; margin-bottom: 20px;">Verify Your Email</h2>

                <p style="color: #666666; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
                    Hi {first_name},
                </p>

                <p style="color: #666666; font-size: 16px; line-height: 1.6; margin-bottom: 30px;">
                    Thank you for signing up! Use the code below to verify your email address:
                </p>

                <div style="text-align: center; margin-bottom: 30px;">
                    <div style="display: inline-block; background-color: #FF0000; padding: 20px 40px; border-radius: 12px;">
                        <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #ffffff;">{verification_code}</span>
                    </div>
                </div>

                <p style="color: #999999; font-size: 14px; line-height: 1.6; margin-bottom: 20px;">
                    This code expires in 15 minutes.
                </p>

                <p style="color: #999999; font-size: 14px; line-height: 1.6;">
                    If you didn't create an account with Evnt.uz, you can safely ignore this email.
                </p>

                <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 30px 0;">

                <p style="color: #999999; font-size: 12px; text-align: center;">
                    © 2026 Evnt.uz Team
                </p>
            </div>
        </body>
        </html>
        """

        plain_content = f"""
Hi {first_name},

Thank you for signing up! Use the code below to verify your email address:

{verification_code}

This code expires in 15 minutes.

If you didn't create an account with Evnt.uz, you can safely ignore this email.

- Evnt.uz Team
        """

        return EmailService.send_email(to_email, subject, html_content, plain_content)

    @staticmethod
    def _build_email_template(
        title: str,
        greeting_name: str,
        content_paragraphs: list[str],
        button_text: str = None,
        button_url: str = None,
        footer_note: str = None
    ) -> str:
        """
        Build a styled Evnt.uz email template (DRY helper)

        Args:
            title: Email title/heading
            greeting_name: User's name for greeting
            content_paragraphs: List of paragraph strings
            button_text: Optional CTA button text
            button_url: Optional CTA button URL
            footer_note: Optional footer note text
        """
        content_html = "".join([
            f'<p style="color: #666666; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">{p}</p>'
            for p in content_paragraphs
        ])

        button_section = ""
        if button_text and button_url:
            button_section = f'''
                <div style="text-align: center; margin-bottom: 30px;">
                    <a href="{button_url}" style="display: inline-block; background-color: #FF0000; color: #ffffff; text-decoration: none; padding: 14px 40px; border-radius: 12px; font-weight: 600; font-size: 16px;">
                        {button_text}
                    </a>
                </div>
            '''

        footer_section = ""
        if footer_note:
            footer_section = f'''
                <p style="color: #999999; font-size: 14px; line-height: 1.6; margin-bottom: 20px;">
                    {footer_note}
                </p>
            '''

        return f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f7; color: #1a1a1a; margin: 0; padding: 40px 20px;">
            <div style="max-width: 500px; margin: 0 auto; background-color: #ffffff; border-radius: 24px; padding: 40px; box-shadow: 0 4px 24px rgba(0,0,0,0.08); border: 1px solid #e5e5e5;">
                <div style="text-align: center; margin-bottom: 30px;">
                    <h1 style="color: #1a1a1a; font-size: 28px; margin: 0;">EVNT<span style="color: #FF0000;">.</span>UZ</h1>
                </div>

                <h2 style="color: #1a1a1a; font-size: 22px; margin-bottom: 20px;">{title}</h2>

                <p style="color: #666666; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
                    Hi {greeting_name},
                </p>

                {content_html}

                {button_section}

                {footer_section}

                <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 30px 0;">

                <p style="color: #999999; font-size: 12px; text-align: center;">
                    © 2026 Evnt.uz Team
                </p>
            </div>
        </body>
        </html>
        """

    # ==================== ACCOUNT DELETION EMAILS ====================

    @staticmethod
    def send_account_deletion_code_email(
        to_email: str,
        first_name: str,
        deletion_code: str
    ) -> bool:
        """
        Send account deletion verification code email.
        """
        subject = "Account Deletion Confirmation — Evnt.uz"

        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f7; color: #1a1a1a; margin: 0; padding: 40px 20px;">
            <div style="max-width: 500px; margin: 0 auto; background-color: #ffffff; border-radius: 24px; padding: 40px; box-shadow: 0 4px 24px rgba(0,0,0,0.08); border: 1px solid #e5e5e5;">
                <div style="text-align: center; margin-bottom: 30px;">
                    <h1 style="color: #1a1a1a; font-size: 28px; margin: 0;">EVNT<span style="color: #FF0000;">.</span>UZ</h1>
                </div>

                <h2 style="color: #FF0000; font-size: 22px; margin-bottom: 20px;">Account Deletion Request</h2>

                <p style="color: #666666; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
                    Hi {first_name},
                </p>

                <p style="color: #666666; font-size: 16px; line-height: 1.6; margin-bottom: 20px;">
                    You have requested to <strong>permanently delete</strong> your Evnt.uz account. This action is <strong>irreversible</strong> — all your data, events, connections, and profile information will be permanently removed.
                </p>

                <p style="color: #666666; font-size: 16px; line-height: 1.6; margin-bottom: 30px;">
                    To confirm the deletion, enter this code:
                </p>

                <div style="text-align: center; margin-bottom: 30px;">
                    <div style="display: inline-block; background-color: #FF0000; padding: 20px 40px; border-radius: 12px;">
                        <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #ffffff;">{deletion_code}</span>
                    </div>
                </div>

                <p style="color: #999999; font-size: 14px; line-height: 1.6; margin-bottom: 20px;">
                    This code expires in 15 minutes.
                </p>

                <p style="color: #FF0000; font-size: 14px; line-height: 1.6; font-weight: 600; margin-bottom: 20px;">
                    If you did not request this, please ignore this email. Your account will remain safe.
                </p>

                <hr style="border: none; border-top: 1px solid #e5e5e5; margin: 30px 0;">

                <p style="color: #999999; font-size: 12px; text-align: center;">
                    &copy; 2026 Evnt.uz Team
                </p>
            </div>
        </body>
        </html>
        """

        plain_content = f"""
Hi {first_name},

You have requested to permanently delete your Evnt.uz account. This action is irreversible — all your data will be permanently removed.

Your account deletion code: {deletion_code}

This code expires in 15 minutes.

If you did not request this, please ignore this email. Your account will remain safe.

- Evnt.uz Team
        """

        return EmailService.send_email(to_email, subject, html_content, plain_content)

    # ==================== EVENT EMAILS ====================

    @staticmethod
    def send_event_registration_email(
        to_email: str,
        user_name: str,
        event_title: str,
        event_date: str,
        event_location: str,
        event_url: str,
        frontend_url: str = settings.FRONTEND_URL,
        requires_approval: bool = False
    ) -> bool:
        """Send confirmation email when user registers for an event"""
        if requires_approval:
            # Pending approval version
            html_content = EmailService._build_email_template(
                title="Registration Submitted",
                greeting_name=user_name,
                content_paragraphs=[
                    f"Your registration for <strong>{event_title}</strong> has been submitted!",
                    f"<strong>Date:</strong> {event_date}<br><strong>Location:</strong> {event_location}",
                    "<strong>Status:</strong> Pending Approval",
                    "The event organizer will review your registration and you'll be notified once approved."
                ],
                button_text="View Event",
                button_url=f"{frontend_url}/events/{event_url}",
                footer_note="You will receive another email once your registration is approved."
            )

            plain_content = f"""
Hi {user_name},

Your registration for {event_title} has been submitted!

Date: {event_date}
Location: {event_location}
Status: Pending Approval

The event organizer will review your registration and you'll be notified once approved.

- Evnt.uz Team
            """

            subject = f"Registration Pending: {event_title}"
        else:
            # Confirmed version
            html_content = EmailService._build_email_template(
                title="Registration Confirmed!",
                greeting_name=user_name,
                content_paragraphs=[
                    f"You've successfully registered for <strong>{event_title}</strong>!",
                    f"<strong>Date:</strong> {event_date}<br><strong>Location:</strong> {event_location}",
                    "We look forward to seeing you there!"
                ],
                button_text="View Event",
                button_url=f"{frontend_url}/events/{event_url}"
            )

            plain_content = f"""
Hi {user_name},

You've successfully registered for {event_title}!

Date: {event_date}
Location: {event_location}

We look forward to seeing you there!

- Evnt.uz Team
            """

            subject = f"Registration Confirmed: {event_title}"

        return EmailService.send_email(
            to_email,
            subject,
            html_content,
            plain_content
        )

    @staticmethod
    def send_organizer_registration_notification(
        to_email: str,
        organizer_name: str,
        attendee_name: str,
        attendee_email: str,
        event_title: str,
        registration_count: int,
        event_url: str,
        frontend_url: str = settings.FRONTEND_URL,
        requires_approval: bool = False
    ) -> bool:
        """Notify event organizer when someone registers for their event"""
        if requires_approval:
            # Approval required - show pending registration
            title = "New Registration Request!"
            subject = f"Pending Approval: {event_title}"
            action_text = "This registration requires your approval."
            button_text = "Review & Approve"
            button_url = f"{frontend_url}/dashboard"  # Link to dashboard for approval
        else:
            # Auto-approved registration
            title = "New Registration!"
            subject = f"New Registration: {event_title}"
            action_text = ""
            button_text = "View Registrations"
            button_url = f"{frontend_url}/events/{event_url}"

        content_paragraphs = [
            f"<strong>{attendee_name}</strong> ({attendee_email}) has registered for your event <strong>{event_title}</strong>.",
        ]
        if requires_approval:
            content_paragraphs.append(action_text)
        else:
            content_paragraphs.append(f"Total registrations: <strong>{registration_count}</strong>")

        html_content = EmailService._build_email_template(
            title=title,
            greeting_name=organizer_name,
            content_paragraphs=content_paragraphs,
            button_text=button_text,
            button_url=button_url
        )

        plain_approval_text = f"\n{action_text}" if requires_approval else f"\nTotal registrations: {registration_count}"
        plain_content = f"""
Hi {organizer_name},

{attendee_name} ({attendee_email}) has registered for your event "{event_title}".
{plain_approval_text}

- Evnt.uz Team
        """

        return EmailService.send_email(
            to_email,
            subject,
            html_content,
            plain_content
        )

    @staticmethod
    def send_event_cancelled_email(
        to_email: str,
        user_name: str,
        event_title: str,
        event_date: str,
        cancellation_reason: str = None,
        frontend_url: str = settings.FRONTEND_URL
    ) -> bool:
        """Notify registrants when an event is cancelled"""
        reason_text = f"<br><br><strong>Reason:</strong> {cancellation_reason}" if cancellation_reason else ""

        html_content = EmailService._build_email_template(
            title="Event Cancelled",
            greeting_name=user_name,
            content_paragraphs=[
                f"We're sorry to inform you that <strong>{event_title}</strong> scheduled for {event_date} has been cancelled.{reason_text}",
                "We apologize for any inconvenience this may cause."
            ],
            button_text="Browse Events",
            button_url=f"{frontend_url}/events"
        )

        plain_content = f"""
Hi {user_name},

We're sorry to inform you that "{event_title}" scheduled for {event_date} has been cancelled.
{f"Reason: {cancellation_reason}" if cancellation_reason else ""}

We apologize for any inconvenience this may cause.

- Evnt.uz Team
        """

        return EmailService.send_email(
            to_email,
            f"Event Cancelled: {event_title}",
            html_content,
            plain_content
        )

    @staticmethod
    def send_event_updated_email(
        to_email: str,
        user_name: str,
        event_title: str,
        changes_summary: str,
        event_url: str,
        frontend_url: str = settings.FRONTEND_URL
    ) -> bool:
        """Notify registrants when event details are updated"""
        html_content = EmailService._build_email_template(
            title="Event Updated",
            greeting_name=user_name,
            content_paragraphs=[
                f"The event <strong>{event_title}</strong> you registered for has been updated.",
                f"<strong>Changes:</strong><br>{changes_summary}",
                "Please review the updated event details."
            ],
            button_text="View Event",
            button_url=f"{frontend_url}/events/{event_url}"
        )

        plain_content = f"""
Hi {user_name},

The event "{event_title}" you registered for has been updated.

Changes:
{changes_summary}

Please review the updated event details.

- Evnt.uz Team
        """

        return EmailService.send_email(
            to_email,
            f"Event Updated: {event_title}",
            html_content,
            plain_content
        )

    @staticmethod
    def send_event_reminder_email(
        to_email: str,
        user_name: str,
        event_title: str,
        event_date: str,
        event_location: str,
        time_until: str,
        event_url: str,
        frontend_url: str = settings.FRONTEND_URL
    ) -> bool:
        """Send reminder email before event starts (24h or 1h)"""
        html_content = EmailService._build_email_template(
            title=f"Reminder: Event in {time_until}",
            greeting_name=user_name,
            content_paragraphs=[
                f"This is a reminder that <strong>{event_title}</strong> starts in {time_until}!",
                f"<strong>Date:</strong> {event_date}<br><strong>Location:</strong> {event_location}",
                "Don't forget to attend!"
            ],
            button_text="View Event",
            button_url=f"{frontend_url}/events/{event_url}"
        )

        plain_content = f"""
Hi {user_name},

This is a reminder that "{event_title}" starts in {time_until}!

Date: {event_date}
Location: {event_location}

Don't forget to attend!

- Evnt.uz Team
        """

        return EmailService.send_email(
            to_email,
            f"Reminder: {event_title} in {time_until}",
            html_content,
            plain_content
        )

    # ==================== CONNECTION EMAILS ====================

    @staticmethod
    def send_connection_request_email(
        to_email: str,
        receiver_name: str,
        sender_name: str,
        sender_profile_url: str,
        frontend_url: str = settings.FRONTEND_URL
    ) -> bool:
        """Notify user when someone sends them a connection request"""
        html_content = EmailService._build_email_template(
            title="New Connection Request",
            greeting_name=receiver_name,
            content_paragraphs=[
                f"<strong>{sender_name}</strong> wants to connect with you on Evnt.uz!",
                "Accept their request to start networking."
            ],
            button_text="View Request",
            button_url=f"{frontend_url}/connections"
        )

        plain_content = f"""
Hi {receiver_name},

{sender_name} wants to connect with you on Evnt.uz!

Accept their request to start networking.

View request: {frontend_url}/connections

- Evnt.uz Team
        """

        return EmailService.send_email(
            to_email,
            f"Connection Request from {sender_name}",
            html_content,
            plain_content
        )

    @staticmethod
    def send_connection_accepted_email(
        to_email: str,
        sender_name: str,
        accepter_name: str,
        accepter_profile_url: str,
        frontend_url: str = settings.FRONTEND_URL
    ) -> bool:
        """Notify user when their connection request is accepted"""
        html_content = EmailService._build_email_template(
            title="Connection Accepted!",
            greeting_name=sender_name,
            content_paragraphs=[
                f"<strong>{accepter_name}</strong> accepted your connection request!",
                "You can now network and stay connected."
            ],
            button_text="View Profile",
            button_url=f"{frontend_url}/profile/{accepter_profile_url}"
        )

        plain_content = f"""
Hi {sender_name},

{accepter_name} accepted your connection request!

You can now network and stay connected.

- Evnt.uz Team
        """

        return EmailService.send_email(
            to_email,
            f"{accepter_name} accepted your connection request",
            html_content,
            plain_content
        )

    # ==================== ACCOUNT EMAILS ====================

    @staticmethod
    def send_account_approved_email(
        to_email: str,
        user_name: str,
        user_type: str,
        frontend_url: str = settings.FRONTEND_URL
    ) -> bool:
        """Notify user when their account is approved by admin"""
        user_type_display = {
            'student': 'Student',
            'unihost': 'University Host',
            'host': 'Event Host'
        }.get(user_type, user_type.title())

        html_content = EmailService._build_email_template(
            title="Account Approved!",
            greeting_name=user_name,
            content_paragraphs=[
                f"Great news! Your {user_type_display} account has been approved.",
                "You now have full access to all features available to your account type.",
                "Start exploring events and connecting with others!"
            ],
            button_text="Go to Dashboard",
            button_url=f"{frontend_url}/dashboard"
        )

        plain_content = f"""
Hi {user_name},

Great news! Your {user_type_display} account has been approved.

You now have full access to all features available to your account type.

Start exploring events and connecting with others!

- Evnt.uz Team
        """

        return EmailService.send_email(
            to_email,
            "Your Evnt.uz Account Has Been Approved!",
            html_content,
            plain_content
        )

    @staticmethod
    def send_account_rejected_email(
        to_email: str,
        user_name: str,
        rejection_reason: str = None,
        frontend_url: str = settings.FRONTEND_URL
    ) -> bool:
        """Notify user when their account/affiliation request is rejected"""
        reason_text = f"<br><br><strong>Reason:</strong> {rejection_reason}" if rejection_reason else ""

        html_content = EmailService._build_email_template(
            title="Account Request Update",
            greeting_name=user_name,
            content_paragraphs=[
                f"We regret to inform you that your account verification request has not been approved at this time.{reason_text}",
                "If you believe this was a mistake, please contact the university administrator or try again with updated information."
            ],
            button_text="Contact Support",
            button_url=f"{frontend_url}/support"
        )

        plain_content = f"""
Hi {user_name},

We regret to inform you that your account verification request has not been approved at this time.
{f"Reason: {rejection_reason}" if rejection_reason else ""}

If you believe this was a mistake, please contact the university administrator.

- Evnt.uz Team
        """

        return EmailService.send_email(
            to_email,
            "Your Evnt.uz Account Request Update",
            html_content,
            plain_content
        )

    # ==================== SPEAKER EMAILS ====================

    @staticmethod
    def send_speaker_invitation_email(
        to_email: str,
        speaker_name: str,
        event_title: str,
        event_date,
        event_location: str,
        organizer_name: str,
        role: str = None,
        topic: str = None,
        custom_message: str = None,
        frontend_url: str = settings.FRONTEND_URL
    ) -> bool:
        """
        Send invitation email to a speaker when they're added to an event.

        Args:
            to_email: Speaker's email address
            speaker_name: Speaker's name
            event_title: Title of the event
            event_date: Event date/time
            event_location: Event location
            organizer_name: Name of the person inviting the speaker
            role: Speaker's role (e.g., "Keynote Speaker", "Panelist")
            topic: What they'll be speaking about
            custom_message: Optional custom message from organizer
            frontend_url: Frontend URL
        """
        # Format date
        if hasattr(event_date, 'strftime'):
            formatted_date = event_date.strftime("%B %d, %Y at %I:%M %p")
        else:
            formatted_date = str(event_date)

        # Build role and topic info
        role_info = f"<br><strong>Role:</strong> {role}" if role else ""
        topic_info = f"<br><strong>Topic:</strong> {topic}" if topic else ""
        custom_msg = f"<br><br><strong>Message from organizer:</strong><br><em>{custom_message}</em>" if custom_message else ""

        html_content = EmailService._build_email_template(
            title="You're Invited to Speak!",
            greeting_name=speaker_name,
            content_paragraphs=[
                f"<strong>{organizer_name}</strong> has invited you to speak at <strong>{event_title}</strong>!",
                f"<strong>Date:</strong> {formatted_date}<br><strong>Location:</strong> {event_location}{role_info}{topic_info}{custom_msg}",
                "We would be honored to have you as a speaker at this event. Please respond to confirm your participation."
            ],
            button_text="View Event",
            button_url=f"{frontend_url}/events",
            footer_note="Please respond to this invitation by contacting the event organizer."
        )

        plain_content = f"""
Hi {speaker_name},

{organizer_name} has invited you to speak at "{event_title}"!

Event Details:
- Date: {formatted_date}
- Location: {event_location}
{f"- Role: {role}" if role else ""}
{f"- Topic: {topic}" if topic else ""}

{f"Message from organizer: {custom_message}" if custom_message else ""}

We would be honored to have you as a speaker at this event. Please respond to confirm your participation.

- Evnt.uz Team
        """

        return EmailService.send_email(
            to_email,
            f"Speaker Invitation: {event_title}",
            html_content,
            plain_content
        )

    # ==================== REGISTRATION APPROVAL EMAILS ====================

    @staticmethod
    def send_registration_approved_email(
        to_email: str,
        user_name: str,
        event_title: str,
        event_date: str,
        event_location: str,
        event_url: str = "",
        frontend_url: str = settings.FRONTEND_URL
    ) -> bool:
        """Send email when registration is approved by organizer."""
        html_content = EmailService._build_email_template(
            title="Registration Approved!",
            greeting_name=user_name,
            content_paragraphs=[
                f"Great news! Your registration for <strong>{event_title}</strong> has been approved.",
                f"<strong>Date:</strong> {event_date}<br><strong>Location:</strong> {event_location}",
                "You're all set to attend! We'll send you a reminder closer to the event date."
            ],
            button_text="View Event",
            button_url=f"{frontend_url}/event/{event_url}" if event_url else f"{frontend_url}/events",
            footer_note="If you can no longer attend, please cancel your registration so others can join."
        )

        plain_content = f"""
Hi {user_name},

Great news! Your registration for "{event_title}" has been approved.

Event Details:
- Date: {event_date}
- Location: {event_location}

You're all set to attend!

- Evnt.uz Team
        """

        return EmailService.send_email(
            to_email,
            f"Registration Approved: {event_title}",
            html_content,
            plain_content
        )

    @staticmethod
    def send_registration_rejected_email(
        to_email: str,
        user_name: str,
        event_title: str,
        reason: str = None,
        frontend_url: str = settings.FRONTEND_URL
    ) -> bool:
        """Send email when registration is rejected by organizer."""
        reason_text = f"<br><br><strong>Reason:</strong> {reason}" if reason else ""
        reason_plain = f"\nReason: {reason}" if reason else ""

        html_content = EmailService._build_email_template(
            title="Registration Update",
            greeting_name=user_name,
            content_paragraphs=[
                f"We regret to inform you that your registration for <strong>{event_title}</strong> could not be approved at this time.{reason_text}",
                "Please feel free to browse other events on our platform."
            ],
            button_text="Browse Events",
            button_url=f"{frontend_url}/allevents",
            footer_note="If you have questions, please contact the event organizer."
        )

        plain_content = f"""
Hi {user_name},

We regret to inform you that your registration for "{event_title}" could not be approved at this time.{reason_plain}

Please feel free to browse other events on our platform.

- Evnt.uz Team
        """

        return EmailService.send_email(
            to_email,
            f"Registration Update: {event_title}",
            html_content,
            plain_content
        )

    @staticmethod
    def send_registration_cancelled_email(
        to_email: str,
        user_name: str,
        event_title: str,
        event_date: str,
        frontend_url: str = settings.FRONTEND_URL
    ) -> bool:
        """Send confirmation email when user cancels their registration."""
        html_content = EmailService._build_email_template(
            title="Registration Cancelled",
            greeting_name=user_name,
            content_paragraphs=[
                f"Your registration for <strong>{event_title}</strong> has been cancelled.",
                f"<strong>Event Date:</strong> {event_date}",
                "If this was a mistake, you can register again (subject to availability)."
            ],
            button_text="Browse Events",
            button_url=f"{frontend_url}/allevents",
            footer_note="We hope to see you at another event soon!"
        )

        plain_content = f"""
Hi {user_name},

Your registration for "{event_title}" has been cancelled.

Event Date: {event_date}

If this was a mistake, you can register again (subject to availability).

- Evnt.uz Team
        """

        return EmailService.send_email(
            to_email,
            f"Registration Cancelled: {event_title}",
            html_content,
            plain_content
        )

    @staticmethod
    def send_spot_opened_email(
        to_email: str,
        user_name: str,
        event_title: str,
        event_date: str,
        spots_available: int,
        event_url: str = "",
        frontend_url: str = settings.FRONTEND_URL
    ) -> bool:
        """Send email to subscribers when a spot opens up for an event."""
        spots_text = f"{spots_available} spot{'s' if spots_available > 1 else ''} now available"

        html_content = EmailService._build_email_template(
            title="A Spot Just Opened Up!",
            greeting_name=user_name,
            content_paragraphs=[
                f"Good news! A spot has opened up for <strong>{event_title}</strong>.",
                f"<strong>Date:</strong> {event_date}<br><strong>Availability:</strong> {spots_text}",
                "Register now before it fills up again!"
            ],
            button_text="Register Now",
            button_url=f"{frontend_url}/event/{event_url}" if event_url else f"{frontend_url}/events",
            footer_note="You received this because you subscribed to notifications for this event."
        )

        plain_content = f"""
Hi {user_name},

Good news! A spot has opened up for "{event_title}".

Event Details:
- Date: {event_date}
- Availability: {spots_text}

Register now before it fills up again!

- Evnt.uz Team
        """

        return EmailService.send_email(
            to_email,
            f"Spot Available: {event_title}",
            html_content,
            plain_content
        )

    # ==================== BADGE & COMPETITION EMAILS ====================

    @staticmethod
    def send_badge_awarded_email(to_email: str, user_name: str, badge_name: str, badge_type: str, context_name: str):
        """Send email when a badge is awarded to a user."""
        frontend_url = settings.FRONTEND_URL

        html_content = EmailService._build_email_template(
            title="Badge Awarded!",
            greeting_name=user_name,
            content_paragraphs=[
                f"Congratulations! You've been awarded a new badge:",
                f"<strong>{badge_name}</strong>",
                f"Type: {badge_type}<br>From: {context_name}",
                "This badge is now displayed on your profile and visible to others."
            ],
            button_text="View Your Profile",
            button_url=f"{frontend_url}/profile",
            footer_note="You received this because you were awarded a badge on Evnt.uz."
        )

        plain_content = f"Hi {user_name},\n\nCongratulations! You've been awarded '{badge_name}' ({badge_type}) from {context_name}.\n\n- Evnt.uz Team"

        return EmailService.send_email(to_email, f"Badge Awarded: {badge_name}", html_content, plain_content)

    @staticmethod
    def send_competition_result_email(to_email: str, user_name: str, event_title: str, placement: str):
        """Send email when competition results are recorded."""
        frontend_url = settings.FRONTEND_URL

        html_content = EmailService._build_email_template(
            title="Competition Results",
            greeting_name=user_name,
            content_paragraphs=[
                f"The results for <strong>{event_title}</strong> have been announced!",
                f"Your placement: <strong>{placement}</strong>",
                "Check the event page for full results and any badges awarded."
            ],
            button_text="View Results",
            button_url=f"{frontend_url}/allevents",
            footer_note="You received this because you participated in this competition."
        )

        plain_content = f"Hi {user_name},\n\nResults for '{event_title}' are in! Your placement: {placement}.\n\n- Evnt.uz Team"

        return EmailService.send_email(to_email, f"Competition Results: {event_title}", html_content, plain_content)

    @staticmethod
    def send_speaker_response_email(to_email: str, organizer_name: str, speaker_name: str, event_title: str, accepted: bool):
        """Notify organizer when a speaker accepts or declines an invitation."""
        action = "accepted" if accepted else "declined"

        html_content = EmailService._build_email_template(
            title=f"Speaker {action.title()} Invitation",
            greeting_name=organizer_name,
            content_paragraphs=[
                f"<strong>{speaker_name}</strong> has <strong>{action}</strong> your invitation to speak at <strong>{event_title}</strong>.",
                "You can manage your event speakers from the event settings." if accepted else "You may want to invite another speaker for this event."
            ],
            footer_note="You received this because you're the organizer of this event."
        )

        plain_content = f"Hi {organizer_name},\n\n{speaker_name} has {action} your invitation to speak at '{event_title}'.\n\n- Evnt.uz Team"

        return EmailService.send_email(to_email, f"Speaker {action.title()}: {event_title}", html_content, plain_content)

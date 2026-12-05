
import aiosmtplib
from email.message import EmailMessage

from app.config import SMTP_EMAIL, SMTP_APP_PASSWORD, SMTP_SERVER, SMTP_PORT


async def send_otp_email(receiver_email: str, otp: str):
    message = EmailMessage()

    message["From"] = SMTP_EMAIL
    message["To"] = receiver_email
    message["Subject"] = "DocuMind AI - Password Reset OTP"

    message.set_content(
        f"""
Hello,

Your DocuMind AI password reset OTP is: {otp}

This OTP is valid for 5 minutes.

Please do not share this OTP with anyone.

If you did not request a password reset, please ignore this email.

Regards,
DocuMind AI Team
"""
    )

    await aiosmtplib.send(
        message,
        hostname=SMTP_SERVER,
        port=SMTP_PORT,
        start_tls=True,
        username=SMTP_EMAIL,
        password=SMTP_APP_PASSWORD,
    )

    return True

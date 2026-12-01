"""
Email alerts through Gmail SMTP. Credentials come from the .env file.
"""
import os
import smtplib
from email.mime.text import MIMEText
from dotenv import load_dotenv
from location_utils import generate_google_maps_link

load_dotenv()


def _send(msg):
    smtp_email = os.getenv("SMTP_EMAIL")
    smtp_password = os.getenv("SMTP_APP_PASSWORD")
    if not smtp_email or not smtp_password:
        raise Exception("Email credentials missing in .env file")
    msg['From'] = smtp_email
    with smtplib.SMTP_SSL('smtp.gmail.com', 465) as server:
        server.login(smtp_email, smtp_password)
        server.send_message(msg)


def send_emergency_alert(trusted_contact_email, user_name, latitude, longitude, nearby=None):
    maps_link = generate_google_maps_link(latitude, longitude)
    lines = [
        f"Emergency Alert: {user_name} did not respond to a safety check-in.",
        f"Last known location: {maps_link}",
    ]
    if nearby:
        lines.append("")
        lines.append("Nearby police stations and hospitals:")
        for p in nearby:
            link = generate_google_maps_link(p.get("latitude"), p.get("longitude"))
            lines.append(f"- {p.get('name')} ({p.get('type')}): {link}")
    lines.append("")
    lines.append("Please contact them immediately.")

    msg = MIMEText("\n".join(lines))
    msg['Subject'] = f"URGENT: {user_name} did not respond to a safety check-in"
    msg['To'] = trusted_contact_email
    _send(msg)


def send_checkin_prompt_email(user_email, user_name, confirm_link):
    body = (
        f"Hi {user_name},\n\nAre you safe? Tap this link within 1 minute to confirm:\n"
        f"{confirm_link}\n\nIf you do not confirm, your trusted contact will be alerted."
    )
    msg = MIMEText(body)
    msg['Subject'] = "Are you safe? Please confirm"
    msg['To'] = user_email
    _send(msg)

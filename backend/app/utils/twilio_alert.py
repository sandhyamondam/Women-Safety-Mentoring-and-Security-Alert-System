"""
SMS and voice-call alerts through Twilio.
Credentials come from the .env file:
TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER
"""
import os
from dotenv import load_dotenv
from twilio.rest import Client

load_dotenv()


def _client():
    sid = os.getenv("TWILIO_ACCOUNT_SID")
    token = os.getenv("TWILIO_AUTH_TOKEN")
    if not sid or not token or not os.getenv("TWILIO_PHONE_NUMBER"):
        raise Exception("Twilio credentials missing in .env file")
    return Client(sid, token)


def send_sms_alert(to_number, user_name, location_link):
    message = _client().messages.create(
        body=(f"EMERGENCY ALERT: {user_name} did not respond to a safety check-in. "
              f"Last known location: {location_link}. Please contact them immediately."),
        from_=os.getenv("TWILIO_PHONE_NUMBER"),
        to=to_number,
    )
    return message.sid


def send_call_alert(to_number, user_name):
    twiml = (
        f'<Response><Say voice="alice">Emergency alert. {user_name} did not respond to a '
        f'safety check-in. Please check on them immediately.</Say></Response>'
    )
    call = _client().calls.create(
        twiml=twiml, from_=os.getenv("TWILIO_PHONE_NUMBER"), to=to_number
    )
    return call.sid

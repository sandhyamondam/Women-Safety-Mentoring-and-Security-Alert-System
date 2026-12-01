# 
"""
Server-side check-in monitoring.

The first safety prompt appears after the selected interval.
The user gets 60 seconds to respond.
After a safe response, the next interval starts.
If there is no response, emergency alerts are sent.
"""

import os
import sys
import time
import uuid
from datetime import datetime, timedelta

from flask import Blueprint, request, jsonify
from apscheduler.schedulers.background import BackgroundScheduler

sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'utils'))

from email_alert import send_emergency_alert, send_checkin_prompt_email
from twilio_alert import send_sms_alert, send_call_alert
from telegram_alert import send_telegram_alert
from location_utils import generate_google_maps_link
from nearby_safe_points import get_nearby_safe_points
import anomaly


checkin_bp = Blueprint('checkin', __name__)

scheduler = BackgroundScheduler(
    job_defaults={'misfire_grace_time': 30}
)
scheduler.start()

GRACE_SECONDS = 60
SOS_GRACE_SECONDS = 10
OFFLINE_AFTER_SECONDS = 20
ANOMALY_COOLDOWN_SECONDS = 180
BASE_URL = "http://127.0.0.1:5000"

sessions = {}


def _err(e):
    return "failed: " + str(e)[:150]


def dispatch_alert(s):
    """Send email and Telegram alerts to saved contacts."""

    contacts = s.get("contacts") or [{
        "name": "Trusted contact",
        "relation": "",
        "email": s.get("trusted_email"),
        "phone": s.get("trusted_phone"),
        "telegram_chat_id": s.get("trusted_telegram_chat_id"),
    }]

    link = generate_google_maps_link(s["lat"], s["lon"])
    per_contact = []

    for c in contacts:
        label = c.get("name") or "Contact"

        if c.get("relation"):
            label += " (" + c["relation"] + ")"

        r = {"label": label}

        try:
            send_emergency_alert(
                c.get("email"),
                s["name"],
                s["lat"],
                s["lon"],
                s.get("nearby")
            )
            r["email"] = "sent"
        except Exception as e:
            r["email"] = _err(e)

        chat_id = c.get("telegram_chat_id")

        if chat_id:
            try:
                nearby = s.get("nearby") or []
                nearby_names = []

                for place in nearby:
                    if isinstance(place, dict):
                        name = place.get("name")
                        if name:
                            nearby_names.append(name)
                    elif isinstance(place, str):
                        nearby_names.append(place)

                nearby_text = (
                    "\n".join(nearby_names)
                    if nearby_names
                    else "Not available"
                )

                message = (
                    "🚨 WOMEN SAFETY EMERGENCY ALERT 🚨\n\n"
                    + s["name"]
                    + " may need help and did not confirm safety.\n\n"
                    + "Location: "
                    + link
                    + "\n\nNearby safe places:\n"
                    + nearby_text
                    + "\n\nPlease try to contact her immediately."
                )

                sent = send_telegram_alert(chat_id, message)

                r["telegram"] = (
                    "sent" if sent else "failed: Telegram returned false"
                )

            except Exception as e:
                r["telegram"] = _err(e)
        else:
            r["telegram"] = "not configured"

        # Twilio is retained but not activated in this version.
        r["sms"] = "not enabled"
        r["call"] = "not enabled"

        per_contact.append(r)

    return {"contacts": per_contact}


def remove_jobs(uid):
    """Remove all scheduled jobs belonging to a user."""

    for job_id in (
        f"prompt-{uid}",
        f"grace-{uid}",
        f"nearby-{uid}"
    ):
        try:
            scheduler.remove_job(job_id)
        except Exception:
            pass


def schedule_next_prompt(uid, s):
    """Schedule the next prompt after the selected interval."""

    if not s['active'] or s['awaiting']:
        return

    s['next_prompt_at'] = time.time() + s['interval_seconds']

    scheduler.add_job(
        prompt_job,
        'date',
        run_date=datetime.now() + timedelta(
            seconds=s['interval_seconds']
        ),
        args=[uid],
        id=f"prompt-{uid}",
        replace_existing=True
    )


def begin_prompt(uid, s, grace, reason=None):
    """Ask whether the user is safe and start the response countdown."""

    if not s['active'] or s['awaiting']:
        return

    t = time.time()

    s['awaiting'] = True
    s['prompt_no'] += 1
    s['respond_deadline'] = t + grace
    s['prompt_reason'] = reason

    # Stop the regular timer while waiting for the user's response.
    try:
        scheduler.remove_job(f"prompt-{uid}")
    except Exception:
        pass

    scheduler.add_job(
        grace_job,
        'date',
        run_date=datetime.now() + timedelta(seconds=grace),
        args=[uid, s['prompt_no']],
        id=f"grace-{uid}",
        replace_existing=True
    )

    # If the website is closed, try sending an email confirmation link.
    if t - s['last_seen'] > OFFLINE_AFTER_SECONDS:
        try:
            send_checkin_prompt_email(
                s['user_email'],
                s['name'],
                f"{BASE_URL}/api/checkin/confirm/{s['token']}"
            )
        except Exception as e:
            s['prompt_email_error'] = _err(e)


def prompt_job(uid):
    """Run when the selected interval has elapsed."""

    s = sessions.get(uid)

    if not s or not s['active'] or s['awaiting']:
        return

    begin_prompt(uid, s, GRACE_SECONDS)


def grace_job(uid, prompt_no):
    """Send emergency alerts if the user does not respond in time."""

    s = sessions.get(uid)

    if not s or not s['active']:
        return

    if s['awaiting'] and s['prompt_no'] == prompt_no:
        s['alerted'] = True
        s['active'] = False
        s['awaiting'] = False

        remove_jobs(uid)

        s['alert_results'] = dispatch_alert(s)


def fetch_nearby_job(uid):
    s = sessions.get(uid)

    if not s:
        return

    if s['lat'] is None or s['lon'] is None:
        s['nearby_note'] = 'no location'
        return

    try:
        s['nearby'] = get_nearby_safe_points(
            s['lat'],
            s['lon']
        )[:6]

        s['nearby_note'] = 'live'

    except Exception:
        s['nearby_note'] = 'unavailable'


def check_anomaly(uid, s, t):
    """Check unusual movement and start an early safety prompt."""

    if (
        not s['active']
        or s['awaiting']
        or t - s['last_anomaly_check'] < 10
    ):
        return

    s['last_anomaly_check'] = t

    result = anomaly.analyse(
        s['track'],
        s['was_moving']
    )

    s['was_moving'] = result['was_moving']
    s['anomaly_score'] = result['score']

    s['anomaly_streak'] = (
        s['anomaly_streak'] + 1
        if result['anomalous']
        else 0
    )

    if (
        s['anomaly_streak'] >= 2
        and t - s['last_anomaly_at'] > ANOMALY_COOLDOWN_SECONDS
    ):
        s['last_anomaly_at'] = t
        s['anomaly_streak'] = 0

        begin_prompt(
            uid,
            s,
            GRACE_SECONDS,
            "Unusual movement detected: " + result['reason'] + "."
        )


@checkin_bp.route('/start', methods=['POST'])
def start():
    d = request.get_json(silent=True) or {}

    uid = d.get('user_id')

    if not uid:
        return jsonify({'error': 'User ID is required'}), 400

    try:
        interval = int(d.get('interval_minutes', 2))
    except (TypeError, ValueError):
        return jsonify({
            'error': 'Interval must be a whole number'
        }), 400

    if interval < 1 or interval > 30:
        return jsonify({
            'error': 'Interval must be between 1 and 30 minutes'
        }), 400

    remove_jobs(uid)

    t = time.time()

    s = {
        'active': True,
        'awaiting': False,
        'alerted': False,

        'name': d.get('user_name', 'User'),
        'user_email': d.get('user_email'),

        'trusted_email': d.get('trusted_contact_email'),
        'trusted_phone': d.get('trusted_contact_phone'),
        'trusted_telegram_chat_id': d.get(
            'trusted_contact_telegram_chat_id'
        ),

        'lat': d.get('latitude'),
        'lon': d.get('longitude'),

        'contacts': (d.get('contacts') or [])[:2],

        'interval_seconds': interval * 60,
        'next_prompt_at': t + interval * 60,

        'respond_deadline': None,
        'prompt_reason': None,
        'prompt_no': 0,

        'last_seen': t,
        'token': uuid.uuid4().hex,

        'nearby': [],
        'nearby_note': 'loading',
        'alert_results': None,

        'track': [],
        'was_moving': False,
        'anomaly_streak': 0,
        'last_anomaly_check': 0,
        'last_anomaly_at': 0,
        'anomaly_score': None,
    }

    sessions[uid] = s

    # Start the first interval countdown.
    schedule_next_prompt(uid, s)

    scheduler.add_job(
        fetch_nearby_job,
        'date',
        run_date=datetime.now() + timedelta(seconds=1),
        args=[uid],
        id=f"nearby-{uid}",
        replace_existing=True
    )

    return jsonify({
        'started': True,
        'interval_minutes': interval
    })


@checkin_bp.route('/status', methods=['GET'])
def status():
    uid = request.args.get('user_id')

    s = sessions.get(uid)

    if not s:
        return jsonify({
            'active': False,
            'alerted': False
        })

    t = time.time()
    s['last_seen'] = t

    lat = request.args.get('lat', type=float)
    lon = request.args.get('lon', type=float)

    if lat is not None and lon is not None:
        s['lat'], s['lon'] = lat, lon

        s['track'].append((t, lat, lon))

        s['track'] = [
            p for p in s['track']
            if p[0] >= t - 300
        ]

        check_anomaly(uid, s, t)

    respond_left = None

    if s['awaiting'] and s['respond_deadline']:
        respond_left = max(
            0,
            int(s['respond_deadline'] - t)
        )

    return jsonify({
        'active': s['active'],
        'awaiting': s['awaiting'],
        'respond_seconds_left': respond_left,

        'prompt_reason': (
            s['prompt_reason'] if s['awaiting'] else None
        ),

        'next_prompt_seconds': (
            max(0, int(s['next_prompt_at'] - t))
            if s['active'] and not s['awaiting']
            else None
        ),

        'alerted': s['alerted'],
        'alert_results': s['alert_results'],

        'nearby': s['nearby'],
        'nearby_note': s['nearby_note'],

        'interval_minutes': s['interval_seconds'] / 60,
        'anomaly_score': s['anomaly_score'],
    })


def mark_safe(s, uid):
    """Mark the user safe and begin a fresh interval."""

    s['awaiting'] = False
    s['respond_deadline'] = None
    s['prompt_reason'] = None

    try:
        scheduler.remove_job(f"grace-{uid}")
    except Exception:
        pass

    # The next interval starts from the user's safe response.
    schedule_next_prompt(uid, s)


@checkin_bp.route('/safe', methods=['POST'])
def safe():
    d = request.get_json(silent=True) or {}
    uid = d.get('user_id')

    s = sessions.get(uid)

    if s and s['active'] and s['awaiting']:
        mark_safe(s, uid)

    return jsonify({'ok': True})


@checkin_bp.route('/sos', methods=['POST'])
def sos():
    """Voice distress word: start a 10-second safety countdown."""

    d = request.get_json(silent=True) or {}
    uid = d.get('user_id')

    s = sessions.get(uid)

    if not s or not s['active']:
        return jsonify({'ok': False})

    begin_prompt(
        uid,
        s,
        SOS_GRACE_SECONDS,
        "Distress word heard. Alert in 10 seconds unless you confirm."
    )

    return jsonify({'ok': True})


@checkin_bp.route('/confirm/<token>', methods=['GET'])
def confirm(token):
    for uid, s in sessions.items():
        if s['token'] == token and s['active'] and s['awaiting']:
            mark_safe(s, uid)

            return (
                "<h2 style='font-family:sans-serif'>"
                "Thank you, you are marked safe.</h2>"
            )

    return (
        "<h2 style='font-family:sans-serif'>"
        "This link is no longer valid.</h2>",
        404
    )


@checkin_bp.route('/stop', methods=['POST'])
def stop():
    d = request.get_json(silent=True) or {}
    uid = d.get('user_id')

    if uid:
        remove_jobs(uid)
        sessions.pop(uid, None)

    return jsonify({'stopped': True})


@checkin_bp.route('/trigger-alert', methods=['POST'])
def trigger_alert():
    """Manual alert test."""

    d = request.get_json(silent=True) or {}

    s = {
        'name': d.get('user_name', 'User'),

        'trusted_email': d.get('trusted_contact_email'),
        'trusted_phone': d.get('trusted_contact_phone'),

        'trusted_telegram_chat_id': d.get(
            'trusted_contact_telegram_chat_id'
        ),

        'contacts': d.get('contacts') or [],

        'lat': d.get('latitude'),
        'lon': d.get('longitude'),
        'nearby': [],
    }

    return jsonify({
        'message': 'Alert triggered',
        'results': dispatch_alert(s)
    })

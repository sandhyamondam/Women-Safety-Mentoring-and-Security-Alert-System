"""
Authentication Module
Handles user registration, login, forgot password using Firebase Authentication.
Frontend (React + Firebase SDK) handles the actual Firebase Auth calls directly.
This blueprint is for backend-side auth logic (verifying tokens, saving profile data).
"""
from flask import Blueprint, request, jsonify

auth_bp = Blueprint('auth', __name__)


@auth_bp.route('/verify-token', methods=['POST'])
def verify_token():
    """
    Verifies a Firebase ID token sent from the frontend after login,
    to protect backend routes.
    TODO: use firebase_admin.auth.verify_id_token(token)
    """
    pass


@auth_bp.route('/save-user-profile', methods=['POST'])
def save_user_profile():
    """
    Called after signup to save extra profile info (name, trusted contact)
    into Firestore, linked to the Firebase Auth UID.
    """
    pass

"""Generate a Gmail API refresh token for the PlantBot AI backend.

1. Enable Gmail API in Google Cloud.
2. Download an OAuth Desktop app client JSON file.
3. Save it beside this script as gmail-oauth-client.json.
4. Run: python generate_gmail_token.py
5. The script writes credentials to backend/.env.gmail (ignored by Git).

Do not commit, upload, or share the OAuth client JSON or generated credentials.
"""

import os
from pathlib import Path

from google_auth_oauthlib.flow import InstalledAppFlow

SCOPES = ["https://www.googleapis.com/auth/gmail.send"]
CLIENT_FILE = Path(__file__).with_name("gmail-oauth-client.json")
OUTPUT_FILE = Path(__file__).with_name(".env.gmail")


def main() -> None:
    if not CLIENT_FILE.is_file():
        raise SystemExit(
            "Missing gmail-oauth-client.json. Download the OAuth Desktop app JSON "
            "from Google Cloud and save it beside this script."
        )

    sender_email = input("Enter the Gmail address you authorized: ").strip()
    if not sender_email or "@" not in sender_email:
        raise SystemExit("Please enter the Gmail address you authorized.")

    flow = InstalledAppFlow.from_client_secrets_file(str(CLIENT_FILE), SCOPES)
    credentials = flow.run_local_server(
        host="localhost",
        port=0,
        access_type="offline",
        prompt="consent",
    )

    if not credentials.refresh_token:
        raise SystemExit(
            "Google did not return a refresh token. Revoke the previous PlantBot "
            "authorization in your Google Account and run this script again."
        )

    content = (
        f"GMAIL_CLIENT_ID={credentials.client_id}\n"
        f"GMAIL_CLIENT_SECRET={credentials.client_secret}\n"
        f"GMAIL_REFRESH_TOKEN={credentials.refresh_token}\n"
        f"GMAIL_SENDER_EMAIL={sender_email}\n"
    )
    OUTPUT_FILE.write_text(content, encoding="utf-8")
    os.chmod(OUTPUT_FILE, 0o600)

    print("\nSUCCESS: Gmail credentials saved to backend/.env.gmail")
    print("The file is excluded from Git. Do not paste its contents into chat.")
    print("Open the file locally and copy its four values into Render > Environment.")


if __name__ == "__main__":
    main()

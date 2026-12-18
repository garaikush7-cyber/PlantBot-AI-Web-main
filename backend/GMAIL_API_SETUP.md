# Gmail API setup for PlantBot AI

This uses the Gmail API over HTTPS. It avoids Render Free's outbound SMTP port restrictions and keeps the existing PlantBot AI HTML email, OTP section, and inline leaf artwork.

## Security first

Never paste OAuth client secrets, refresh tokens, or the contents of OAuth JSON files into chat, screenshots, tickets, or GitHub. The local helper writes fresh credentials to `backend/.env.gmail`, which is excluded from Git.

If any credential has been exposed:
1. Remove the app's access from your Google Account's third-party connections.
2. In Google Cloud Console, rotate/reset the affected OAuth Desktop client's secret. If reset is unavailable, create a new Desktop OAuth client and stop using the old one.
3. Download a fresh OAuth client JSON and replace the local `backend/gmail-oauth-client.json`.
4. Run the helper again to obtain a new refresh token.

## 1. Enable Gmail API

1. Open [Google Cloud Console](https://console.cloud.google.com/).
2. Select the PlantBot AI project.
3. Open **APIs & Services → Library**, search for **Gmail API**, and enable it.

## 2. Configure OAuth consent

1. Open **Google Auth Platform → Branding** and complete the app name and contact details.
2. Under **Audience**, choose **External** for a normal consumer Gmail account.
3. While initially testing, add the Gmail account that will send PlantBot emails under **Test users**.
4. Under **Data Access**, add this exact scope:
   `https://www.googleapis.com/auth/gmail.send`

## 3. Create or rotate a Desktop OAuth client

1. Open **Google Auth Platform → Clients**.
2. Create a **Desktop app** OAuth client, or rotate the secret of the existing Desktop app client.
3. Download the latest client JSON.
4. Save it as `backend/gmail-oauth-client.json`.

This file is ignored by Git. Do not upload or share it.

## 4. Generate a refresh token on your Mac

From the project root, run:

```bash
git pull origin main
cd backend
python3 -m venv .venv
.venv/bin/python -m pip install google-api-python-client google-auth google-auth-httplib2 google-auth-oauthlib
.venv/bin/python generate_gmail_token.py
```

A browser window opens. Sign in with the Gmail account PlantBot AI should send from and grant the Gmail send permission. The script writes all four values to `backend/.env.gmail` and does not print any secrets:

- `GMAIL_CLIENT_ID`
- `GMAIL_CLIENT_SECRET`
- `GMAIL_REFRESH_TOKEN`
- `GMAIL_SENDER_EMAIL`

Open `backend/.env.gmail` locally in VS Code to copy the values directly into Render. Do not paste the file contents into chat. Do not commit this file.

## 5. Add the values to Render

1. Open the PlantBot-AI-Web service in the Render dashboard.
2. Open **Environment**.
3. Add the four variables from `backend/.env.gmail`, one by one. Set `GMAIL_SENDER_EMAIL` to the same Gmail address you authorized.
4. Save changes and let Render redeploy.

Once all four Gmail variables are configured, the backend uses Gmail API first. Existing SMTP variables can remain; Gmail API takes priority.

## Important OAuth testing limitation

For an External OAuth app left in **Testing**, Google issues refresh tokens that expire after 7 days when Gmail scopes such as `gmail.send` are requested. Testing mode is therefore not suitable for unattended, permanent sending. Before relying on this in production, review Google's publishing and verification requirements for the sensitive Gmail send scope. Do not assume that merely switching the app to Production removes all verification requirements.

Gmail sending also remains subject to Google's account/API quotas and anti-abuse limits. This is a no-extra-Render-cost integration, not an unlimited email service.

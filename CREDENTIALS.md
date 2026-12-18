# FinanceFlow AI: demo sign-in credentials

Concept Demonstration: Sample Data Only. Every person below is fictional. These accounts exist only for testing the demo.

Sign-in is switched on with `VITE_REQUIRE_LOGIN=true` (when the setting isn't set, it is on in `npm run dev` and off in builds). With it off, the app opens straight to the role switcher with no login, as the Team 4 spec requires for the QA link.

Each person has their own password. The code stores only SHA-256 hashes of the passwords, and this file is the only place they appear in plain text. If you push this file to a public repository, anyone can read these sample passwords.

## Firm team

Each team member sees only their own records in the firm views. The administrator account sees the whole firm and every view.

| Name | Role | Email | Password |
|---|---|---|---|
| Dana Whitfield | Senior mortgage advisor | `dana.whitfield@meridale.example` | `Chestnut%5953` |
| Marcus Lee | Mortgage advisor | `marcus.lee@meridale.example` | `Linden&5401` |
| Priya Raman | Licensed insurance advisor | `priya.raman@meridale.example` | `Bramble%5304` |
| Carlos Ortega | Licensed insurance advisor | `carlos.ortega@meridale.example` | `Bramble%6183` |
| Office Administrator | Firm administrator | `admin@meridale.example` | `Hickory$1434` |

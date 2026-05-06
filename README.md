# Asthma Companion (Standalone Page)

Single-page web prototype that estimates short-term asthma worsening risk before a potential attack using:

- Clinical omics marker score
- Doctor feedback score
- Weather trigger severity
- Patient-reported symptoms
- Night awakenings
- Rescue inhaler use

## Local run

No dependencies required. Open `index.html` directly in a browser.

## Push to GitHub

```bash
git init
git add .
git commit -m "Initial standalone Asthma Companion with risk prediction UI"
git branch -M main
git remote add origin https://github.com/<your-user>/asthma-companion.git
git push -u origin main
```

## Deploy to Netlify

1. In Netlify, choose **Add new site** -> **Import an existing project**.
2. Connect your GitHub account and select this repository.
3. Build settings are auto-detected from `netlify.toml`:
   - Publish directory: `.`
   - Build command: *(none required)*
4. Deploy.

## Important

This prototype is educational decision support only and not a medical device or diagnostic system.

# Property Tax Calculator — सम्पत्ति मूल्याङ्कन तथा कर गणना प्रणाली

Offline-capable single-page web application for Lalitpur municipal property valuation, building depreciation, historical property tax, and penalty calculation. All calculations run deterministically in the browser using the embedded master data (`src/data/property-master-data.json`) and `localStorage`—no backend server, database, login, or API key is required.

## Prerequisites

- [Node.js](https://nodejs.org/) **22** (or 20.19+)
- **npm** (included with Node.js)

## Run Locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the development server:

   ```bash
   npm run dev
   ```

3. Open the app in your browser:

   ```text
   http://localhost:3000
   ```

## Available Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local Vite dev server on port `3000` |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run TypeScript type checking (`tsc --noEmit`) |
| `npx tsx src/services/__tests__/calculations.test.ts` | Run the calculation engine verification tests |

## Host on GitHub Pages

This repository includes an automatic deployment workflow at `.github/workflows/deploy-pages.yml`.

1. Push the project to GitHub on the `main` branch.
2. Open your repository on GitHub and go to **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Wait for the **Deploy to GitHub Pages** workflow in the **Actions** tab to finish.
5. Your app UI will be accessible at:

   ```text
   https://<your-username>.github.io/<repo-name>/
   ```

### Turning Off the Public Link

Go to **Settings → Pages** in the repository and disable/unpublish the Pages site, or make the repository private.

### Manual Local GitHub Pages Build

To test the exact subpath-safe GitHub Pages bundle locally:

```bash
GITHUB_PAGES=true npm run build
npm run preview
```

## Notes

- **Languages & numerals**: Supports Nepali (Noto Sans Devanagari) and English, plus Nepali/English numeric inputs.
- **Persistence**: Drafts, saved calculations, preferences, and custom rate edits are stored only in browser `localStorage` and can be exported/imported as JSON backups inside the app.
- **Offline / PWA**: After the first load, the app can be installed as a Progressive Web App and used offline.

# CounterClose

A client-side UPI reconciliation desk for shops. Paste a sales CSV and a CSV of already-settled credits. It matches exact references and integer-paise amounts and surfaces exceptions; it never guesses from equal amounts alone.

## Run
Open index.html or serve this directory with python -m http.server 8000. Click Load fictional sample. Expected: ₹180.50 verified, five sales to review, three unmatched credits. Run node test.js for core tests.

## Run the checks

Install Node.js 20 or newer and Google Chrome. From the repository directory:

```sh
npm test
npm ci --ignore-scripts --no-audit --no-fund
npm run test:browser
```

The browser test opens the local `index.html` in headless Chrome. It uses fictional data to check matching totals, exceptions, CSV export, and invalid input. It also verifies that the page makes no outbound requests during the test. No service credentials or bank data are needed.

[GitHub Actions](https://github.com/HemaChandrikaHari/counterclose-rack-it-up-2026/actions/workflows/checks.yml) runs the checks on the hosted Ubuntu runner for changes to `main` and pull requests targeting it. The test workflow does not publish the app or submit anything to a hackathon.

## CSV
Sales: sale_id,amount_inr,reference. Payments: reference,amount_inr. Use plain alphanumeric IDs (underscore/hyphen also allowed); sales references can be blank. Duplicate payment references or invalid amounts stop reconciliation. No quoted CSV fields, file ingestion, bank integration, or verification of bank data. The source data and calculations remain in the current browser tab. Use only settled credits and avoid uploading customer details anywhere. Export creates a local CSV.

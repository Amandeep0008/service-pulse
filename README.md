# ServicePulse

ServicePulse is an operations dashboard that helps identify service reliability issues using request volume, weighted error rates, latency and historical trends.

## Run it

The locked dependencies require Node.js 20.19+ (20.x), 22.13+ (22.x), or 23.5+ (including newer majors). I tested with Node.js 24 and npm 11. From the project root I run:

```sh
npm ci
npm start
```

I open http://localhost:5173 for the dashboard. Vite forwards /api requests to Express
on port 3000. I can set PORT to change the API port. If 5173 is busy, I stop the
other frontend first. Ctrl+C stops both servers.

I run `npm test` for the automated checks and `npm run build` to compile the frontend into dist.

### Dataset setup

I exclude the dataset from Git. If `service-usage.json` is missing from the project root,
`npm start` or `npm test` downloads it from the
[official dataset source](https://hiring.id8devhub.com/datasets/service-usage.json).
The first download requires internet access. No sign-in is needed.

The setup script checks the download against the SHA-256 hash of the original file
before saving it. It never replaces an existing file. If the source changes or is
unavailable, setup stops. To run offline after installing dependencies, place the
original file in the project root and rerun the command.

## What I did about the data

I left service-usage.json unchanged. I kept 239 of 241 rows for analysis.

| Issue | Example | What I did |
| --- | --- | --- |
| Exact duplicate | payments-api on 12 Oct | I kept one copy and recorded the duplicate. |
| Conflicting names | payments-api and Payments-API on 19 Oct | I kept lowercase payments-api and excluded Payments-API. This is my assumption, not a confirmed fix. |
| Missing day | web-gateway on 19 Oct | I left a gap. I cannot confirm that the excluded row belongs here. |
| Null P95 | media-resize on 5 Oct and auth-api on 15 Oct | I kept requests and errors and left latency unavailable. |
| Negative cost | search on 9 Oct, -$130.28 | I flagged and preserved it. A credit is one possible explanation, not a confirmed correction. |
| Zero requests | A zero-traffic test case | I return null for the rate because division by zero is undefined. |

## Metric definitions

- I sum requests on the latest date in the file for the selected services.
- I divide total errors by total requests and multiply by 100. This weights each request equally, so a small service cannot skew the rate just because it has little traffic.
- For **Highest service P95**, I show the largest available service P95 and its service name. Averaging percentiles cannot recover a combined P95.
- I compare each service's weighted rate over the latest seven calendar days with the preceding seven. I exclude a service if either week has missing dates or zero total traffic. I highlight the largest positive change in percentage points.
- I use the same weighted calculation for each day of the 30-day chart. If any selected service is missing or total traffic is zero, I show a gap.

- I assign status from the unrounded daily error rate. Healthy is below 1%, Watch starts at 1%, and Critical starts at 3%. Missing rates show No data. These thresholds are my assumption. The dataset defines no service targets.

## How I used Codex

- I asked for two complete seven-day windows instead of comparing two individual dates.
- I reviewed and kept the Highest service P95 label to avoid implying a system-wide percentile.
- I asked Codex to document uncertain data decisions and preserve the original values.
- I reviewed the backend and frontend in separate phases before approving the next steps.
- I used Codex to run automated tests, verify API responses against the supplied dataset and check the dashboard in a browser.

## What I'd change

I'd confirm the 19 Oct record and negative cost with the data owner and request individual latency measurements to calculate a true aggregate P95.

## Limitations

I assume the supplied schema and one region per service. Coverage checks work at the service-day level.
The data is a snapshot loaded at startup. I restart after replacing it.
The table scrolls horizontally on small screens. The production frontend still needs an API serving /api.

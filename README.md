# Actuator Map

Static, read-only comparison of commercially available robot joint actuators, including quasi-direct-drive, planetary, cycloidal, and harmonic.

The page filters and sorts the catalog and shows per-model notes with product and datasheet links. Nothing is sent to a server. There is no analytics.

## Update the catalog

Edit `data/actuators.json`. `data/actuators.csv` is an export of that file kept in the repo. The site does not offer a download. A new model with the same fields appears after a rebuild.

`last_verified` on each row is the date shown as "Last updated". Use `YYYY-MM-DD`.

## Develop

```bash
npm install
npm run dev
npm run check
npm run build
npm run preview
```

`npm run check` confirms the JSON is an array of unique models, ratios are above 1:1 and at most 200:1, spec sources start with `vendor` or `reseller`, and link fields are empty or `http(s)`.

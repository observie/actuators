# QDD Actuator Map

Static, read-only comparison of commercially available quasi-direct-drive (QDD) joint actuators for legged robots.

The page filters and sorts the catalog, plots peak torque against mass, and shows per-model notes with product and datasheet links. Nothing is sent to a server. There is no analytics.

## Update the catalog

Edit `data/actuators.json` only. The table, chart, methodology date, and CSV download all read that file. A new model with the same fields appears after a rebuild. Do not add a second copy of the catalog.

`last_verified` on each row is the date shown as "Last updated". Use `YYYY-MM-DD`.

## Develop

```bash
npm install
npm run dev
npm run check
npm run build
npm run preview
```

`npm run check` confirms the JSON is an array of unique models, ratios are above 1:1 and at most 50:1, spec sources start with `vendor` or `reseller`, and link fields are empty or `http(s)`.

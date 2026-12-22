# Quant Jobs

**Live: [kadoa.com/quant](https://www.kadoa.com/quant)**

[![The Quant Jobs board: open roles at hedge funds, prop trading firms and market makers, with filters](public/screenshot.png)](https://www.kadoa.com/quant)

Quant jobs at hedge funds and trading firms, read daily from their own careers sites. `sourceDate` is the day a role was last seen there.

## What is in it

- Every open role we read at 92 firms. The board shows the quant and tech ones: research, trading, development, data, software, risk and portfolio management
- Each role tagged with seniority, location, pay where posted, programming languages, tools and asset classes
- A page for every firm, role type, location and technology, plus pay and tech stack heatmaps
- The full dataset as SQLite and JSON, free to download

## Data

**Sources.** Public careers pages of the firms on the board.

**Pipeline.** A [Kadoa](https://www.kadoa.com) pipeline collects the postings every day and classifies each one. The dataset is in `public/data/` as `jobs.db` (SQLite) and `jobs.json`. `firms.json` lists every firm with its number of open roles and the day its careers site was last read.

## Run it locally

```sh
bun install
bun run dev   # http://localhost:5181/quant/
```

React and Vite. The board queries the SQLite file in the browser with [sql.js](https://sql.js.org/). No backend.

## Missing a firm?

[Open an issue](https://github.com/kadoa-org/quant-jobs/issues) with the firm's name and careers page.

MIT licensed. Built by [Kadoa](https://www.kadoa.com). Job postings are from public careers pages and provided for research.

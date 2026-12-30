# MEP Markets

Field notes and a watchlist for publicly traded mechanical, electrical and plumbing companies.

Live at [mepmarkets.com](https://mepmarkets.com). Jekyll on GitHub Pages: commit to `main` and the site rebuilds itself in a minute or two.

## Publish a field note

Add one file to `_posts/`, named `YYYY-MM-DD-short-name.md`:

```
---
title: "Full title of the post"
short_title: "Shorter version for the home page (optional)"
description: "One or two sentences. Shows on the home page and in Google."
number: 2
trade: M
---

Write the post here in Markdown.
```

- `number` is the next number in line. `trade` is M, E, P or MEP. They fill the circle next to the title.
- The newest post goes to the top of the home page and Field Notes by itself.
- The address is `/field-notes/short-name.html`.

## Change the watchlist

Edit `stocks.json`. Each company needs `symbol`, `name` and `category` (HVAC, Mechanical, Electrical or Plumbing). `ir` is the investor page. `news` is the name a headline must contain to show up under Headlines.

The five on the home page are listed in `index.html`, in `data-symbols`.

`/manage.html` adds companies in your own browser only.

## Files

| File | What it is |
|---|---|
| `index.html` | Home page |
| `field-notes/index.html` | List of posts |
| `watchlist.html` | Full watchlist, headlines, company links |
| `about.html` | About |
| `assets/site.css` | All colors and styles |
| `assets/quotes.js` | Prices and headlines, from Finnhub |
| `_layouts/`, `_includes/` | Page frame and the post circle |

Quotes are delayed. Not investment advice.

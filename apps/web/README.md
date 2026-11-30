# Orby web

React 19 + Vite 8 frontend for the Orby store. It lists the products with their stock and shows a detail page with the stock and the buy bar. The buy bar opens the card payment modal, which tokenizes the card with the payment gateway and collects the delivery details. Then a summary sheet shows the quote from the API and sends the payment, and the result page at `/checkout/result/:transactionId` follows the transaction until it reaches a final status and goes back to the product.

## Run it

Start the API first (see the root `CLAUDE.md`), then run from the repo root:

```sh
npm run dev -w web
```

The dev server runs on http://localhost:5173 and proxies `/api` to the API on port 3000.

## Configuration

`VITE_API_BASE_URL` sets the API base URL. It defaults to `/api/v1`.

`VITE_PAYMENT_GATEWAY_BASE_URL` and `VITE_PAYMENT_GATEWAY_PUBLIC_KEY` point the browser to the payment gateway. They have no default, and the app doesn't start without them. Put the real values in `.env.local`, which is not committed.

See `.env.example` for every variable.

## Product images

Each product needs two files in `public/images/products/`: `<slug>.webp` at 800 px and `<slug>-400.webp` at 400 px. If one is missing, the page keeps the square space and shows the product name as alt text.

// A standalone, projector-friendly screen. Keep the rest of Bidroom's app shell intact.
export function GET() {
  return new Response(`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#101115">
<meta name="robots" content="noindex,nofollow,noarchive">
<meta name="referrer" content="strict-origin-when-cross-origin">
<title>The Chase · A cycling party game</title>
<link rel="preload" as="font" crossorigin href="/chase/barlow.ttf" type="font/ttf">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect fill='%23ffdf1b' rx='15' width='100' height='100'/%3E%3Cpath d='M30 15h21L30 85H9zm32 0h21L62 85H41z'/%3E%3C/svg%3E">
<link rel="stylesheet" href="/chase/show.css">
<link rel="stylesheet" href="/chase/film.css">
<link rel="stylesheet" href="/chase/phone.css">
<link rel="stylesheet" href="/chase/screen.css">
</head>
<body>
<main id="app"><noscript>Enable JavaScript to run The Chase.</noscript></main>
<script type="module" src="/chase/show.js"></script>
</body></html>`, {headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache','X-Robots-Tag':'noindex,nofollow'}});
}

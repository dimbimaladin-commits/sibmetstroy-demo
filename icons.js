const paths = {
  arrow:'M4 12h16m-7-7 7 7-7 7',
  back:'M20 12H4m7-7-7 7 7 7',
  up:'M5 19 19 5M6 5h13v13',
  down:'M12 4v16m7-7-7 7-7-7',
  next:'m9 5 7 7-7 7',prev:'m15 5-7 7 7 7',
  play:'M9 5 20 12 9 19Z',
  pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  pen:'M15 5l4 4M4 16 17 3a1.4 1.4 0 0 1 2 0l2 2a1.4 1.4 0 0 1 0 2L8 20l-5 1Z',
  plan:'M11 4H4v16h16v-7m-9 0 9-10 2 2-9 10-3 1Z M4 11h3M14 20v-2',
  menu:'M2 6h20M2 12h20M2 18h20',
  close:'m5 5 14 14M19 5 5 19',
  plus:'M4 12h16M12 4v16',
  check:'m4 12 5 5L20 6',
  undo:'M3 4v6h6M3 10c4-8 18-6 18 2a8 8 0 0 1-8 8H8',
  reset:'M4 4v6h6M4 10a8.5 8.5 0 1 1 1 7',
  bin:'M3 6h18M5 6l1 15h12l1-15M9 6V3h6v3m-5 4v7m4-7v7',
  file:'m20 12-8 8a6 6 0 0 1-8.5-8.5l9-9A4 4 0 0 1 18 8l-9 9a2 2 0 0 1-3-3l8-8',
  lock:'M5 10h14v11H5ZM8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 11v6M12 7v.3',
  drawing:'M3 3h18v18H3zM10 3v7h4M3 14h7v7m6-11h5',
  copy:'M5 16H3V3h12v2M8 8h13v13H8Z',
  layers:'m12 2 10 5-10 5L2 7Zm-10 10 10 5 10-5M2 17l10 5 10-5',
  person:'M7 8a5 5 0 1 1 10 0A5 5 0 0 1 7 8Zm-4 13c1-8 17-8 18 0',
  house:'m2 11 10-9 10 9m-17-2v12h14V9M10 21v-6h4v6',
  pdf:'M5 3h10l4 4v14H5zM14 3v5h5m-10 5h6m-6 4h4',
  save:'M12 3v12m-5-5 5 5 5-5M4 15v6h16v-6',
  enlarge:'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5'
}
export function icon(name,size=20) {
  return `<svg aria-hidden="true" focusable="false" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
}

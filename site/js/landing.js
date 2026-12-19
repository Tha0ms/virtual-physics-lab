// On the plain pages: counts the visit, like the rest of the site (see online.js). Everything else there works without it.
import { arrived, tally } from './online.js';
import { ONLINE } from './ui.js';
const id = document.body.dataset.practical;
if (ONLINE) { arrived(); if (id) tally({ open: id, read: true }); }

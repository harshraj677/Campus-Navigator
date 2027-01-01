# 12. Security, Usability and Accessibility Audit

Local testing only. Nothing was exposed publicly and no external system was touched. This is not a penetration test.

## Security (VERIFIED BY EXECUTION)
| Check | Result |
|---|---|
| Authentication | **None** |
| Authorisation | **None**: every caller can add, edit, delete, block and reset |
| Request with no Origin header | Reset accepted (HTTP 200) |
| Request from a foreign web origin | Refused (HTTP 403), TC33 |
| Editing through this computer's own network address | Accepted (HTTP 200) |
| Security headers (nosniff, frame options, CSP, HSTS) | All absent |
| Bad JSON / wrong content type / wrong method | 400 / 415 / 405 |
| 10,000-character name, x = 1e12, 20,000 connections | Rejected; server stayed up |
| Markup in a location name | Shown as text |
| Frontend dependency audit | 0 vulnerabilities |

**Can someone on the same network edit the campus?** The server listens on all interfaces and accepted an edit sent to its network address from the same computer. Whether another device can reach it depends on the firewall (**NOT TESTED**). Assume yes on an open network: CORS only restrains browsers, not scripts. Run it on a trusted network or bind it to `127.0.0.1` (`server.address`), and add login before any shared deployment.

**NOT TESTED:** Java dependency vulnerability scan, rate limiting, sustained load, HTTPS.

## Layout (VERIFIED BY EXECUTION, emulated sizes, not real devices)
Widths 1920, 1440, 1280, 1024, 768, 390 and 360 px on all five pages: no horizontal overflow, no clipped text. The map on the navigation page ranges from 816×542 px down to 284×414 px.

<!--table:viewports-->

| Size | Page | Overflow px | Map size | Clipped text | Controls | Controls under 24 px |
|---|---|---|---|---|---|---|
| 1920x1080 | overview | 0 | 816x414 | 0 | 19 | 1 |
| 1920x1080 | navigation | 0 | 816x542 | 0 | 37 | 29 |
| 1920x1080 | locations | 0 | no map | 0 | 53 | 1 |
| 1920x1080 | visualizer | 0 | 816x542 | 0 | 10 | 1 |
| 1920x1080 | about | 0 | no map | 0 | 2 | 1 |
| 1440x900 | overview | 0 | 720x414 | 0 | 19 | 1 |
| 1440x900 | navigation | 0 | 720x542 | 0 | 37 | 29 |
| 1440x900 | locations | 0 | no map | 0 | 53 | 1 |
| 1440x900 | visualizer | 0 | 720x542 | 0 | 10 | 1 |
| 1440x900 | about | 0 | no map | 0 | 2 | 1 |
| 1280x800 | overview | 0 | 560x414 | 0 | 19 | 1 |
| 1280x800 | navigation | 0 | 560x542 | 0 | 37 | 29 |
| 1280x800 | locations | 0 | no map | 0 | 53 | 1 |
| 1280x800 | visualizer | 0 | 560x542 | 0 | 10 | 1 |
| 1280x800 | about | 0 | no map | 0 | 2 | 1 |
| 1024x768 | overview | 0 | 676x318 | 0 | 19 | 1 |
| 1024x768 | navigation | 0 | 676x542 | 0 | 37 | 29 |
| 1024x768 | locations | 0 | no map | 0 | 53 | 1 |
| 1024x768 | visualizer | 0 | 676x542 | 0 | 10 | 1 |
| 1024x768 | about | 0 | no map | 0 | 2 | 1 |
| 768x1024 | overview | 0 | 676x318 | 0 | 19 | 1 |
| 768x1024 | navigation | 0 | 676x542 | 0 | 37 | 29 |
| 768x1024 | locations | 0 | no map | 0 | 53 | 1 |
| 768x1024 | visualizer | 0 | 676x542 | 0 | 10 | 1 |
| 768x1024 | about | 0 | no map | 0 | 2 | 1 |
| 390x844 | overview | 0 | 314x318 | 0 | 19 | 1 |
| 390x844 | navigation | 0 | 314x414 | 0 | 37 | 29 |
| 390x844 | locations | 0 | no map | 0 | 53 | 1 |
| 390x844 | visualizer | 0 | 314x414 | 0 | 10 | 1 |
| 390x844 | about | 0 | no map | 0 | 2 | 1 |
| 360x780 | overview | 0 | 284x318 | 0 | 19 | 1 |
| 360x780 | navigation | 0 | 284x414 | 0 | 37 | 29 |
| 360x780 | locations | 0 | no map | 0 | 53 | 1 |
| 360x780 | visualizer | 0 | 284x414 | 0 | 10 | 1 |
| 360x780 | about | 0 | no map | 0 | 2 | 1 |

<!--/table-->

## Accessibility (VERIFIED BY EXECUTION)
| Check | Result |
|---|---|
| axe-core (WCAG 2 and 2.1 A/AA plus best practice), 5 pages at 1440 and 390 px, Edge and Chrome | 0 violations after the contrast fix |
| Route search using only the keyboard | Completed |
| 11 tab stops checked | All showed visible focus |
| Server status has a text label for screen readers | Passed |
| Page or console errors | 0 |
| Target size | **Open:** the "Home" breadcrumb on every page and the path block switches on Navigation (20 px tall) are under 24 px |

**NOT TESTED:** an actual screen reader, Firefox, Safari, real phones, touch gestures, zoom at 200%, keyboard use of the map markers in detail. A clean axe scan does not prove the pages are accessible.

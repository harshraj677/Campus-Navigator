# 13. Limitations, Ethics and Future Work

## Limitations
1. Sample data, not a real campus.
2. No GPS or indoor positioning; the user chooses the start.
3. No login or roles.
4. JSON file storage, one server, route history lost on restart.
5. Distance is the only cost: stairs, slopes, shade, lighting, crowds and accessibility are ignored.
6. Walking time assumes 1.2 m/s.
7. Blocked paths are entered by hand and have no expiry.
8. The search trace makes large graphs expensive.
9. A hand-edited data file may contain duplicate names or negative coordinates.
10. Small controls (under 24 px) on the breadcrumb and path switches; no real-device or screen-reader testing.

## Ethics
- **Safety and trust:** a wrong or outdated map can send someone to a locked gate. Show that routes are advisory and when data was last checked.
- **Accessibility and fairness:** shortest is not the same as usable. A wheelchair user may need a step-free route that this version cannot offer.
- **Privacy:** no account, location tracking or personal data is collected. Recent routes are kept in memory on the server without any user identity, and any visitor can see them.
- **Security:** open editing lets anyone falsify closures.
- **Honesty:** the sample map must not be presented as PESITM, and the system must not be presented as machine learning.

## Future work (none of this is implemented)
Surveyed campus data; login for editing; step-free and lit-route options as extra costs or filters; optional trace; database; scheduled closures; positioning by QR code or GPS; indoor floors; testing on real phones and screen readers.

If costs other than metres are added, the heuristic must still never exceed the true cost, or optimality is lost.

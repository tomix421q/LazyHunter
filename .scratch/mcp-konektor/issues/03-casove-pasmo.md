# „Dnes“ sa počíta v UTC

Status: needs-triage

`startOfToday()` (MCP) aj `productController` používajú `setHours(0, 0, 0, 0)` v časovom pásme servera. Kontajner beží v UTC, takže medzi 00:00 a 01:00 (v lete 02:00) slovenského času sa za aktívne považujú aj ponuky, ktoré skončili včera. Rovnako je posunutý filter `validOn` v MCP.

- Riešenie: počítať hranice dňa pre `Europe/Bratislava` (alebo nastaviť `TZ` v kontajneri, ale to ovplyvní aj crony a logy).

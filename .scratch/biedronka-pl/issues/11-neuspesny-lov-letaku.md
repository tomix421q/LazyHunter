# Neúspešný lov neoznačí leták ako ulovený

Status: hotové (2026-12-07)
Blocked by: –

Urobiť pred prvým ostrým lovom Biedronky PL (`hunt:once` po deployi). Týka sa všetkých obchodov.

## Problém

`huntLeaflet` (`server/src/jobs/huntJob.ts`) po spracovaní strán vždy zapíše `LeafletsDate`, aj keď sa nepodarila ani jedna strana. Ďalší lov potom leták preskočí („Letak … uz mame“) a ten sa už neuloví, kým nepríde nový.

Stalo sa to pri skúšobnom love 2026-12-07: Gemini Flex vrátil na všetky pokusy `503 UNAVAILABLE: This model is currently experiencing high demand`. Skúšobný lov leták neoznačuje, ostrý by ho však označil s 0 uloženými stranami.

## Návrh

- **Úspešná strana** je strana, z ktorej AI vrátila platnú odpoveď, aj keď bez akcií (napr. strana s reklamou). **Zlyhaná strana** je tá, ktorú sa nepodarilo stiahnuť, alebo pri ktorej AI zlyhala vo všetkých 5 pokusoch. Dnešný `savedPages` počíta len strany s uloženými ponukami, takže na toto rozhodnutie nestačí.
- **Prah:** `LeafletsDate` sa zapíše len vtedy, keď je úspešných aspoň 80 % strán (konštanta). Inak sa do `ErrorNotifier` zapíše počet zlyhaných strán a leták ostane neulovený. Ďalší nočný lov alebo `hunt:once` to skúsi znova.
- **Opakovanie bez duplicít a bez zbytočných volaní Gemini:** pri ďalšom pokuse preskočiť strany, ktoré už majú ponuky v DB (`storeName` + `leafletId` + `page`), a loviť len zvyšné strany. Na to treba overiť, že `leafletId` je pri opakovanom behu rovnaký (gazetkipromocyjne: ID z cesty `/pdf/cache/<id>/`; akcneletaky: overiť).
  - Strana bez akcií pri opakovaní znova zaplatí Gemini, lebo sa podľa DB nedá spoznať. Pri ~5 % takých strán je to prijateľné; inak by si úspešné strany bolo treba pamätať (napr. nová tabuľka alebo stĺpec, len aditívne).
  - Alternatíva: pred opakovaním zmazať ponuky letáku a loviť znova celý. Je to jednoduchšie, ale znova zaplatí všetky strany. Položky v zoznamoch by prežili (`onDelete: SetNull`, snapshot).
- **Skúšobný lov** (`hunt:trial`) leták neoznačuje ani teraz a ostáva bez zmeny.

## Testy

Čistá logika v `tests/` bez Gemini a bez DB:

- rozhodnutie, či leták označiť (počet úspešných a všetkých strán, prah),
- výber strán na lov, keď niektoré strany už majú ponuky.

## Súvisí

- [Duplicitné ponuky z opakovaného lovu](../../mcp-konektor/issues/01-duplicity-v-love.md): jedným z podozrení je práve lov, ktorý skončil bez zápisu `LeafletsDate`. Preskakovanie hotových strán by mohlo časť duplicít odstrániť.

## Comments

**2026-12-07, implementácia**

- Zvolená prvá možnosť: preskakujú sa strany, ktoré už majú ponuky (`storeName` + `leafletId` + `page`). Mazanie a nový lov celého letáku sa nerobí.
- Logika je v `server/src/jobs/leafletHuntProgress.ts`: `HUNTED_PAGES_THRESHOLD = 0.8`, `shouldMarkLeafletHunted` a `selectPagesToHunt`. Testy sú v `server/tests/jobs/leafletHuntProgress.test.ts`.
- Úspešná strana:
  - AI vrátila platnú odpoveď bez produktov (napr. reklama),
  - alebo sa uložila aspoň jedna ponuka,
  - alebo ponuky na strane už sú z predošlého lovu.
- Zlyhaná strana:
  - stránku sa nepodarilo stiahnuť,
  - AI zlyhala v 5 pokusoch,
  - zlyhal zápis do DB,
  - alebo AI vrátila produkty, no žiadny neprešiel Zod validáciou.
- Pod prahom sa do `ErrorNotifier` (`OTHER`) zapíše počet zlyhaných strán z celkového počtu a `LeafletsDate` sa nezapíše.
- Výsledok `runHuntJob` má pri letáku navyše `markedHunted`.
- Skúšobný lov ostáva bez zmeny: prvé strany, bez preskakovania a bez označenia.
- **Stabilita `leafletId`:**
  - akcneletaky: ID je číslo z odkazu `/letaksh/<id>/` a je aj v ceste obrázkov strán (`letak<id>/strana<n>.jpg`). Pre ten istý leták je teda stabilné.
  - gazetkipromocyjne: ID z `/pdf/cache/<id>/` (vrátane prefixu `4__`) sa naživo neoverilo. Ak by sa prefix pri pregenerovaní cache zmenil, opakovaný lov by leták lovil celý znova a vznikli by duplicity. Overiť pri prvom ostrom love: porovnať `leafletId` v DB s aktuálnym zdrojom.
- Ostáva z minulosti: výnimka pri orezaní fotky (`cropProductImage` / `productPrice.update`) zhodí `pMap` a leták sa neoznačí ani nezapíše do `ErrorNotifier`.

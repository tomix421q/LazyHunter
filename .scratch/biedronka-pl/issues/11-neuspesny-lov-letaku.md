# Neúspešný lov neoznačí leták ako ulovený

Status: ready-for-agent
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

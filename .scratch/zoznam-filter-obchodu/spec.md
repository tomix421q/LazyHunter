# Filter nákupného zoznamu podľa obchodu

## Cieľ

Nákupný zoznam má položky zo všetkých obchodov spolu. Keď nakupujúci príde do jedného obchodu (napr. Biedronka PL), chce vidieť len to, čo tam má kúpiť, a zhruba koľko minie.

## Ako to funguje

- Nad zoznamom (`/lists`) je rad tlačidiel `Všetky (6)` · `Biedronka-PL (3)` · `Lidl (2)` · `Billa (1)` (`molecules/StoreFilter.svelte` nad shadcn `ButtonGroup` a `Button`). Na úzkej obrazovke sa posúva do strany.
- Ukážu sa len obchody, ktoré majú v zozname položky, zoradené od najväčšieho počtu. Pri jedinom obchode sa filter neukáže.
- Výber je v adrese `?store=BIEDRONKA_PL`, takže prežije obnovenie stránky v obchode.
- Vedľa filtra je súčet cien zobrazených položiek „Spolu 5,77 €“; ak je medzi nimi cena prepočítaná zo zł, „Spolu ≈ 5,77 €“.
- Čistá logika je v `client/src/lib/utils/listStores.ts` (`storeCounts`, `filterByStore`, `parseStoreFilter`, `formatListTotal`), testy v `client/tests/utils/listStores.test.ts`. Filter beží len v klientovi, server a DB sa nemenili.

## Rozhodnutia

- **Filter v adrese, nie v `localStorage`:** prežije obnovenie a späť nevracia každé kliknutie (`replaceState`). Zoznam je súkromný, na SEO to vplyv nemá.
- **Neplatný alebo vyprázdnený obchod = `Všetky`:** `parseStoreFilter` prijme len obchod, ktorý má v zozname položky, takže filter nikdy neukáže prázdny zoznam. Po zmazaní poslednej položky obchodu ostane `?store=` v adrese, kým nakupujúci neklikne na iný filter; ak obchod do zoznamu znova pridá, vyberie sa znova. Prijaté ako neškodné.
- **Súčet je pri každom výbere, aj pri `Všetky`:** návrh ho spomínal pri vybranom obchode, ale celkový súčet zoznamu je tiež užitočný. Súčet ráta v celých centoch a nepozerá na `isCompleted` (UI odškrtnutie zatiaľ nepoužíva).
- **Typ položky v klientovi:** `/api/list/all` je v `apiSchema.ts` netypovaný (`Record<string, never>[]`), stránka preto raz pretypuje odpoveď na `UserListItem` s poľami, ktoré číta. Správne riešenie je typovať odpoveď rúty na serveri a pregenerovať `apischema` (tiket zatiaľ nie je).

## História

| Dátum | Commit | Zmena |
| --- | --- | --- |
| 2026-12-08 | – | filter podľa obchodu na `/lists` (`?store=`), súčet cien, stránka zoznamu na `$derived` bez `$effect` a `any` |
| 2026-12-08 | – | bez animácie `fly` (800 ms) na karte položky: zmazanie aj prepnutie filtra sú hneď |
| 2026-12-08 | – | filter vycentrovaný, súčet na vlastnom riadku pod ním, aby ho dlhý rad obchodov nevytlačil |

import type { CategoryFilterGroup, CategoryKey } from '$lib/utils/categories';

/** One stroke of a 24 × 24 icon; `fill` marks the main shape tinted in the group color. */
export type IconShape = { d: string; fill: boolean };

// One-letter names keep the long path tables readable: L = line only, F = line + tinted fill
const L = (d: string): IconShape => ({ d, fill: false });
const F = (d: string): IconShape => ({ d, fill: true });

const circle = (x: number, y: number, r: number) =>
	`M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;

const rect = (x: number, y: number, w: number, h: number, r: number) =>
	`M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}` +
	`h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`;

const grain = (y: number) =>
	F(`M12 ${y}c-1.8 0-3-1.2-3-3 1.8 0 3 1.2 3 3zM12 ${y}c1.8 0 3-1.2 3-3-1.8 0-3 1.2-3 3z`);

const SNOWFLAKE = L('M18 2.5v7M15 4.2l6 3.6M15 7.8l6-3.6');

/** Hand-drawn icon of every category. */
export const CATEGORY_ICONS: Record<CategoryKey, IconShape[]> = {
	OVOCIE_ZELENINA: [
		F('M12 7.5c-1.6-1.1-4.6-1.2-6.1 1-1.6 2.4-1 6.3 1 8.8 1.3 1.6 2.8 2.5 3.7 2 .9-.4 1.9-.4 2.8 0 .9.5 2.4-.4 3.7-2 2-2.5 2.6-6.4 1-8.8-1.5-2.2-4.5-2.1-6.1-1z'),
		L('M12 7.5c0-2 .6-3.3 2-4.3'),
		L('M12.6 5.6c1.4-.6 3-.5 4.2.4-1.3 1-3 1.1-4.2-.4z')
	],
	MASO_HYDINA: [
		F('M9.8 14.2c-2.3-2.3-2.1-6.4.6-9.1s6.8-2.9 9.1-.6.7 6.8-2 9.4-5.4 2.6-7.7.3z'),
		L('M10 14l-3.6 3.6'),
		L(circle(5.2, 17.2, 1.5)),
		L(circle(6.8, 18.8, 1.5))
	],
	RYBY_PLODY_MORA: [
		F('M6 12c2-3.5 5-5.5 8.5-5.5S20 9 21.5 12c-1.5 3-3.5 5.5-7 5.5S8 15.5 6 12z'),
		L('M6 12L2.5 8.5v7z'),
		L('M11.5 9.5c.8 1.6.8 3.4 0 5'),
		L(circle(17, 11, 0.6))
	],
	PECIVO_CHLIEB: [
		F('M3.5 16c0-4.6 3.8-8.5 8.5-8.5s8.5 3.9 8.5 8.5c0 1.1-.9 2-2 2h-13c-1.1 0-2-.9-2-2z'),
		L('M8.5 11l1.4 3'),
		L('M12 10l1.4 3.5'),
		L('M15.5 11l1.4 3')
	],
	LAHODKY_HOTOVE_JEDLA: [
		F('M4 17a8 8 0 0 1 16 0z'),
		L('M2.5 17h19'),
		L('M12 9V7'),
		L('M10.5 7h3'),
		L('M7.5 14a5 5 0 0 1 3-3')
	],
	MLIEKO_SMOTANA: [
		F('M7 9.5l2-4h6l2 4V20a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1z'),
		L('M9 5.5V3h6v2.5'),
		L('M7 9.5h10'),
		L('M9.5 14.5c.8-.8 1.7-.8 2.5 0s1.7.8 2.5 0')
	],
	SYRY: [
		F('M3 10.5h18V18a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z'),
		L('M3 10.5L15 5l6 5.5'),
		L(circle(8, 14.5, 1.3)),
		L(circle(14.5, 15.5, 1.6)),
		L(circle(18, 12.9, 0.8))
	],
	JOGURTY_DEZERTY: [
		F('M5.5 8.5h13l-1.4 11a1.5 1.5 0 0 1-1.5 1.3H8.4a1.5 1.5 0 0 1-1.5-1.3z'),
		L('M4.5 8.5h15'),
		L('M17 8.5l2.5-3.5'),
		L('M8 13.5h8')
	],
	MASLO_MARGARINY: [
		F('M3 13h13v5H3z'),
		L('M3 13l4-4h13l-4 4'),
		L('M16 18l4-4V9'),
		L('M10 11c.6-1.4 2.4-1.4 3 0')
	],
	VAJCIA_KVASNICE: [
		F('M12 3c3.6 0 6.5 5.4 6.5 10a6.5 6.5 0 0 1-13 0C5.5 8.4 8.4 3 12 3z'),
		L('M9 10c.3-1.3 1-2.4 1.8-3')
	],
	CESTOVINY_RYZA_STRUKOVINY: [
		F('M4 7c3 0 5 3 8 5-3 2-5 5-8 5-1 0-1.5-1.5-1.5-5S3 7 4 7z'),
		F('M20 7c-3 0-5 3-8 5 3 2 5 5 8 5 1 0 1.5-1.5 1.5-5S21 7 20 7z'),
		L('M5.5 10.5v3M18.5 10.5v3')
	],
	MUKA_CUKOR_PECENIE: [
		F('M7 7.5h10l1.5 11.7a1.5 1.5 0 0 1-1.5 1.8H7a1.5 1.5 0 0 1-1.5-1.8z'),
		L('M8 7.5c-.5-1.2-.5-2.5 0-3.5h8c.5 1 .5 2.3 0 3.5'),
		L('M12 18.5v-5'),
		L('M12 15.5c-1.4 0-2.3-.9-2.3-2.3 1.4 0 2.3.9 2.3 2.3zM12 15.5c1.4 0 2.3-.9 2.3-2.3-1.4 0-2.3.9-2.3 2.3z')
	],
	KONZERVY_ZAVARANINY: [
		L('M6 6a6 2 0 0 0 12 0a6 2 0 0 0-12 0'),
		L('M6 6v12a6 2 0 0 0 12 0V6'),
		F('M6 10a6 2 0 0 0 12 0v4a6 2 0 0 1-12 0z'),
		L('M10.5 6h3')
	],
	OLEJE_OCTY_DOCHUCOVADLA: [
		F('M10 2.5h4v3l2 3V20a1.5 1.5 0 0 1-1.5 1.5h-5A1.5 1.5 0 0 1 8 20V8.5l2-3z'),
		L('M10 5.5h4'),
		L('M12 12c1 1.3 1.5 2.1 1.5 2.8a1.5 1.5 0 0 1-3 0c0-.7.5-1.5 1.5-2.8z')
	],
	KORENINY_OMACKY: [
		F(rect(7, 9, 10, 12, 2)),
		L('M8 9V6.5A1.5 1.5 0 0 1 9.5 5h5A1.5 1.5 0 0 1 16 6.5V9'),
		L('M7 14h10'),
		L('M10.5 2.5v0M12 2v0M13.5 2.5v0')
	],
	RANAJKY_CEREALIE_DEMY: [
		F('M3 11h18c0 4.5-4 8-9 8s-9-3.5-9-8z'),
		L('M9 19.5h6'),
		L(circle(8, 8, 1.2)),
		L(circle(12, 7, 1.2)),
		L(circle(16, 8, 1.2))
	],
	MRAZENE_MASO_RYBY: [
		F('M2.5 15.5c1.5-2.5 4-4 6.5-4s4.5 2 5.5 4c-1 2-3 4-5.5 4s-5-1.5-6.5-4z'),
		L('M14.5 15.5l3-2.5v5z'),
		L(circle(6, 15, 0.5)),
		SNOWFLAKE
	],
	MRAZENA_ZELENINA_OVOCIE: [
		F('M3.5 20.5s1.2-6 5.5-10.2l4 4C8.8 18.8 3.5 20.5 3.5 20.5z'),
		L('M11 12.3l2.5-2.5'),
		L('M10.5 11.5c-.3-1.6 0-2.9 1-3.8'),
		L('M12.6 14.2c1.6.3 2.9 0 3.8-1'),
		L('M6 16.5l1.3 1.3M8 14l1 1'),
		SNOWFLAKE
	],
	MRAZENE_HOTOVE_JEDLA_PIZZA: [
		F('M12 21L4 6.5c5-3 11-3 16 0z'),
		L('M5.6 9.4c4-2.1 8.8-2.1 12.8 0'),
		L(circle(10.5, 11, 1.2)),
		L(circle(13.5, 14.5, 1)),
		L(circle(14, 10.2, 0.7))
	],
	ZMRZLINA_LADOVE_DEZERTY: [
		F('M7.5 11a4.5 4.5 0 1 1 9 0z'),
		L('M7.5 11L12 21l4.5-10'),
		L('M9.3 14.5h5.4')
	],
	COKOLADY_CUKROVINKY_KEKSY: [
		L(rect(6, 3, 12, 18, 1.5)),
		L('M6 8h12M12 3v10'),
		F('M6 13l2 1.2 2-1.2 2 1.2 2-1.2 2 1.2 2-1.2v6.5a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 19.5z')
	],
	SLANE_SNACKY_CHIPSY_ORIESKY: [
		F('M6.5 3.5c-1 2-1 4.5 0 6.5s1 7 0 10.5h11c-1-3.5-1-8.5 0-10.5s1-4.5 0-6.5z'),
		L('M5.5 3.5h13M5.5 20.5h13'),
		L('M9.5 14c1-2 4-2.5 5-.5-1 1.5-3.5 2-5 .5z')
	],
	KAVA_CAJ_KAKAO: [
		F('M4 9h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6z'),
		L('M17 10.5h1.5a2.5 2.5 0 0 1 0 5H17'),
		L('M8 3c-.8 1 .8 2 0 3.5M12 3c-.8 1 .8 2 0 3.5')
	],
	NEALKO_VODY_DZUSY_SIRUPY: [
		F('M6.6 11h10.8l-.8 8.6a1.5 1.5 0 0 1-1.5 1.4H8.9a1.5 1.5 0 0 1-1.5-1.4z'),
		L('M6 7h12l-1.4 12.6a1.5 1.5 0 0 1-1.5 1.4H8.9a1.5 1.5 0 0 1-1.5-1.4z'),
		L('M13 13l2.5-10 3 .5')
	],
	PIVO: [
		F('M5 8h10v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z'),
		L('M15 10.5h2a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2'),
		L('M4.5 8a2.5 2.5 0 0 1 2.5-3.5 3 3 0 0 1 5 0A2.5 2.5 0 0 1 15.5 8'),
		L('M8.5 12v5.5M11.5 12v5.5')
	],
	VINO: [
		F('M7.3 6.5h9.4c-.4 2.6-1.9 4.5-4.7 4.5S7.7 9.1 7.3 6.5z'),
		L('M7 3h10c.5 4-.5 8-5 8s-5.5-4-5-8z'),
		L('M12 11v9'),
		L('M8.5 20.5h7')
	],
	TVRDY_ALKOHOL: [
		F('M7 2.5h3v4l2 2.5V20a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V9l2-2.5z'),
		L('M5 13h7'),
		L('M14.5 14h5l-.7 6.2a1 1 0 0 1-1 .8h-1.6a1 1 0 0 1-1-.8z')
	],
	BIO_VEGAN_ZDRAVA_VYZIVA: [
		F('M4.5 19.5C4.5 10.5 10 4.5 19.5 4.5c0 9.5-6 15-15 15z'),
		L('M4.5 19.5L14 10'),
		L('M8.5 15.5h4.5M11 13V9.5')
	],
	BEZLEPKOVE_BEZLAKTOZOVE: [
		L('M12 21V8'),
		L('M12 5.5V3'),
		grain(9),
		grain(13),
		grain(17),
		L('M4 4l16 16')
	],
	SPORT_A_DOPLNKY_VYZIVY: [
		L('M7 12h10'),
		F(rect(3.5, 7, 3.5, 10, 1)),
		F(rect(17, 7, 3.5, 10, 1)),
		L('M2 10v4M22 10v4')
	],
	DETSKA_VYZIVA_PLIENKY: [
		L('M10.5 6.5v-2a1.5 1.5 0 0 1 3 0v2'),
		L(rect(8.5, 6.5, 7, 2.5, 0.8)),
		F('M9 9h6c.8 0 1.5.7 1.5 1.5v9A1.5 1.5 0 0 1 15 21H9a1.5 1.5 0 0 1-1.5-1.5v-9C7.5 9.7 8.2 9 9 9z'),
		L('M7.5 13h2.5M7.5 16h2.5')
	],
	CHOVATELSKE_POTREBY_KRMIVO: [
		F('M12 12c-2.5 0-5 3-5 5.2C7 19 8.5 20 10 19.6c1-.3 1.5-.6 2-.6s1 .3 2 .6c1.5.4 3-.6 3-2.4 0-2.2-2.5-5.2-5-5.2z'),
		L(circle(5.5, 10, 1.7)),
		L(circle(9.3, 6.3, 1.8)),
		L(circle(14.7, 6.3, 1.8)),
		L(circle(18.5, 10, 1.7))
	],
	KOZMETIKA_HYGIENA: [
		F(rect(7, 10, 10, 11, 2)),
		L('M10 10V8h4v2'),
		L('M12 8V4.5H8'),
		L('M12 13.5c.9 1.1 1.3 1.9 1.3 2.5a1.3 1.3 0 0 1-2.6 0c0-.6.4-1.4 1.3-2.5z')
	],
	CISTIACE_PRACIE_PROSTRIEDKY: [
		L('M7 3.5h7.5l2 2.5H9.5V9'),
		L('M13.5 6v3'),
		F('M8.5 9h6c1 3 1.5 6 1.5 10.5a1.5 1.5 0 0 1-1.5 1.5h-6A1.5 1.5 0 0 1 7 19.5C7 15 7.5 12 8.5 9z'),
		L('M19 3v0M20.5 5v0M19.5 7v0')
	],
	PAPIEROVY_PROGRAM: [
		F(circle(7.5, 9, 4.5)),
		L(circle(7.5, 9, 1.5)),
		L('M7.5 4.5h9.5a4 4.5 0 0 1 4 4.5v11h-9v-6.5'),
		L('M7.5 13.5H12'),
		L('M12 17h9')
	],
	DOMACNOST_A_KUCHYNA: [
		F('M4 10h16v7a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z'),
		L('M4 10c0-1.7 3.6-3 8-3s8 1.3 8 3'),
		L('M11 7V5.5h2V7'),
		L('M4 12.5H2M20 12.5h2')
	],
	OBLECENIE_OBUV: [
		F('M8 3.5L3 6l1.8 4.2L7 9.3V20h10V9.3l2.2.9L21 6l-5-2.5c-.5 1.5-2 2.5-4 2.5S8.5 5 8 3.5z')
	],
	DOM_ZAHRADA_DIELNA: [
		F('M5 10h9v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z'),
		L('M7 10V8a2.5 2.5 0 0 1 5 0v2'),
		L('M14 15l5.5-5.5'),
		L('M18 8l3 3'),
		L('M21.5 13.5v0M20 15v0')
	],
	ELEKTRONIKA_SPOTREBICE: [F(rect(3, 4, 18, 12, 2)), L('M12 16v4'), L('M8.5 20h7')],
	HRAKC_PAPIERNICKE_POTREBY: [
		F(circle(12, 13.5, 6.5)),
		L(circle(6.5, 7, 2.2)),
		L(circle(17.5, 7, 2.2)),
		L('M10 16a2 1.5 0 1 0 4 0a2 1.5 0 1 0-4 0'),
		L('M9.5 11.5v0M14.5 11.5v0')
	],
	AUTO_MOTO: [
		F('M3 16v-3.5l2-5A2 2 0 0 1 6.9 6h10.2a2 2 0 0 1 1.9 1.5l2 5V16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z'),
		L('M5 12h14'),
		L(circle(7.5, 17, 2)),
		L(circle(16.5, 17, 2))
	],
	OSTATNE: [F('M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z'), L('M3.5 7.5L12 12l8.5-4.5M12 12v9')]
};

/** Icons of the group tiles, plus "Všetko". */
export const GROUP_ICONS: Record<CategoryFilterGroup, IconShape[]> = {
	all: [
		F(rect(4, 4, 7, 7, 1.5)),
		L(rect(13, 4, 7, 7, 1.5)),
		L(rect(4, 13, 7, 7, 1.5)),
		L(rect(13, 13, 7, 7, 1.5))
	],
	fresh: [
		F('M3 10h18l-1.6 9a2 2 0 0 1-2 1.6H6.6a2 2 0 0 1-2-1.6z'),
		L('M7.5 10l3-6M16.5 10l-3-6'),
		L('M9 13.5v4M12 13.5v4M15 13.5v4')
	],
	pantry: [
		L(rect(7, 3, 10, 3, 1)),
		F('M7.5 6h9c1.4 1.2 2 2.8 2 4.5V19a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-8.5c0-1.7.6-3.3 2-4.5z'),
		L('M5.5 12h13M5.5 16.5h13')
	],
	frozen: [
		F(circle(12, 12, 2.2)),
		L('M12 2.5v7.3M12 14.2v7.3M3.8 7.2l6.3 3.7M13.9 13.1l6.3 3.7M3.8 16.8l6.3-3.7M13.9 10.9l6.3-3.7'),
		L('M9.5 3.8L12 6.3l2.5-2.5M9.5 20.2l2.5-2.5 2.5 2.5')
	],
	treats: [
		F(circle(12, 12, 4)),
		L('M8 12L3.5 8.5v7zM16 12l4.5-3.5v7z'),
		L('M10.5 9l3 6')
	],
	diet: [
		F('M12 20s-7.5-4.5-7.5-10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10C19.5 15.5 12 20 12 20z'),
		L('M12 7.6c0-2.2 1.3-3.9 3.6-4.6.2 2.3-1.1 4-3.6 4.6z')
	],
	drugstore: [
		F(rect(6, 9, 9, 12, 2)),
		L('M9 9V6.5h3V9'),
		L('M10.5 6.5V4h3'),
		L(circle(18.5, 8, 1.8)),
		L(circle(17.5, 13.5, 1.2)),
		L(circle(20, 4, 1))
	],
	home: [
		F('M4 11L12 4l8 7v8.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19.5z'),
		L('M10 21v-5.5h4V21')
	]
};

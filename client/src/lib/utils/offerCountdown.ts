const MS_IN_DAY = 1000 * 60 * 60 * 24;

/** Short Slovak label of when an offer starts or ends, e.g. "Končí zajtra" or "3 dni do konca". */
export function offerCountdown(
	validFrom: string,
	validUntil: string,
	today: Date = new Date()
): string {
	if (!validUntil) return 'Neznámy stav';

	const diffToStart = Math.round((new Date(validFrom).getTime() - today.getTime()) / MS_IN_DAY);
	const diffToEnd = Math.ceil((new Date(validUntil).getTime() - today.getTime()) / MS_IN_DAY);

	if (diffToEnd < 0) return 'Skončilo';
	if (diffToStart > 0) {
		if (diffToStart === 1) return 'Začína zajtra';
		return `Začína o ${diffToStart} dni`;
	}
	if (diffToEnd === 0) return 'Končí dnes';
	if (diffToEnd === 1) return 'Končí zajtra';
	return `${diffToEnd} dni do konca`;
}

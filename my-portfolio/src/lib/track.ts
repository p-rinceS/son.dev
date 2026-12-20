// Sends visit events to /api/track for the /stats page. Skipped when the browser
// asks not to be tracked (Do Not Track or Global Privacy Control).

const ENDPOINT = '/api/track';

function optedOut() {
	const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
	return nav.doNotTrack === '1' || nav.globalPrivacyControl === true;
}

/** One id per browser tab, kept across reloads. */
function sessionId() {
	let id = sessionStorage.getItem('sid');
	if (!id) {
		id = crypto.randomUUID();
		sessionStorage.setItem('sid', id);
	}
	return id;
}

function send(data: Record<string, string>) {
	if (optedOut()) return;
	const body = JSON.stringify({ s: sessionId(), ...data });
	// sendBeacon survives the page closing; fall back to fetch where it's missing.
	if (!navigator.sendBeacon?.(ENDPOINT, new Blob([body], { type: 'text/plain' }))) {
		fetch(ENDPOINT, { method: 'POST', body, keepalive: true }).catch(() => {});
	}
}

/**
 * Starts tracking: logs the first view and, until the returned function is called,
 * clicks on links to other sites and when the visitor leaves.
 */
export function startTracking(tab: string) {
	const params = new URLSearchParams(location.search);
	send({
		k: 'view',
		t: tab,
		r: document.referrer,
		ref: params.get('ref') ?? params.get('utm_source') ?? ''
	});

	const onClick = (event: MouseEvent) => {
		const link = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
		if (!link || link.host === location.host) return;
		send({ k: 'link', t: (link.host + link.pathname).replace(/^www\./, '').replace(/\/$/, '') });
	};
	const onHide = () => {
		if (document.visibilityState === 'hidden') send({ k: 'leave' });
	};

	document.addEventListener('click', onClick, { capture: true });
	document.addEventListener('visibilitychange', onHide);
	return () => {
		document.removeEventListener('click', onClick, { capture: true });
		document.removeEventListener('visibilitychange', onHide);
	};
}

export function trackTab(tab: string) {
	send({ k: 'tab', t: tab });
}

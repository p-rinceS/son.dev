/**
 * Light/dark theme. The starting theme is set by the script in app.html
 * (saved choice, else the device's setting); this keeps it in sync after that.
 */
export const theme = $state({ dark: false });

/** Read the theme app.html already applied. Call once in the browser. */
export function initTheme() {
	theme.dark = document.documentElement.dataset.theme === 'dark';
}

export function toggleTheme() {
	theme.dark = !theme.dark;
	const value = theme.dark ? 'dark' : 'light';
	document.documentElement.dataset.theme = value;
	try {
		localStorage.setItem('theme', value);
	} catch {
		// Private mode or storage blocked: the toggle still works for this visit.
	}
}

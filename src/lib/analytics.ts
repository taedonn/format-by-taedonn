import { analyticsId, siteUrl } from './site';

/** Sends a command to the Google tag, which ignores arrays and needs an arguments object. */
const gtag: (...command: unknown[]) => void = function () {
	// eslint-disable-next-line prefer-rest-params
	(window.dataLayer ??= []).push(arguments);
};

/**
 * Only the real site is counted, not development or preview builds. Never send the text in the
 * editor.
 */
const isEnabled = () => location.origin === siteUrl;

/** Loads Google Analytics through its Google tag, which counts the first page by itself. */
export function startAnalytics() {
	if (!isEnabled()) return;
	gtag('js', new Date());

	const script = document.createElement('script');
	script.async = true;
	script.src = `https://www.googletagmanager.com/gtm.js?id=${analyticsId}`;
	document.head.append(script);
}

/** Counts a page that was opened without reloading, which the Google tag does not notice. */
export function trackPageView() {
	if (isEnabled()) gtag('event', 'page_view');
}

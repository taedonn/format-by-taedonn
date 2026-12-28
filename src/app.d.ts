// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	interface Window {
		/** Ad requests, handled by the AdSense script */
		adsbygoogle?: object[];
		/** Commands for the Google tag, see analytics.ts */
		dataLayer?: unknown[];
	}

	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};

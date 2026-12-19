import { browser } from '$app/env';
import {
	THEME_STORAGE_KEY,
	parseThemePreference,
	themePreferenceToColorScheme,
	type ResolvedTheme,
	type ThemePreference
} from './theme';

class ThemeState {
	preference = $state<ThemePreference>('system');
	systemScheme = $state<ResolvedTheme>('light');
	#subscribers = 0;
	#cleanup: (() => void) | null = null;

	applyMeta(preference: ThemePreference) {
		if (!browser) return;
		const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
		meta?.setAttribute('content', themePreferenceToColorScheme(preference));
	}

	readCurrentPreference(): ThemePreference {
		if (!browser) return 'system';
		try {
			return parseThemePreference(localStorage.getItem(THEME_STORAGE_KEY));
		} catch {
			const metaContent = document
				.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')
				?.getAttribute('content');
			return parseThemePreference(metaContent);
		}
	}

	set(next: ThemePreference) {
		this.preference = next;
		this.applyMeta(next);
		if (!browser) return;
		try {
			if (next === 'system') {
				localStorage.removeItem(THEME_STORAGE_KEY);
			} else {
				localStorage.setItem(THEME_STORAGE_KEY, next);
			}
		} catch {
			// Ignore blocked storage access while preserving the active runtime override.
		}
	}

	connect(): () => void {
		if (!browser) return () => {};

		this.#subscribers += 1;
		if (this.#subscribers === 1) {
			this.preference = this.readCurrentPreference();
			this.applyMeta(this.preference);

			const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
			this.systemScheme = mediaQuery.matches ? 'dark' : 'light';

			const onMediaChange = (event: MediaQueryListEvent) => {
				this.systemScheme = event.matches ? 'dark' : 'light';
			};
			const onStorage = (event: StorageEvent) => {
				if (event.key !== null && event.key !== THEME_STORAGE_KEY) return;
				const next = parseThemePreference(event.newValue);
				this.preference = next;
				this.applyMeta(next);
			};

			mediaQuery.addEventListener('change', onMediaChange);
			window.addEventListener('storage', onStorage);

			this.#cleanup = () => {
				mediaQuery.removeEventListener('change', onMediaChange);
				window.removeEventListener('storage', onStorage);
			};
		}

		return () => {
			this.#subscribers = Math.max(0, this.#subscribers - 1);
			if (this.#subscribers === 0 && this.#cleanup) {
				this.#cleanup();
				this.#cleanup = null;
			}
		};
	}
}

export const themeState = new ThemeState();

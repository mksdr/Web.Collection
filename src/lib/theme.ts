export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';
export type ColorSchemeMetaContent = 'light dark' | 'light' | 'dark';

export const THEME_STORAGE_KEY = 'wc:site:theme';

export const THEME_OPTIONS: readonly { value: ThemePreference; label: string }[] = [
	{ value: 'system', label: '시스템' },
	{ value: 'light', label: '라이트' },
	{ value: 'dark', label: '다크' }
];

export function parseThemePreference(value: string | null | undefined): ThemePreference {
	if (value === 'light' || value === 'dark') {
		return value;
	}
	return 'system';
}

export function themePreferenceToColorScheme(preference: ThemePreference): ColorSchemeMetaContent {
	return preference === 'system' ? 'light dark' : preference;
}

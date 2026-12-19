import { describe, expect, it } from 'vitest';
import { parseThemePreference, themePreferenceToColorScheme } from './theme';

describe('theme helpers', () => {
	it('parses valid theme preferences and falls back to system', () => {
		expect(parseThemePreference('light')).toBe('light');
		expect(parseThemePreference('dark')).toBe('dark');
		expect(parseThemePreference('system')).toBe('system');
		expect(parseThemePreference(null)).toBe('system');
		expect(parseThemePreference(undefined)).toBe('system');
		expect(parseThemePreference('sepia')).toBe('system');
	});

	it('maps theme preference to meta color-scheme content', () => {
		expect(themePreferenceToColorScheme('system')).toBe('light dark');
		expect(themePreferenceToColorScheme('light')).toBe('light');
		expect(themePreferenceToColorScheme('dark')).toBe('dark');
	});
});

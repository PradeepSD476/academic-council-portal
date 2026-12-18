import { describe, it, expect } from 'vitest';
import careerVaultTemplate, { experienceUrl } from '../../templates/careerVaultTemplate.js';

describe('career vault email links to the experience itself', () => {
    it('links the button and the text version to the experience page', () => {
        const { html, text } = careerVaultTemplate({ name: 'A', experienceId: 42, experienceTitle: 'T', experienceType: 'INTERNSHIP' });
        const url = 'https://acc.iitp.ac.in/dashboard/career-vault/experiences/42';
        expect(html).toContain(`href="${url}"`);
        expect(text).toContain(url);
    });
    it('falls back to the portal when the id is missing or not a number', () => {
        expect(experienceUrl(undefined)).toBe('https://acc.iitp.ac.in');
        expect(experienceUrl('7"><script>')).toBe('https://acc.iitp.ac.in');
        expect(experienceUrl('7')).toBe('https://acc.iitp.ac.in/dashboard/career-vault/experiences/7');
    });
});

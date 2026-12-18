/** The products offered through their own public sites. Matches the API's offering names. */
export const OFFERINGS = ['dayuse', 'backcountry'] as const;

export type Offering = (typeof OFFERINGS)[number];

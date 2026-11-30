import type { CitizenSubmission, SubmissionSource } from './types';

// A site instance: one site ID at one location. Site codes can be reused at
// different places (e.g. C1 in Greece and Portugal), so the coordinate is part
// of the identity.
export interface SiteGroup {
	key: string;
	source: SubmissionSource;
	siteId: string;
	latitude: number;
	longitude: number;
	submissions: CitizenSubmission[]; // newest first
	latest: CitizenSubmission;
}

function siteIdOf(submission: CitizenSubmission): string {
	return (
		submission.researchSite ??
		submission.userGeneratedSite ??
		'unknown'
	);
}

export function siteGroupKey(submission: CitizenSubmission): string {
	return [
		submission.source,
		siteIdOf(submission),
		submission.latitude.toFixed(5),
		submission.longitude.toFixed(5),
	].join(':');
}

export function groupSubmissions(
	submissions: CitizenSubmission[],
): Map<string, SiteGroup> {
	const groups = new Map<string, SiteGroup>();

	for (const submission of submissions) {
		const key = siteGroupKey(submission);
		let group = groups.get(key);
		if (!group) {
			group = {
				key,
				source: submission.source,
				siteId: siteIdOf(submission),
				latitude: submission.latitude,
				longitude: submission.longitude,
				submissions: [],
				latest: submission,
			};
			groups.set(key, group);
		}
		group.submissions.push(submission);
	}

	for (const group of groups.values()) {
		group.submissions.sort((a, b) =>
			b.createdAt.localeCompare(a.createdAt),
		);
		group.latest = group.submissions[0];
	}

	return groups;
}

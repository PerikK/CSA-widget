import type { CitizenSubmission } from './types';

export interface DetailRow {
	label: string;
	value: string;
}

export function formatDate(iso: string | null | undefined): string {
	if (!iso) return 'Not provided';
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return iso;
	return d.toLocaleDateString(undefined, {
		year: 'numeric',
		month: 'short',
		day: 'numeric',
	});
}

export function formatDateTime(iso: string): string {
	const d = new Date(iso);
	if (Number.isNaN(d.getTime())) return iso;
	return d.toLocaleString(undefined, {
		year: 'numeric',
		month: 'short',
		day: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
	});
}

function text(value: string | null | undefined): string {
	return value && value.trim() ? value : 'Not provided';
}

function yesNo(value: boolean | null | undefined): string {
	if (value === true) return 'Yes';
	if (value === false) return 'No';
	return 'Not provided';
}

function list(value: string[] | null | undefined): string {
	return value && value.length ? value.join(', ') : 'Not provided';
}

function num(
	value: number | null | undefined,
	suffix = '',
): string {
	return value == null ? 'Not provided' : `${value}${suffix}`;
}

export function submissionDetailRows(
	submission: CitizenSubmission,
): DetailRow[] {
	return [
		{ label: 'Date', value: formatDate(submission.createdAt) },
		{ label: 'Channel form', value: text(submission.channelForm) },
		{
			label: 'Bottom channel type',
			value: text(submission.bottomChannelType),
		},
		{
			label: 'Bank channel type',
			value: text(submission.banksChannelType),
		},
		{ label: 'Habitats', value: list(submission.habitats) },
		{
			label: 'Fallen biomass',
			value: list(submission.fallenBiomassTypes),
		},
		{ label: 'Water flow', value: text(submission.waterFlow) },
		{ label: 'Water color', value: text(submission.waterColor) },
		{
			label: 'Water abstraction',
			value: yesNo(submission.waterAbstraction),
		},
		{ label: 'Has dams', value: yesNo(submission.hasDams) },
		{
			label: 'Number of dams',
			value: num(submission.numberOfDams),
		},
		{ label: 'Pipes', value: yesNo(submission.pipes) },
		{
			label: 'Water discharge',
			value: yesNo(submission.waterDischarge),
		},
		{ label: 'Construction', value: yesNo(submission.construction) },
		{
			label: 'Water height',
			value: num(submission.waterHeight, ' m'),
		},
		{
			label: 'Impervious areas (left)',
			value: yesNo(submission.imperviousAreasLeft),
		},
		{
			label: 'Impervious areas (right)',
			value: yesNo(submission.imperviousAreasRight),
		},
		{
			label: 'Vegetation covered (left)',
			value: yesNo(submission.isVegetationCoveredLeft),
		},
		{
			label: 'Vegetation covered (right)',
			value: yesNo(submission.isVegetationCoveredRight),
		},
		{
			label: 'Vegetation type (left)',
			value: text(submission.vegetationTypeLeft),
		},
		{
			label: 'Vegetation type (right)',
			value: text(submission.vegetationTypeRight),
		},
		{
			label: 'Invasive species present',
			value: yesNo(submission.hasInvasivePlantSpecies),
		},
		{
			label: 'Invasive species',
			value: text(submission.invasivePlantSpecies),
		},
		{
			label: 'Recent vegetation cuts',
			value: yesNo(submission.recentVegetationCuts),
		},
		{ label: 'Joy', value: num(submission.joy) },
		{ label: 'Serenity', value: num(submission.serenity) },
		{ label: 'Anger', value: num(submission.anger) },
		{ label: 'Fear', value: num(submission.fear) },
	];
}

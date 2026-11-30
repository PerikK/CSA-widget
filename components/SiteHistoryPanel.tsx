'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ASSESSMENT_META, assessmentMeta } from '@/lib/assessment';
import {
	formatDate,
	formatDateTime,
	submissionDetailRows,
} from '@/lib/submissionDetails';
import type { SiteGroup } from '@/lib/submissionGroups';
import type { CitizenSubmission } from '@/lib/types';

const SOURCE_LABELS = {
	research: 'Research Site',
	userGenerated: 'User Generated',
} as const;

const ASSESSMENTS = ['GOOD', 'MODERATE', 'POOR'] as const;
type AssessmentFilter = 'ALL' | (typeof ASSESSMENTS)[number];

function AssessmentBadge({
	assessment,
}: {
	assessment: string;
}) {
	const meta = assessmentMeta(assessment);
	return (
		<span
			className='inline-flex items-center justify-center rounded-full px-2 py-0.5 text-[11px] font-semibold leading-none text-white'
			style={{ backgroundColor: meta.color }}
		>
			{meta.label}
		</span>
	);
}

function DetailGrid({ submission }: { submission: CitizenSubmission }) {
	const rows = submissionDetailRows(submission);
	return (
		<dl className='grid grid-cols-1 gap-x-6 sm:grid-cols-2'>
			{rows.map(row => (
				<div
					key={row.label}
					className='flex items-start gap-1.5 border-b border-zinc-100 py-1.5 text-[11px] dark:border-zinc-800'
				>
					<dt className='text-zinc-500 dark:text-zinc-400'>
						{row.label}:
					</dt>
					<dd className='font-medium text-zinc-800 dark:text-zinc-200'>
						{row.value}
					</dd>
				</div>
			))}
		</dl>
	);
}

function HistoryTimeline({
	submissions,
}: {
	submissions: CitizenSubmission[];
}) {
	const newest = submissions[0];
	const oldest = submissions[submissions.length - 1];

	return (
		<div>
			<div className='flex flex-wrap items-center gap-0.5'>
				{[...submissions].reverse().map((submission, index) => {
					const meta = assessmentMeta(submission.overallAssessment);
					return (
						<span
							key={`${submission.createdAt}-${index}`}
							className='h-1.5 w-1.5 rounded-full'
							style={{ backgroundColor: meta.color }}
							title={`${formatDateTime(submission.createdAt)} · ${meta.label}`}
						/>
					);
				})}
			</div>
			<div className='mt-1 flex justify-between text-[10px] text-zinc-500 dark:text-zinc-400'>
				<span>{formatDate(oldest.createdAt)}</span>
				<span>{formatDate(newest.createdAt)}</span>
			</div>
		</div>
	);
}

function monthLabel(key: string): string {
	const [year, month] = key.split('-');
	return new Date(
		Number(year),
		Number(month) - 1,
		1,
	).toLocaleDateString(undefined, {
		month: 'short',
		year: 'numeric',
	});
}

function HistoryChart({
	submissions,
}: {
	submissions: CitizenSubmission[];
}) {
	const series = useMemo(() => {
		const byMonth = new Map<
			string,
			{ good: number; moderate: number; poor: number }
		>();

		for (const submission of submissions) {
			const key = submission.createdAt.slice(0, 7);
			const entry = byMonth.get(key) ?? {
				good: 0,
				moderate: 0,
				poor: 0,
			};
			if (submission.overallAssessment === 'GOOD') entry.good += 1;
			else if (
				submission.overallAssessment === 'MODERATE'
			)
				entry.moderate += 1;
			else if (submission.overallAssessment === 'POOR')
				entry.poor += 1;
			byMonth.set(key, entry);
		}

		return [...byMonth.entries()]
			.sort(([a], [b]) => a.localeCompare(b))
			.map(([key, counts]) => ({
				key,
				...counts,
				total: counts.good + counts.moderate + counts.poor,
			}));
	}, [submissions]);

	const max = Math.max(...series.map(s => s.total), 1);

	return (
		<div>
			<div className='flex h-40 items-end gap-3 overflow-x-auto px-1'>
				{series.map(month => (
					<div
						key={month.key}
						className='flex h-full min-w-10 flex-1 flex-col items-center gap-1'
					>
						<span className='text-[10px] text-zinc-500 dark:text-zinc-400'>
							{month.total}
						</span>
						<div className='flex w-full flex-1 items-end justify-center'>
							<div
								className='flex w-full max-w-12 flex-col-reverse overflow-hidden rounded-t-md bg-zinc-100 dark:bg-zinc-800'
								style={{
									height: `${Math.max(
										(month.total / max) * 100,
										3,
									)}%`,
								}}
								title={`${monthLabel(month.key)}: ${month.total} submissions`}
							>
								{month.good > 0 && (
									<div
										style={{
											flex: month.good,
											backgroundColor:
												ASSESSMENT_META.good.color,
										}}
									/>
								)}
								{month.moderate > 0 && (
									<div
										style={{
											flex: month.moderate,
											backgroundColor:
												ASSESSMENT_META.moderate
													.color,
										}}
									/>
								)}
								{month.poor > 0 && (
									<div
										style={{
											flex: month.poor,
											backgroundColor:
												ASSESSMENT_META.poor.color,
										}}
									/>
								)}
							</div>
						</div>
						<span className='whitespace-nowrap text-[10px] text-zinc-500 dark:text-zinc-400'>
							{monthLabel(month.key)}
						</span>
					</div>
				))}
			</div>
			<div className='mt-2 flex gap-3 text-[10px] text-zinc-500 dark:text-zinc-400'>
				<span className='inline-flex items-center gap-1'>
					<span
						className='h-2 w-2 rounded-full'
						style={{
							backgroundColor: ASSESSMENT_META.good.color,
						}}
					/>
					Good
				</span>
				<span className='inline-flex items-center gap-1'>
					<span
						className='h-2 w-2 rounded-full'
						style={{
							backgroundColor:
								ASSESSMENT_META.moderate.color,
						}}
					/>
					Moderate
				</span>
				<span className='inline-flex items-center gap-1'>
					<span
						className='h-2 w-2 rounded-full'
						style={{
							backgroundColor: ASSESSMENT_META.poor.color,
						}}
					/>
					Poor
				</span>
			</div>
		</div>
	);
}

function HistoryStats({ group }: { group: SiteGroup }) {
	const submissions = group.submissions;
	const counts = { GOOD: 0, MODERATE: 0, POOR: 0 };

	for (const submission of submissions) {
		if (submission.overallAssessment in counts) {
			counts[
				submission.overallAssessment as keyof typeof counts
			] += 1;
		}
	}

	const latest = submissions[0];
	const oldest = submissions[submissions.length - 1];
	const goodShare = submissions.length
		? Math.round((counts.GOOD / submissions.length) * 100)
		: 0;

	return (
		<>
			<div className='grid grid-cols-2 gap-2 lg:grid-cols-4'>
				<div className='rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-2 dark:border-zinc-700 dark:bg-zinc-800/50'>
					<div className='text-[10px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400'>
						Submissions
					</div>
					<div className='text-sm font-bold'>
						{submissions.length}
					</div>
				</div>
				<div className='rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-2 dark:border-zinc-700 dark:bg-zinc-800/50'>
					<div className='text-[10px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400'>
						Latest
					</div>
					<div className='mt-0.5'>
						<AssessmentBadge
							assessment={latest.overallAssessment}
						/>
					</div>
				</div>
				<div className='rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-2 dark:border-zinc-700 dark:bg-zinc-800/50'>
					<div className='text-[10px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400'>
						Range
					</div>
					<div className='text-[11px] font-semibold'>
						{formatDate(oldest.createdAt)} –{' '}
						{formatDate(latest.createdAt)}
					</div>
				</div>
				<div className='rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 py-2 dark:border-zinc-700 dark:bg-zinc-800/50'>
					<div className='text-[10px] uppercase tracking-wide text-zinc-500 dark:text-zinc-400'>
						Good share
					</div>
					<div className='text-sm font-bold'>{goodShare}%</div>
				</div>
			</div>
			<div className='mt-2 flex flex-wrap gap-1.5 text-[10px]'>
				<span
					className='rounded-full border border-zinc-200 px-2 py-0.5 dark:border-zinc-700'
					style={{ color: ASSESSMENT_META.good.color }}
				>
					Good {counts.GOOD}
				</span>
				<span
					className='rounded-full border border-zinc-200 px-2 py-0.5 dark:border-zinc-700'
					style={{ color: ASSESSMENT_META.moderate.color }}
				>
					Moderate {counts.MODERATE}
				</span>
				<span
					className='rounded-full border border-zinc-200 px-2 py-0.5 dark:border-zinc-700'
					style={{ color: ASSESSMENT_META.poor.color }}
				>
					Poor {counts.POOR}
				</span>
			</div>
		</>
	);
}

function SubmissionHistoryItem({
	submission,
}: {
	submission: CitizenSubmission;
}) {
	return (
		<details className='group rounded-lg border border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-900'>
			<summary className='flex cursor-pointer list-none items-center gap-2 px-2.5 py-2 text-xs [&::-webkit-details-marker]:hidden'>
				<span className='font-semibold'>
					{formatDate(submission.createdAt)}
				</span>
				<AssessmentBadge
					assessment={submission.overallAssessment}
				/>
				<span className='ml-auto text-zinc-400 transition-transform group-open:rotate-90'>
					›
				</span>
			</summary>
			<div className='border-t border-zinc-100 px-2.5 py-2 dark:border-zinc-800'>
				<DetailGrid submission={submission} />
			</div>
		</details>
	);
}

export default function SiteHistoryPanel({
	group,
	onClose,
}: {
	group: SiteGroup;
	onClose: () => void;
}) {
	const [filter, setFilter] = useState<AssessmentFilter>('ALL');
	const [sortDesc, setSortDesc] = useState(true);
	const panelRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const onKeyDown = (event: KeyboardEvent) => {
			if (event.key === 'Escape') onClose();
		};
		document.addEventListener('keydown', onKeyDown);
		panelRef.current?.focus();
		return () => {
			document.removeEventListener('keydown', onKeyDown);
		};
	}, [onClose]);

	const submissions = useMemo(() => {
		const filtered = group.submissions.filter(
			submission =>
				filter === 'ALL' ||
				submission.overallAssessment === filter,
		);
		return [...filtered].sort((a, b) =>
			sortDesc
				? b.createdAt.localeCompare(a.createdAt)
				: a.createdAt.localeCompare(b.createdAt),
		);
	}, [group.submissions, filter, sortDesc]);

	const latest = group.submissions[0];
	const oldest = group.submissions[group.submissions.length - 1];
	const sourceLabel = SOURCE_LABELS[group.source];

	return (
		<div
			ref={panelRef}
			role='dialog'
			aria-labelledby='site-history-title'
			tabIndex={-1}
			className='absolute inset-2 z-[1002] flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl outline-none dark:border-zinc-700 dark:bg-zinc-900 md:inset-y-3 md:left-[262px] md:right-[60px] md:ml-auto md:max-w-[1000px]'
		>
			<div className='flex shrink-0 items-start justify-between gap-3 border-b border-zinc-200 px-4 py-3 dark:border-zinc-700'>
				<div>
					<h2
						id='site-history-title'
						className='text-lg font-semibold'
					>
						{group.siteId}
					</h2>
					<div className='mt-0.5 text-xs text-zinc-500 dark:text-zinc-400'>
						{sourceLabel} · {group.submissions.length}{' '}
						submissions · {formatDate(oldest.createdAt)} –{' '}
						{formatDate(latest.createdAt)}
					</div>
				</div>
				<button
					type='button'
					onClick={onClose}
					aria-label='Back to map'
					className='shrink-0 rounded-md border border-zinc-200 px-2 py-1 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800'
				>
					✕{' '}
					<span className='hidden sm:inline'>
						Back to map
					</span>
				</button>
			</div>
			<div className='min-h-0 flex-1 overflow-y-auto px-4 py-3'>
				<div className='grid grid-cols-1 gap-4 lg:grid-cols-2'>
					<div className='flex flex-col gap-3'>
						<HistoryStats group={group} />
						<HistoryTimeline
							submissions={group.submissions}
						/>
						<div className='rounded-lg border border-zinc-200 p-3 dark:border-zinc-700'>
							<h3 className='mb-2 text-sm font-semibold'>
								Submissions by month
							</h3>
							<HistoryChart
								submissions={group.submissions}
							/>
						</div>
					</div>
					<div className='flex min-h-0 flex-col'>
						<h3 className='mb-2 text-sm font-semibold'>
							Submission history
						</h3>
						<div className='flex flex-wrap items-center gap-1.5'>
							{(['ALL', ...ASSESSMENTS] as AssessmentFilter[]).map(
								value => (
									<button
										key={value}
										type='button'
										onClick={() => setFilter(value)}
										className={`rounded-full border px-2.5 py-1 text-[11px] ${
											filter === value
												? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
												: 'border-zinc-200 text-zinc-500 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800'
										}`}
									>
										{value === 'ALL'
											? 'All'
											: assessmentMeta(value).label}
									</button>
								),
							)}
							<button
								type='button'
								onClick={() =>
									setSortDesc(value => !value)
								}
								className='ml-auto rounded-full border border-zinc-200 px-2.5 py-1 text-[11px] text-zinc-500 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-400 dark:hover:bg-zinc-800'
							>
								{sortDesc
									? 'Newest first ↓'
									: 'Oldest first ↑'}
							</button>
						</div>
						<div className='mt-2 flex flex-col gap-1.5 lg:max-h-[52vh] lg:overflow-y-auto lg:pr-1'>
							{submissions.map((submission, index) => (
								<SubmissionHistoryItem
									key={`${submission.createdAt}-${index}`}
									submission={submission}
								/>
							))}
						</div>
						<div className='mt-2 text-[10px] text-zinc-500 dark:text-zinc-400'>
							Showing {submissions.length} of{' '}
							{group.submissions.length} submissions
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}

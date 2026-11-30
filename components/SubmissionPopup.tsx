'use client';

import { assessmentMeta } from '@/lib/assessment';
import {
	formatDate,
	submissionDetailRows,
} from '@/lib/submissionDetails';
import type { CitizenSubmission } from '@/lib/types';

interface SubmissionPopupProps {
	submission: CitizenSubmission;
	historyCount: number;
	onOpenHistory: () => void;
}

function HistoryIcon() {
	return (
		<svg
			viewBox='0 0 24 24'
			className='h-3 w-3 shrink-0'
			fill='none'
			stroke='currentColor'
			strokeWidth='2'
			strokeLinecap='round'
			strokeLinejoin='round'
			aria-hidden='true'
		>
			<path d='M3 12a9 9 0 1 0 3-6.7' />
			<path d='M3 4v5h5' />
			<path d='M12 7v5l3 2' />
		</svg>
	);
}

export default function SubmissionPopup({
	submission,
	historyCount,
	onOpenHistory,
}: SubmissionPopupProps) {
	const meta = assessmentMeta(submission.overallAssessment);
	const site =
		submission.researchSite ??
		submission.userGeneratedSite ??
		'Not provided';
	const rows = submissionDetailRows(submission);
	const canOpenHistory = historyCount > 1;

	return (
		<div className='text-sm font-sans'>
			<div className='text-base font-semibold text-zinc-900 dark:text-zinc-100'>
				{site}
			</div>
			<div className='mt-1 flex items-center gap-2'>
				<span
					className='inline-flex items-center justify-center rounded-full py-2 px-2 text-xs font-semibold leading-none text-white'
					style={{ backgroundColor: meta.color }}
				>
					{meta.label}
				</span>
				<span className='text-xs text-zinc-500 dark:text-zinc-400'>
					{formatDate(submission.createdAt)}
				</span>
			</div>
			<details className='mt-2'>
				<summary className='cursor-pointer select-none rounded-md px-1 py-0.5 text-xs font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800'>
					Details
				</summary>
				<dl className='mt-2 grid max-h-40 grid-cols-1 gap-x-6 overflow-y-auto pr-1 scrollbar-thin md:grid-cols-2 lg:grid-cols-3'>
					{rows.map(row => (
						<div
							key={row.label}
							className='flex items-start gap-1.5 border-b border-zinc-100 py-1.5 dark:border-zinc-800'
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
				<button
					type='button'
					onClick={onOpenHistory}
					disabled={!canOpenHistory}
					title={
						canOpenHistory
							? `View all ${historyCount} submissions`
							: 'Only one submission for this site'
					}
					className='mt-2 flex w-full items-center justify-center gap-1.5 rounded-md border border-zinc-200 px-2 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800 dark:disabled:hover:bg-transparent'
				>
					<HistoryIcon />
					Submissions history
					{canOpenHistory ? ` (${historyCount})` : ''}
				</button>
			</details>
		</div>
	);
}

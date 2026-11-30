'use client';

import {
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { flushSync } from 'react-dom';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { assessmentMeta } from '@/lib/assessment';
import { PIN_PATH, PIN_VIEWBOX } from '@/lib/markers';
import { groupSubmissions, siteGroupKey } from '@/lib/submissionGroups';
import type {
	CitizenSubmission,
	SourceStatus,
	SourceVisibility,
	SubmissionSource,
	SubmissionsResponse,
} from '@/lib/types';
import SubmissionPopup from './SubmissionPopup';
import SiteHistoryPanel from './SiteHistoryPanel';

type Status = 'loading' | 'ready' | 'error';

const pinIcons: Record<string, L.DivIcon> = {};

function getPinIcon(color: string): L.DivIcon {
	let icon = pinIcons[color];
	if (!icon) {
		icon = L.divIcon({
			className: '',
			html: `<svg width="24" height="36" viewBox="${PIN_VIEWBOX}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="${PIN_PATH}" fill="${color}" stroke="#ffffff" stroke-width="2" /><circle cx="12" cy="12" r="4" fill="#ffffff" /></svg>`,
			iconSize: [24, 36],
			iconAnchor: [12, 36],
			popupAnchor: [0, -34],
		});
		pinIcons[color] = icon;
	}
	return icon;
}

interface MapProps {
	refreshKey: number;
	onStatus: (sources: Record<SubmissionSource, SourceStatus>) => void;
	visibleSources: SourceVisibility;
}

export default function Map({
	refreshKey,
	onStatus,
	visibleSources,
}: MapProps) {
	const containerRef = useRef<HTMLDivElement>(null);
	const mapRef = useRef<L.Map | null>(null);
	const markersRef = useRef<L.LayerGroup | null>(null);
	const [submissions, setSubmissions] = useState<CitizenSubmission[]>([]);
	const [status, setStatus] = useState<Status>('loading');
	const [error, setError] = useState<string | null>(null);
	const [historyKey, setHistoryKey] = useState<string | null>(null);
	const historyKeyRef = useRef<string | null>(null);
	const popupRootsRef = useRef<
		Array<{ marker: L.Layer; root: Root }>
	>([]);

	const groups = useMemo(
		() => groupSubmissions(submissions),
		[submissions],
	);
	const historyGroup = historyKey
		? groups.get(historyKey) ?? null
		: null;

	const openHistory = useCallback((key: string) => {
		historyKeyRef.current = key;
		setHistoryKey(key);
	}, []);

	const closeHistory = useCallback(() => {
		historyKeyRef.current = null;
		setHistoryKey(null);
		containerRef.current?.focus();
	}, []);

	// Latest visibility, readable from the fit-bounds effect without making
	// visibility changes refit the viewport.
	const visibleSourcesRef = useRef(visibleSources);
	useEffect(() => {
		visibleSourcesRef.current = visibleSources;
	}, [visibleSources]);

	// Create the Leaflet map once (independent of data fetching/refresh).
	useEffect(() => {
		const container = containerRef.current;
		if (!container) return;

		const map = L.map(container, {
			zoomControl: false,
			attributionControl: true,
		});

		L.tileLayer(
			'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
			{
				maxZoom: 19,
				attribution:
					'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
			},
		).addTo(map);

		L.control.zoom({ position: 'bottomright' }).addTo(map);

		map.setView([0, 0], 2);
		mapRef.current = map;
		markersRef.current = L.layerGroup().addTo(map);

		return () => {
			map.remove();
			mapRef.current = null;
			markersRef.current = null;
		};
	}, []);

	// Fetch submissions whenever refreshKey changes (including initial mount).
	useEffect(() => {
		let cancelled = false;

		(async () => {
			setStatus('loading');
			setError(null);

			try {
				const url =
					refreshKey > 0
						? '/api/submissions?refresh=1'
						: '/api/submissions';
				const res = await fetch(url, { cache: 'no-store' });
				if (!res.ok)
					throw new Error(`Request failed with status ${res.status}`);

				const payload: SubmissionsResponse = await res.json();

				if (cancelled) return;

				const points = payload.submissions.filter(
					s =>
						Number.isFinite(s.latitude) &&
						Number.isFinite(s.longitude),
				);

				const currentHistoryKey = historyKeyRef.current;
				if (
					currentHistoryKey &&
					!groupSubmissions(points).has(currentHistoryKey)
				) {
					historyKeyRef.current = null;
					setHistoryKey(null);
				}

				setSubmissions(points);
				onStatus(payload.sources);
				setStatus('ready');
			} catch (err) {
				if (cancelled) return;
				console.error('[Map] failed to load submissions', err);
				setError('Could not load submissions.');
				setStatus('error');
			}
		})();

		return () => {
			cancelled = true;
		};
	}, [refreshKey, onStatus]);

	// Re-render markers when the data or the visible sources change.
	useEffect(() => {
		const markers = markersRef.current;
		if (!markers) return;

		// Unmount React popups from the previous marker set.
		for (const entry of popupRootsRef.current) {
			entry.root.unmount();
		}
		popupRootsRef.current = [];

		markers.clearLayers();

		for (const submission of submissions) {
			if (!visibleSources[submission.source]) continue;

			const meta = assessmentMeta(submission.overallAssessment);
			const latlng: [number, number] = [
				submission.latitude,
				submission.longitude,
			];
			const marker =
				submission.source === 'research'
					? L.circleMarker(latlng, {
							radius: 8,
							color: '#ffffff',
							weight: 2,
							fillColor: meta.color,
							fillOpacity: 0.95,
						})
					: L.marker(latlng, {
							icon: getPinIcon(meta.color),
						});

			const group = groups.get(siteGroupKey(submission));
			const historyCount = group?.submissions.length ?? 1;
			const popupNode = document.createElement('div');
			let rootEntry: { marker: L.Layer; root: Root } | null =
				null;

			marker.bindPopup(
				() => {
					if (!rootEntry) {
						const root = createRoot(popupNode);
						flushSync(() => {
							root.render(
								<SubmissionPopup
									submission={submission}
									historyCount={historyCount}
									onOpenHistory={() => {
										if (!group) return;
										openHistory(group.key);
										queueMicrotask(() => {
											mapRef.current?.closePopup();
										});
									}}
								/>,
							);
						});
						rootEntry = { marker, root };
						popupRootsRef.current.push(rootEntry);
					}
					return popupNode;
				},
				{ maxWidth: 860 },
			);

			marker.on('popupclose', () => {
				if (!rootEntry) return;
				const entry = rootEntry;
				rootEntry = null;
				const index = popupRootsRef.current.indexOf(entry);
				if (index === -1) return;
				popupRootsRef.current.splice(index, 1);
				queueMicrotask(() => entry.root.unmount());
			});

			marker.addTo(markers);
		}

		return () => {
			for (const entry of popupRootsRef.current) {
				entry.root.unmount();
			}
			popupRootsRef.current = [];
		};
	}, [submissions, visibleSources, groups, openHistory]);

	// Fit the viewport when new data arrives, but not when visibility toggles.
	useEffect(() => {
		const map = mapRef.current;
		if (!map) return;

		const visible = submissions.filter(
			s => visibleSourcesRef.current[s.source],
		);
		if (visible.length === 0) return;

		const bounds = L.latLngBounds(
			visible.map(
				s => [s.latitude, s.longitude] as [number, number],
			),
		);
		map.fitBounds(bounds, { padding: [32, 32], maxZoom: 16 });
	}, [submissions]);

	return (
		<div className='relative h-full w-full'>
			<div ref={containerRef} className='h-full w-full' />

			{status === 'loading' && (
				<div className='pointer-events-none absolute inset-0 z-1001 flex items-center justify-center bg-white/60 text-sm text-zinc-600 dark:bg-black/60 dark:text-zinc-300'>
					<span className='flex items-center gap-2'>
						<span className='h-4 w-4 animate-spin rounded-full border-2 border-zinc-400 border-t-transparent' />
						Loading submissions…
					</span>
				</div>
			)}

			{status === 'error' && (
				<div className='absolute inset-x-0 top-0 z-1001 flex justify-center p-3'>
					<div className='rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300'>
						{error}
					</div>
				</div>
			)}

			{status === 'ready' &&
				!visibleSources.research &&
				!visibleSources.userGenerated && (
					<div className='pointer-events-none absolute inset-0 z-1001 flex items-center justify-center'>
						<div className='rounded-md border border-zinc-200 bg-white/90 px-3 py-2 text-sm text-zinc-600 shadow-sm dark:border-zinc-700 dark:bg-zinc-900/90 dark:text-zinc-300'>
							No site types selected — use the legend to show one.
						</div>
					</div>
				)}

			{historyGroup && (
				<SiteHistoryPanel
					group={historyGroup}
					onClose={closeHistory}
				/>
			)}
		</div>
	);
}

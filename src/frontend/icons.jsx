/**
 * Small inline SVG icons (24×24, stroke based) used by the public form.
 */

const PATHS = {
	calendar:
		'M8 2v4M16 2v4M3 9h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
	clock: 'M12 7v5l3 2M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z',
	chevronLeft: 'M15 18l-6-6 6-6',
	chevronRight: 'M9 18l6-6-6-6',
	chevronDown: 'M6 9l6 6 6-6',
	upload: 'M12 16V4M7 9l5-5 5 5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3',
	file: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5',
	close: 'M18 6L6 18M6 6l12 12',
	trash: 'M3 6h18M8 6V4h8v2M6 6l1 14a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-14',
	plus: 'M12 5v14M5 12h14',
	alert: 'M12 8v5M12 16.5v.5M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z',
	check: 'M5 12.5l4.5 4.5L19 7',
	arrowLeft: 'M19 12H5M11 18l-6-6 6-6',
	arrowRight: 'M5 12h14M13 6l6 6-6 6',
	send: 'M22 2L11 13M22 2l-7 20-4-9-9-4z',
};

/**
 * Renders an icon. Decorative: hidden from screen readers.
 *
 * @param {Object} props      Props.
 * @param {string} props.name Icon name.
 */
export function Icon( { name } ) {
	return (
		<svg
			className={ `mdcwfb-icon mdcwfb-icon--${ name }` }
			viewBox="0 0 24 24"
			width="18"
			height="18"
			fill="none"
			stroke="currentColor"
			strokeWidth="2"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
			focusable="false"
		>
			<path d={ PATHS[ name ] || '' } />
		</svg>
	);
}

/**
 * Reads a [mdcwfb_form] shortcode, so a Shortcode block can be turned into an "MD Form" block.
 */

const SHORTCODE = /^\s*\[mdcwfb_form\b([^\]]*)\]\s*$/;

/**
 * Whether a text is exactly one [mdcwfb_form] shortcode.
 *
 * @param {string} text Text.
 * @return {boolean} Match.
 */
export function isFormShortcode( text ) {
	return SHORTCODE.test( String( text || '' ) );
}

/**
 * Block attributes with the same meaning as the shortcode's attributes (see Shortcode::render()).
 *
 * @param {string} text Shortcode.
 * @return {Object} Attributes.
 */
export function fromShortcode( text ) {
	const atts = {};
	const source = SHORTCODE.exec( String( text || '' ) )?.[ 1 ] || '';
	const pattern = /([\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"']+))/g;
	for ( const m of source.matchAll( pattern ) ) {
		atts[ m[ 1 ].toLowerCase() ] = m[ 2 ] ?? m[ 3 ] ?? m[ 4 ];
	}
	return {
		formId: Math.abs( parseInt( atts.id, 10 ) ) || 0,
		display: atts.display === 'modal' ? 'modal' : 'inline',
		title: atts.title || atts.modal_title || '',
		showTitle: ! [ 'no', 'false', '0' ].includes(
			( atts.show_title || '' ).toLowerCase()
		),
		buttonText: atts.button_text || '',
	};
}

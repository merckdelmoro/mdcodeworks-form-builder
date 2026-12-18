/**
 * Public entry point: mounts every [mdcwfb_form] placement on the page, including placements
 * added later (Elementor preview, AJAX-loaded content).
 */
import { createRoot } from '@wordpress/element';
import { App } from './form';
import './style.scss';

function mount( node ) {
	if ( node.dataset.mdcwfbMounted ) {
		return;
	}
	let data;
	try {
		data = JSON.parse( node.dataset.config || '{}' );
	} catch {
		return;
	}
	node.dataset.mdcwfbMounted = '1';
	createRoot( node ).render( <App data={ data } root={ node } /> );
}

function mountAll( scope = document ) {
	scope.querySelectorAll( '.mdcwfb-root[data-config]' ).forEach( mount );
}

if ( document.readyState === 'loading' ) {
	document.addEventListener( 'DOMContentLoaded', () => mountAll() );
} else {
	mountAll();
}

// Placements inserted after load.
if ( window.MutationObserver ) {
	new window.MutationObserver( ( records ) => {
		records.forEach( ( record ) =>
			record.addedNodes.forEach( ( node ) => {
				if ( node.nodeType !== 1 ) {
					return;
				}
				if ( node.matches( '.mdcwfb-root[data-config]' ) ) {
					mount( node );
				} else if ( node.querySelector ) {
					mountAll( node );
				}
			} )
		);
	} ).observe( document.documentElement, { childList: true, subtree: true } );
}

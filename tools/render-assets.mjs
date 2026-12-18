/**
 * Renders the WordPress.org directory assets into .wordpress-org/:
 *
 * - icon.svg, icon-128x128.png, icon-256x256.png  (from tools/asset-src/icon.svg)
 * - banner-772x250.png, banner-1544x500.png        (from tools/asset-src/banner.html)
 * - screenshot-1.png ... screenshot-8.png          (from a running test site seeded
 *   with docs/testing/seed-demo.php; captions live in readme.txt)
 *
 * Usage: npm run assets
 *
 * Needs Google Chrome or Microsoft Edge (or set CHROME_PATH), and for screenshots a
 * WordPress test site with this plugin active and the demo data seeded. The site URL
 * and login come from MDCWFB_SITE / MDCWFB_USER / MDCWFB_PASS, or from
 * docs/testing/test-site.local.txt (lines "User: ..." and "Password: ...").
 * Pass --no-screenshots to render only the icon and banner.
 *
 * This file is a development tool: it is not shipped in the plugin zip.
 */
/* global DOMParser -- used inside page.evaluate(), which runs in the browser. */
import { existsSync, mkdirSync, copyFileSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import puppeteer from 'puppeteer-core';

const root = resolve( dirname( fileURLToPath( import.meta.url ) ), '..' );
const src = join( root, 'tools', 'asset-src' );
const out = join( root, '.wordpress-org' );
const sleep = ( ms ) => new Promise( ( r ) => setTimeout( r, ms ) );

function findBrowser() {
	const candidates = [
		process.env.CHROME_PATH,
		'C:/Program Files/Google/Chrome/Application/chrome.exe',
		'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
		'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
		'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
		'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
		'/usr/bin/google-chrome',
		'/usr/bin/chromium',
	].filter( Boolean );
	const found = candidates.find( ( path ) => existsSync( path ) );
	if ( ! found ) {
		throw new Error( 'No Chrome or Edge found. Set CHROME_PATH.' );
	}
	return found;
}

function siteLogin() {
	const login = {
		site: process.env.MDCWFB_SITE || 'http://localhost:8883',
		user: process.env.MDCWFB_USER || '',
		pass: process.env.MDCWFB_PASS || '',
	};
	const file = join( root, 'docs', 'testing', 'test-site.local.txt' );
	if ( ( ! login.user || ! login.pass ) && existsSync( file ) ) {
		const text = readFileSync( file, 'utf8' );
		login.user ||= ( text.match( /^User:\s*(.+)$/m ) || [] )[ 1 ]?.trim();
		login.pass ||= ( text.match( /^Password:\s*(.+)$/m ) ||
			[] )[ 1 ]?.trim();
	}
	if ( ! login.user || ! login.pass ) {
		throw new Error(
			'No test-site login. Set MDCWFB_USER and MDCWFB_PASS.'
		);
	}
	return login;
}

/**
 * Clicks the first element matching selector whose text is text
 * (exact match first, then "contains").
 * @param page
 * @param selector
 * @param text
 */
async function clickText( page, selector, text ) {
	const ok = await page.evaluate(
		( s, t ) => {
			const all = [ ...document.querySelectorAll( s ) ];
			const el =
				all.find( ( e ) => e.textContent.trim() === t ) ||
				all.find( ( e ) => e.textContent.trim().includes( t ) );
			if ( ! el ) {
				return false;
			}
			el.scrollIntoView( { block: 'center' } );
			el.click();
			return true;
		},
		selector,
		text
	);
	if ( ! ok ) {
		throw new Error( `Not found: ${ selector } "${ text }"` );
	}
	await sleep( 450 );
}

async function shot( page, n ) {
	await sleep( 500 );
	await page.screenshot( { path: join( out, `screenshot-${ n }.png` ) } );
	console.log( `screenshot-${ n }.png` );
}

async function renderIcon( browser ) {
	const page = await browser.newPage();
	const svg = readFileSync( join( src, 'icon.svg' ), 'utf8' );
	for ( const size of [ 128, 256 ] ) {
		await page.setViewport( { width: size, height: size } );
		await page.setContent(
			`<style>html,body{margin:0}svg{display:block;width:${ size }px;height:${ size }px}</style>${ svg }`
		);
		await page.screenshot( {
			path: join( out, `icon-${ size }x${ size }.png` ),
		} );
		console.log( `icon-${ size }x${ size }.png` );
	}
	copyFileSync( join( src, 'icon.svg' ), join( out, 'icon.svg' ) );
	await page.close();
}

async function renderBanner( browser ) {
	const page = await browser.newPage();
	const url = pathToFileURL( join( src, 'banner.html' ) ).href;
	for ( const [ w, h, zoom ] of [
		[ 1544, 500, 1 ],
		[ 772, 250, 0.5 ],
	] ) {
		await page.setViewport( { width: w, height: h } );
		await page.goto( url, { waitUntil: 'load' } );
		await page.evaluate( ( z ) => {
			document.documentElement.style.zoom = String( z );
		}, zoom );
		await sleep( 300 );
		await page.screenshot( {
			path: join( out, `banner-${ w }x${ h }.png` ),
		} );
		console.log( `banner-${ w }x${ h }.png` );
	}
	await page.close();
}

async function renderScreenshots( browser ) {
	const { site, user, pass } = siteLogin();
	const page = await browser.newPage();
	await page.setViewport( { width: 1440, height: 960 } );

	// Log in.
	await page.goto( `${ site }/wp-login.php`, { waitUntil: 'networkidle2' } );
	await page.type( '#user_login', user );
	await page.type( '#user_pass', pass );
	await Promise.all( [
		page.waitForNavigation( { waitUntil: 'networkidle2' } ),
		page.click( '#wp-submit' ),
	] );

	const formId = await page.evaluate( async ( base ) => {
		const html = await fetch(
			`${ base }/wp-admin/edit.php?post_type=mdcwfb_form`
		).then( ( r ) => r.text() );
		const doc = new DOMParser().parseFromString( html, 'text/html' );
		const link = [ ...doc.querySelectorAll( 'a.row-title' ) ].find( ( a ) =>
			a.textContent.includes( 'Book an Appointment' )
		);
		return link ? new URL( link.href ).searchParams.get( 'post' ) : null;
	}, site );
	if ( ! formId ) {
		throw new Error( 'Seed form "Book an Appointment" not found.' );
	}

	// 1. Builder.
	await page.goto(
		`${ site }/wp-admin/post.php?post=${ formId }&action=edit`,
		{
			waitUntil: 'networkidle2',
		}
	);
	await page.waitForSelector( '.mdcwfb-field-card__summary' );
	await shot( page, 1 );

	// 2. Calendar field, Dates tab.
	await clickText( page, '[role="tab"]', 'Date & time' );
	await clickText( page, '.mdcwfb-field-card__summary', 'Preferred date' );
	await clickText( page, '[role="tab"]', 'Dates' );
	await page.evaluate( () =>
		document
			.querySelector(
				'.mdcwfb-field-card.is-open, .mdcwfb-field-card__body'
			)
			?.scrollIntoView( { block: 'center' } )
	);
	await shot( page, 2 );

	// 3. Settings tab.
	await page.evaluate( () => window.scrollTo( 0, 0 ) );
	await clickText( page, '.mdcwfb-tabs [role="tab"]', 'Settings' );
	await page.evaluate( () => window.scrollTo( 0, 0 ) );
	await shot( page, 3 );

	// 4. Preview tab.
	await clickText( page, '.mdcwfb-tabs [role="tab"]', 'Preview' );
	await page.evaluate( () => window.scrollTo( 0, 0 ) );
	await shot( page, 4 );

	// 5. Booking form on the site (as a visitor), step 2 with a day and a time picked.
	const visitor = await browser.createBrowserContext();
	const front = await visitor.newPage();
	await front.setViewport( { width: 1280, height: 960 } );
	await front.goto( `${ site }/book/`, { waitUntil: 'networkidle2' } );
	await front.waitForSelector( '.mdcwfb-root form' );
	await front.type( 'input[placeholder="Jane"]', 'Jane' );
	await front.type( 'input[placeholder="Cooper"]', 'Cooper' );
	await front.type( 'input[type="email"]', 'jane@example.com' );
	await clickText( front, '.mdcwfb-root label', 'Consultation' );
	await clickText( front, '.mdcwfb-root button[type="submit"]', 'Continue' );
	await front.waitForSelector( '.mdcwfb-calendar__day:not([disabled])' );
	const days = await front.$$( '.mdcwfb-calendar__day:not([disabled])' );
	await days[ Math.min( 2, days.length - 1 ) ].click();
	await sleep( 300 );
	const timeSelect = await front.evaluateHandle( () =>
		[ ...document.querySelectorAll( '.mdcwfb-root select' ) ].find( ( s ) =>
			[ ...s.options ].some( ( o ) => o.value === '10:30' )
		)
	);
	await timeSelect.select( '10:30' );
	await front.evaluate( () =>
		document
			.querySelector( '.mdcwfb-root .mdcwfb-card' )
			?.scrollIntoView( { block: 'center' } )
	);
	await shot( front, 5 );

	// 6. Popup on a phone.
	await front.close();
	const phone = await visitor.newPage();
	await phone.setViewport( {
		width: 390,
		height: 844,
		deviceScaleFactor: 2,
		isMobile: true,
		hasTouch: true,
	} );
	await phone.goto( `${ site }/book/`, { waitUntil: 'networkidle2' } );
	await phone.waitForSelector( '.mdcwfb-trigger' );
	await phone.evaluate( () =>
		document.querySelector( '.mdcwfb-trigger' ).click()
	);
	await phone.waitForSelector( '.mdcwfb-modal' );
	await sleep( 600 );
	await shot( phone, 6 );
	await phone.close();
	await visitor.close();

	// 7. Entries list.
	await page.setViewport( { width: 1440, height: 960 } );
	await page.goto(
		`${ site }/wp-admin/edit.php?post_type=mdcwfb_form&page=mdcwfb-entries&form_id=${ formId }`,
		{ waitUntil: 'networkidle2' }
	);
	await shot( page, 7 );

	// 8. Entry details (oldest seeded entry).
	const entryUrl = await page.evaluate( () => {
		const links = [
			...document.querySelectorAll( 'a[href*="view=entry"]' ),
		];
		return links.length ? links[ links.length - 1 ].href : null;
	} );
	if ( entryUrl ) {
		await page.goto( entryUrl, { waitUntil: 'networkidle2' } );
		await shot( page, 8 );
	}
	await page.close();
}

mkdirSync( out, { recursive: true } );
const browser = await puppeteer.launch( {
	executablePath: findBrowser(),
	headless: true,
	args: [ '--hide-scrollbars', '--font-render-hinting=none' ],
} );
try {
	await renderIcon( browser );
	await renderBanner( browser );
	if ( ! process.argv.includes( '--no-screenshots' ) ) {
		await renderScreenshots( browser );
	}
} finally {
	await browser.close();
}

# WordPress.org submission notes

How this plugin was prepared for the WordPress.org Plugin Directory, and what to do to submit it.

## Review lessons applied (from the "Wordpress Carousel" project review)

The Carousel plugin (`E:\AI Projects\Wordpress Carousel`) went through a Plugin Directory review. Each
issue raised there was checked here:

| Review issue | How this plugin handles it |
| --- | --- |
| Compiled JS without its source (guideline 4: human-readable code) | `src/`, `package.json`, `package-lock.json`, `webpack.config.js` and `tools/plugin-zip.mjs` ship in the zip. `build/` is **not minified** (`optimization.minimize: false`). readme.txt has a "Source code and build" section with the commands. |
| DB version option saved even when table creation failed | `Installer::install()` stores `mdcwfb_db_version` only after `SHOW TABLES LIKE` confirms the table; otherwise an admin notice explains the problem and it retries on the next admin load. |
| Calls to external services not disclosed | readme.txt "External services" section documents Google reCAPTCHA (what is sent, when, links to terms and privacy policy). reCAPTCHA is off by default and loads only on forms that enable it. No other remote calls, no tracking. |
| Generic or short prefixes | Everything uses `mdcwfb` / `MDCWFB` (namespace, options, post type, table, hooks, handles, CSS). |
| Text domain must equal the slug | `md-codeworks-form-builder` everywhere. WordPress.org derives the slug from the plugin **name** ("MD Codeworks - Form Builder"), not from the file name or text domain, so the three must agree. Until 2026-12-21 the text domain was `mdcodeworks-form-builder`, which did not match. |
| Trademarks in the name | The old name used "Merck" and "for Elementor". The new name is "MD Codeworks - Form Builder"; Elementor is only mentioned as an optional integration. The old name still appears once in the readme FAQ, for sites that need the import. |
| Direct file access | The main file and every class file exit when `ABSPATH` is not defined; `uninstall.php` checks `WP_UNINSTALL_PLUGIN`. `languages/index.php` and `build/*/index.asset.php` run no code of their own (a comment and a returned array). |
| Unsanitized input / unescaped output / missing nonces | All handlers check nonces and capabilities; input is sanitized per field type; output escaped. Plugin Check reports no errors (see below). |
| Data removed on uninstall without consent | `uninstall.php` removes data only when **Delete all forms, entries and uploaded files when the plugin is deleted** is on. |
| Files in the zip that do not belong | `tools/plugin-zip.mjs` uses an include list; `.distignore` excludes `.wordpress-org`, `docs`, `node_modules`, `tools/asset-src`, `tools/render-assets.mjs`, `HANDOFF.md`. |

Extra security fixes made during the rename (not from the Carousel review, found in the original code):

- The original printed the whole form config into the page, including notification email addresses and
  the reCAPTCHA **secret key**. `CPT::public_config()` now strips the recipients, and the keys now live
  only in the plugin settings (the secret is never printed, not even back into the settings page).
- Uploads were stored under a guessable public path. They now go to `uploads/mdcwfb-private/` with a random
  prefix in each name, `.htaccess` deny, and are served only through a nonce- and capability-checked download handler.
- CSV export guards against formula injection (cells starting with `=`, `+`, `-`, `@`, tab or CR get a leading `'`).

## Plugin Check results (2026-12-21)

Run against the plugin installed from `dist/md-codeworks-form-builder.zip` on WordPress 7.2 / PHP 8.4
with Plugin Check 2.2.0:

- The options WordPress.org uses at upload (`--slug=md-codeworks-form-builder --categories=plugin_repo
  --error-severity=7 --warning-severity=6 --include-low-severity-errors --exclude-checks=prefixing`): no errors.
- `wp plugin check md-codeworks-form-builder`: no errors, no warnings.
- `--include-experimental --categories=general,plugin_repo,security,performance,accessibility`: no errors.
- Runtime checks (`--require=./wp-content/plugins/plugin-check/cli.php`): no errors.

A clean Plugin Check does not guarantee approval: a person reviews every submission.

Re-run these on the final zip before every upload (commands in [DEVELOPMENT.md](DEVELOPMENT.md#plugin-check)).

## Directory assets

All in `.wordpress-org/`, rendered by `npm run assets` from `tools/asset-src/` and the seeded test site:

| File | Size | Use |
| --- | --- | --- |
| `icon.svg`, `icon-128x128.png`, `icon-256x256.png` | 128/256 px | Plugin icon |
| `banner-772x250.png`, `banner-1544x500.png` | 772×250, 1544×500 | Plugin page header |
| `screenshot-1.png` … `screenshot-8.png` | 1440×960 (5: 1280×960, 6: 780×1688 phone) | Match the 8 captions under `== Screenshots ==` in readme.txt |

These go in the SVN `assets/` folder, not in `trunk/`.

## Submitting

1. Log in at wordpress.org with the account that will own the plugin (readme `Contributors: merckdelmoro`;
   confirmed).
2. Upload `dist/md-codeworks-form-builder.zip` at <https://wordpress.org/plugins/developers/add/>.
   WordPress.org derives the slug from the `Plugin Name` header; it should show `md-codeworks-form-builder`.
   Check it on the confirmation page: the slug cannot be changed after approval.
3. Answer the review email from the same account. If the reviewer asks about compiled code, point to the
   "Source code and build" section of readme.txt.
4. After approval, check out SVN:

   ```powershell
   svn checkout https://plugins.svn.wordpress.org/md-codeworks-form-builder mdcwfb-svn
   ```

   - Copy the unzipped plugin into `trunk/`.
   - Copy `.wordpress-org/*` into `assets/`.
   - `svn cp trunk tags/3.1.0`
   - `svn add` the new files, then `svn ci -m "Release 3.1.0"`.

5. If the SVG icon or PNGs show the wrong type in the browser, set MIME types:
   `svn propset svn:mime-type image/png assets/*.png` and `image/svg+xml` for `icon.svg`.

## Assumptions to confirm before submitting

- **Author / contributor**: `Author: merckdelmoro`, `Author URI: https://profiles.wordpress.org/merckdelmoro/`,
  `Contributors: merckdelmoro`. Username confirmed by the owner (2026-12-19).
- **Donate link**: `https://paypal.me/MDelMoro` (carried over from the original plugin).
- **Plugin URI**: the public GitHub repository `https://github.com/merckdelmoro/mdcodeworks-form-builder`
  (a WordPress.org plugin page does not exist before approval). Keep the repository public.
- **Requires at least: 6.6**: the compiled scripts need the `react-jsx-runtime` script, added in WordPress 6.6.
- **Tested up to: 7.2**: matches the WordPress version used for testing.

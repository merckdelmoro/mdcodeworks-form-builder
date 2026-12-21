# MD Codeworks - Form Builder: developer guide

Architecture, data model, hooks, build and release. For end users see [USER-GUIDE.md](USER-GUIDE.md);
for the WordPress.org submission see [WPORG-SUBMISSION.md](WPORG-SUBMISSION.md).

## Identity and prefixes

| What | Value |
| --- | --- |
| Plugin name | MD Codeworks - Form Builder |
| GitHub repository | `merckdelmoro/mdcodeworks-form-builder` (note: no hyphen after `md`, unlike the slug) |
| Slug / folder / text domain | `md-codeworks-form-builder` |
| Main file | `md-codeworks-form-builder.php` |
| PHP namespace | `MDCWFB` |
| Constants | `MDCWFB_VERSION`, `MDCWFB_DB_VERSION`, `MDCWFB_FILE`, `MDCWFB_PATH`, `MDCWFB_URL`, `MDCWFB_BASENAME` |
| Options | `mdcwfb_settings` (`store_ip`, `remove_data`, `recaptcha_site_key`, `recaptcha_secret_key`), `mdcwfb_db_version`, `mdcwfb_legacy_imported`, `mdcwfb_recaptcha_moved` |
| Post type | `mdcwfb_form` (not public, admin UI only) |
| Post meta | `_mdcwfb_config` (JSON-like array, see below) |
| Table | `{$wpdb->prefix}mdcwfb_entries` |
| Shortcode | `[mdcwfb_form]` (legacy alias `[merck_form]` only after a legacy import, and only if no other plugin registered it) |
| Block | `mdcwfb/form` ("MD Form"), rendered by PHP |
| REST routes | `GET mdcwfb/v1/forms`, `GET mdcwfb/v1/forms/{id}` (need `edit_posts`; published forms and public config only) |
| AJAX action | `mdcwfb_submit` (logged in and out), nonce action `mdcwfb_submit` |
| admin-post actions | `mdcwfb_download`, `mdcwfb_export_entries`, `mdcwfb_update_entry`, `mdcwfb_delete_entry` |
| Script handles | `mdcwfb-frontend`, `mdcwfb-admin`, `mdcwfb-admin-ui` |
| JS globals | `MDCWFB` (front end), `MDCWFBAdmin` (builder and block editor) |
| CSS | classes `mdcwfb-*`, custom properties `--mdcwfb-*` |
| Upload folder | `wp-content/uploads/mdcwfb-private/` |

## Layout

```
md-codeworks-form-builder.php   Header, constants, activation hook, boot
uninstall.php                  Removes data only if the "Delete all forms, entries…" setting is on (multisite aware)
includes/
  class-plugin.php             Loads classes, registers assets, Elementor bootstrap, plugin links
  class-installer.php          Table (dbDelta), version option, upgrade check, legacy import (converts forms, copies entries), notices
  class-fields.php             Field type registry, sanitizing, date/time rules, validation, display
  class-cpt.php                Post type, builder and "Display this form" meta boxes, config save/sanitize
  class-shortcode.php          [mdcwfb_form] renderer (outputs public config only)
  class-block.php              MD Form block (renders through Shortcode::render()) and its REST routes
  class-submission.php         AJAX handler: nonce, honeypot, reCAPTCHA, validation, uploads, entry, email
  class-uploads.php            Private upload folder, upload handling, protected download
  class-entries.php            Entries list/view/edit/delete, CSV export, unread badge
  class-settings.php           MD Forms > Settings
  class-admin.php              Forms list columns, row actions, admin helper script
  integrations/
    class-elementor.php        Registers widgets when Elementor is active
    class-elementor-widgets.php  "MD Form" and "MD Form Popup" widgets
assets/js/admin-ui.js          Plain JS: copy shortcode, confirm delete, select-on-focus
src/
  shared/rules.js              JS mirror of the PHP date/time/visibility/validation rules
  frontend/                    React form: index.jsx (mount), form.jsx, fields.jsx, icons.jsx, style.scss
  block/                       MD Form block editor: block.json, index.jsx, shortcode.js (shortcode to block)
  admin/                       React builder: index.jsx, field-editor.jsx, model.js, style.scss
build/                         Compiled output of src/ (committed and shipped, not minified)
languages/                     Translation files (index.php placeholder)
tools/
  plugin-zip.mjs               Builds dist/md-codeworks-form-builder.zip (shipped)
  render-assets.mjs            Renders .wordpress-org/ icon, banner, screenshots (not shipped)
  asset-src/                   icon.svg and banner.html sources (not shipped)
.wordpress-org/                Directory assets for the SVN /assets folder (not shipped)
docs/                          Guides; docs/testing has the demo seed script (not shipped)
```

## Form config (`_mdcwfb_config`)

```json
{
  "steps": [
    { "id": "s_1", "title": "Your details", "fields": [ { "...field..." } ] }
  ],
  "settings": {
    "sendEmail": true, "emailTo": "a@example.com, b@example.com", "emailSubject": "",
    "attachUploads": false, "submitText": "Send", "successMessage": "",
    "enableRecaptcha": false
  }
}
```

Field keys: `id`, `type`, `label`, `name` (unique per form, auto-suffixed on save), `placeholder`,
`description`, `width` (`full`|`half`), `required`, `hideLabel`, `options` (choices), `multiple`,
`maxFiles` (≤ 20), `allowedTypes` (filtered to WordPress-allowed extensions), `minDate`/`maxDate`
(`""`, `today`, `+N`/`-N`, `YYYY-MM-DD`), `disableWeekends`, `disabledDates[]`, `minTime`/`maxTime`
(`HH:MM`), `timeStep` (1–720 on the server; the builder offers 1 and 5 to 120), `conditions[]` (`{field, operator, value}`), `subFields[]` (repeater).

`CPT::sanitize_config()` is the single source of truth: every config written to meta goes through it.
`CPT::public_config()` removes `emailTo` before a config is printed into a page, and adds
`recaptchaSiteKey` from the plugin settings only when the form enables reCAPTCHA and both global keys exist.

### reCAPTCHA keys

The keys are global (`Settings::recaptcha_keys()`, `Settings::recaptcha_ready()`), not per form; a form
only stores `enableRecaptcha`. The secret is never printed back into the settings page: an empty field
keeps the saved value, `recaptcha_clear_secret` removes it. `Installer::move_recaptcha_keys()` runs once
(option `mdcwfb_recaptcha_moved` = `moved`|`none`) on install and on `admin_init`: it copies the first
per-form key pair found (this plugin's `_mdcwfb_config`, then the legacy `_merck_rfb_config`) into the
settings if they are empty, and strips per-form keys from this plugin's forms. If forms used different key
pairs, only the first is kept. The builder gets `MDCWFBAdmin.recaptchaReady` and `settingsUrl`.

Field type registry: `Fields::types()` (PHP) is passed to the builder as `MDCWFBAdmin.fieldTypes`.
Calendar, File upload and Repeater are not allowed inside a repeater.

## Entries table

| Column | Type | Notes |
| --- | --- | --- |
| `id` | bigint unsigned, PK | |
| `form_id` | bigint unsigned, indexed | |
| `form_title` | varchar(255) | Snapshot at submit time |
| `entry_data` | longtext | JSON of sanitized values (hidden fields removed) |
| `files` | longtext | JSON list of `{field, name, file}`; `file` is relative to the private folder |
| `status` | varchar(20) | `unread` / `read` |
| `user_ip`, `user_agent` | varchar | Only when "Store IP address and browser" is on |
| `created_at` (indexed), `updated_at` | datetime | |

`Installer::install()` runs `dbDelta`, then stores `mdcwfb_db_version` **only if the table exists**
(lesson from the Carousel review: a failed `dbDelta` must not be recorded as installed).
`maybe_upgrade()` re-runs it on `admin_init` when the stored version differs, and an admin notice
appears if the table is still missing. Entries of a form are deleted when the form is permanently deleted.

## Submission flow (`Submission::handle`)

1. `check_ajax_referer( 'mdcwfb_submit', 'nonce', false )`, 403 JSON on failure.
2. Form must exist and be published.
3. Honeypot `mdcwfb_hp` must be empty; reCAPTCHA v2 verified when the form enables it and both global keys are saved.
4. Values JSON decoded, every field sanitized (`Fields::sanitize_value`), hidden fields dropped
   (`Fields::is_visible`), then validated (`Fields::validate_value`, repeater rows too). 422 JSON with
   per-field errors on failure; the front end jumps to the step of the first error.
5. `Uploads::handle()`: count and extension checks, `wp_handle_upload` into the private folder with
   random-prefixed names (original name kept after the prefix); all files of the submission are removed on any error.
6. `mdcwfb_submission_values` filter, entry insert, notification email (`mdcwfb_email` filter;
   Reply-To is the first email field), `mdcwfb_after_submission` action.
7. Error 500 only when both the entry and the email failed.

## Hooks

| Hook | Type | Arguments |
| --- | --- | --- |
| `mdcwfb_submission_values` | filter | `$values`, `$form_id` |
| `mdcwfb_email` | filter | `$email` (`to`, `subject`, `message`, `headers`, `attachments`), `$form_id`, `$values` |
| `mdcwfb_after_submission` | action | `$entry_id`, `$form_id`, `$values` |
| `mdcwfb_entries_capability` | filter | `$capability` (default `manage_options`) |

## Block

`Block::render()` maps the block attributes (`formId`, `display`, `title`, `showTitle`, `buttonText`) to
`Shortcode::render()`, so block, shortcode and Elementor output stay the same. The editor preview reuses `FormView`
in preview mode inside `<Disabled>`. The front-end style is declared as `editorStyle`, not `style`: with `style`,
classic themes on older WordPress versions would load it on every page. The visitors' script and style are
enqueued by the shortcode only where a form is printed.

## Styling

The front end is themed with custom properties on `.mdcwfb-root`: `--mdcwfb-accent`, `--mdcwfb-surface`,
`--mdcwfb-text`, `--mdcwfb-muted`, `--mdcwfb-field-bg`, `--mdcwfb-field-line`, `--mdcwfb-radius`,
`--mdcwfb-padding` and others (see the top of `src/frontend/style.scss`). The Elementor widgets set them
from their Style controls. The popup is rendered in a portal (`.mdcwfb-root.mdcwfb-overlay`) and copies the
variables from its trigger. The admin Preview tab reuses the front-end CSS (`mdcwfb-admin` depends on
`mdcwfb-frontend`), so admin selectors are scoped under `.mdcwfb-wrap` to avoid collisions; one override
under `#poststuff` restores the form title size inside the postbox.

## Build

Requirements: Node 22+, npm. The compiled scripts depend on the `react-jsx-runtime` script handle, which
WordPress has only since 6.6, so `Requires at least` must not go below 6.6.

```powershell
npm install
npm run build        # src/ -> build/ (unminified on purpose, for review)
npm run start        # watch mode
npm run lint:js
npm run lint:css
npm run make-pot     # needs WP-CLI: languages/md-codeworks-form-builder.pot
npm run plugin-zip   # builds, checks the version numbers, writes dist/md-codeworks-form-builder.zip
npm run assets       # .wordpress-org/ icon, banner, screenshots (needs the test site, see below)
```

`webpack.config.js` extends `@wordpress/scripts` with three entries (`admin/index`, `block/index`, `frontend/index`) and
`optimization.minimize: false`. `build/*.asset.php` lists the script dependencies (`wp-element`,
`wp-i18n`, `wp-components` for the builder, and the block editor packages for the block). React comes from WordPress, not from the bundle.

`tools/plugin-zip.mjs` uses an include list (main file, uninstall.php, readme.txt, LICENSE.txt, includes,
assets, build, languages, src, tools/plugin-zip.mjs, package.json, package-lock.json, webpack.config.js).
It stops if the version differs between the plugin header, `MDCWFB_VERSION`, `Stable tag` and `package.json`.
`.distignore` mirrors the list for `wp dist-archive`.

## Local test site

A throwaway WordPress Studio site was used for testing: `C:\Users\merck\Studio\mdcwfb-test`,
`http://localhost:8883`, WordPress 7.2, PHP 8.4, `WP_DEBUG_LOG` on. The login is in
`docs/testing/test-site.local.txt` (git-ignored, never shipped).

```powershell
& "$env:LOCALAPPDATA\studio_app\bin\studio.bat" wp --path "C:\Users\merck\Studio\mdcwfb-test" plugin list
```

Seed demo content (forms "Book an Appointment", "Contact Us", "Event Registration", page `/book/`,
sample entries): copy `docs/testing/seed-demo.php` into the site root and run
`studio wp eval-file seed-demo.php`. Running it twice updates the forms and adds sample entries again.

## Plugin Check

```powershell
$studio = "$env:LOCALAPPDATA\studio_app\bin\studio.bat"
$site = "C:\Users\merck\Studio\mdcwfb-test"
& $studio wp --path $site plugin install plugin-check --activate
& $studio wp --path $site plugin check md-codeworks-form-builder
& $studio wp --path $site plugin check md-codeworks-form-builder --include-experimental --categories=general,plugin_repo,security,performance,accessibility
& $studio wp --path $site plugin check md-codeworks-form-builder --require=./wp-content/plugins/plugin-check/cli.php
```

WordPress.org runs this at upload (`Plugin_Scan::run_plugin_check()`), with the slug it derives from the
plugin **name**. Run it too: a name that no longer matches the text domain shows up only here.

```powershell
& $studio wp --path $site plugin check md-codeworks-form-builder --slug=md-codeworks-form-builder --categories=plugin_repo --error-severity=7 --warning-severity=6 --include-low-severity-errors --exclude-checks=prefixing
```

Always check the plugin installed from the zip, not the source folder (the source folder has
`node_modules`, `docs` and `tools/asset-src`, which are not shipped).

## Release checklist

1. Bump `Version` in the plugin header, `MDCWFB_VERSION`, `Stable tag` in readme.txt and `package.json`.
   Bump `MDCWFB_DB_VERSION` only when the table schema changes.
2. Add a changelog entry and an upgrade notice in readme.txt.
3. `npm run plugin-zip` (it runs the build first).
4. Install the zip on a clean test site, run Plugin Check (all four commands above), test a submission.
5. Commit to SVN `trunk/`, tag `tags/X.Y.Z`, upload `.wordpress-org/*` to SVN `assets/`.

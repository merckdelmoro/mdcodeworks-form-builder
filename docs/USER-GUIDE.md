# MD Codeworks - Form Builder: user guide

This guide is for site owners and editors. Developers: see [DEVELOPMENT.md](DEVELOPMENT.md).

## Install

1. In WordPress go to **Plugins > Add New Plugin > Upload Plugin** and upload `mdcodeworks-form-builder.zip`
   (or search for "MD Codeworks - Form Builder" once it is in the directory).
2. Activate it. A new **MD Forms** menu appears in the admin sidebar.

Requirements: WordPress 6.5 or newer, PHP 7.4 or newer. Elementor is optional.

## Create a form

1. Go to **MD Forms > Add New Form** and give the form a title.
2. The builder has three tabs:
   - **Build**: click a field type in the left palette to add it to the current step.
     Click a field card to edit it. Drag a card by its handle, or use the arrow buttons, to reorder it.
     The copy icon duplicates a field; the bin deletes it.
   - **Settings**: who gets the notification email, the subject, the submit button text,
     the success message, and whether this form uses Google reCAPTCHA (the keys themselves are
     set once in **MD Forms > Settings**).
   - **Preview**: the real form as visitors will see it, on desktop or mobile width. Nothing is sent from the preview.
3. Click **Publish** (or **Update**). Unsaved changes are flagged at the top of the builder.

### Steps (multi-step forms)

Each form starts with one step. Click **Add step** to split a long form into pages. Visitors see a
progress bar with the step titles, and each step is checked before they can continue.
Rename a step in **Step title**; move or delete it with the controls next to the title.

### Field types

| Group | Types |
| --- | --- |
| Basic | Text, Email, Phone, Number, Paragraph |
| Choices | Dropdown, Radio buttons, Checkboxes |
| Date & time | Date, Time, Calendar |
| Advanced | File upload, Repeater |

Every field has a label, a field name (used in entries, emails and CSV export), an optional help text,
a placeholder, a **Required** switch and a **Half width** option that puts two fields side by side on wider screens.

### Date, Time and Calendar fields

- **Date** uses the browser's date picker.
- **Calendar** shows an always-visible month calendar, ideal for bookings.
- **Time** shows a list of time slots (when the step is 5 minutes or more) or the browser's time input.

Date rules (Date and Calendar, **Dates** tab):

- **Earliest / Latest date**: leave empty for no limit, `today`, a relative day count such as `+1`
  (tomorrow) or `+60` (60 days from today), or a fixed date `YYYY-MM-DD`. Quick buttons fill these in.
  Relative rules use the site's timezone (**Settings > General**).
- **Block weekends**: Saturday and Sunday cannot be picked.
- **Blocked dates**: one `YYYY-MM-DD` per line, for holidays or fully booked days.

Time rules (Time, **Times** tab): earliest time, latest time and the step in minutes (for example 30
gives 09:00, 09:30, 10:00 ...).

All rules are checked again on the server, so they cannot be bypassed by editing the page.

### Conditional logic

In a field's **Logic** tab, add conditions such as "show this field when *Meeting type* is *In person*".
Hidden fields are not required and their values are not saved.

### File uploads

Set the allowed file types and the maximum number of files in the **Files** tab. Uploads are stored in
`wp-content/uploads/mdcwfb-private/` with random names and can only be downloaded by administrators from
the entry screen. On Nginx servers, add a rule that denies direct access to that folder (Apache is
protected automatically with `.htaccess`).

### Repeater

A repeater lets visitors add several rows of the same sub-fields, for example one row per attendee.

## Show a form on a page

- **Block editor / any editor**: paste the shortcode from the form's **Display this form** box:
  - Inline: `[mdcwfb_form id="123"]`
  - Popup button: `[mdcwfb_form id="123" display="modal" button_text="Contact us"]`
- Optional attributes: `title="..."` (override the heading), `show_title="no"`, `modal_title="..."`.
- **Elementor**: use the **MD Form** or **MD Form Popup** widget. Their Style tab sets colours, corner
  radius and padding.

The popup opens as a centred dialog on desktop and as a bottom sheet on phones. It closes with the X
button, the Escape key or a click outside.

## Entries

Every submission is saved, even when email delivery fails.

- **MD Forms > Entries** lists entries, newest first. Filter by form, search, and open an entry.
  New entries show a dot and are counted on the menu badge until opened.
- On an entry you can **Edit** text values, download uploaded files, or **Delete** the entry
  (this also deletes its files).
- **Export CSV** downloads the entries of the selected form (opens in Excel, Numbers and Google Sheets).

## Plugin settings

**MD Forms > Settings**:

- **Store IP address and browser**: off by default for privacy.
- **Remove all data on uninstall**: when on, deleting the plugin removes all forms, entries,
  uploaded files and settings. When off, they are kept.
- **Google reCAPTCHA v2**: the site key and secret key shared by all forms. Create a v2
  "I'm not a robot" checkbox key pair at https://www.google.com/recaptcha/admin. The secret key is never
  shown again after saving: leave the field empty to keep it, or tick **Remove the saved secret key**.
  Then turn on **Use Google reCAPTCHA v2** in the **Settings** tab of each form that should use it.
  Until both keys are saved, reCAPTCHA stays off everywhere (the form builder shows a warning).

## Email delivery

Notifications are sent with WordPress's `wp_mail()`. If emails do not arrive, install an SMTP plugin.
Entries are saved either way, so nothing is lost.

## Coming from "Merck React Form Builder for Elementor"

On activation, forms and entries from the old plugin are copied once into this plugin. Old
`[merck_form id="..."]` shortcodes keep working. Check the copied forms, then deactivate the old plugin.

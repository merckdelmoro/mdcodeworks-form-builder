# MD Codeworks - Form Builder: user guide

This guide is for site owners and editors. Developers: see [DEVELOPMENT.md](DEVELOPMENT.md).

## Install

1. In WordPress go to **Plugins > Add New Plugin > Upload Plugin** and upload `md-codeworks-form-builder.zip`
   (or, once the plugin is listed in the WordPress.org directory, search for "MD Codeworks - Form Builder").
2. Activate it. A new **MD Forms** menu appears in the admin sidebar.

Requirements: WordPress 6.6 or newer, PHP 7.4 or newer. Elementor is optional.

## Create a form

1. Go to **MD Forms > Add New Form** and give the form a title.
2. The builder has three tabs:
   - **Build**: click a field type in the left palette to add it to the current step.
     Click a field card to edit it. Drag a card by its handle, or use the arrow buttons, to reorder it.
     The copy icon duplicates a field; the bin deletes it.
   - **Settings**: who gets the notification email, the subject, the submit button text,
     whether uploaded files are attached to that email, the success message, and whether this form uses Google reCAPTCHA (the keys themselves are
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

Every field has a label, a field name (the key its value is saved under, also used in conditions), an
optional help text, and **Required** and **Hide label** switches. Text, email, phone, number, paragraph,
dropdown, date and time fields can also have a placeholder. Every field except Calendar and Repeater has a
**Width** setting: **Half** puts two fields side by side on wider screens.

### Date, Time and Calendar fields

- **Date** uses the browser's date picker. The picker cannot grey out weekends or blocked dates; visitors
  get a message when they choose one. Use Calendar to show them as unavailable.
- **Calendar** shows an always-visible month calendar, ideal for bookings.
- **Time** shows a list of time slots (when the step is 5 minutes or more) or the browser's time input.

Date rules (Date and Calendar, **Dates** tab):

- **Earliest / Latest date**: leave empty for no limit, `today`, a relative day count such as `+1`
  (tomorrow) or `+60` (60 days from today), or a fixed date `YYYY-MM-DD`. Quick buttons fill these in.
  The server checks relative rules in the site's timezone (**Settings > General**). The form in the browser
  uses the visitor's own date, so around midnight visitors in other timezones may see a different limit.
- **Block weekends**: Saturday and Sunday cannot be picked.
- **Blocked dates**: one `YYYY-MM-DD` per line, for holidays or fully booked days.

Time rules (Time, **Times** tab): earliest time, latest time and the interval (for example every
30 minutes gives 09:00, 09:30, 10:00 ...), or free entry of any minute.

All rules are checked again on the server, so they cannot be bypassed by editing the page.

### Conditional logic

In a field's **Logic** tab, add conditions such as "show this field when *Meeting type* is *In person*".
Hidden fields are not required and their values are not saved.

### File uploads

Set the allowed file types and the maximum number of files in the **Files** tab. Uploads are stored in
`wp-content/uploads/mdcwfb-private/` with a random prefix in each file name and can only be downloaded by
administrators from the entry screen. They are also attached to the notification email unless you turn off
**Attach uploaded files** in the form's **Settings** tab. On Nginx servers, add a rule that denies direct access to that folder (Apache is
protected automatically with `.htaccess`).

### Repeater

A repeater lets visitors add several rows of the same sub-fields, for example one row per attendee.
Up to 50 rows are saved per entry; further rows are dropped.

## Show a form on a page

- **Block editor**: add the **MD Form** block and choose a published form. In the block settings pick
  **Inline form** or **Button that opens a popup**, and set the title and button text. The form is previewed in
  the editor; it cannot be filled in there. A Shortcode block that holds one `[mdcwfb_form]` shortcode can be
  transformed into an MD Form block.
- **Any other editor**: paste the shortcode from the form's **Display this form** box:
  - Inline: `[mdcwfb_form id="123"]`
  - Popup button: `[mdcwfb_form id="123" display="modal" button_text="Contact us"]`
- Optional attributes: `title="..."` (override the heading), `show_title="no"` (inline forms only; a
  popup always shows its heading), `modal_title="..."` (used when `title` is empty).
- **Elementor**: use the **MD Form** or **MD Form Popup** widget. Their Style tab sets colours, corner
  radius and padding.

The popup opens as a centred dialog on desktop and as a bottom sheet on phones. It closes with the X
button, the Escape key or a click outside.

## Entries

Every submission is saved, even when email delivery fails.

- **MD Forms > Entries** lists entries, newest first. Filter by form, search, and open an entry.
  New entries show a dot and are counted on the menu badge until opened.
- On an entry you can **Edit** single values (checkbox lists and repeater rows are read-only), download uploaded files, or **Delete** the entry
  (this also deletes its files).
- **Export CSV** downloads the entries of the selected form (opens in Excel, Numbers and Google Sheets).

## Plugin settings

**MD Forms > Settings**:

- **Save the visitor's IP address and browser with each entry**: off by default for privacy.
- **Delete all forms, entries and uploaded files when the plugin is deleted**: when on, deleting the plugin
  removes them and the plugin's settings. When off, everything is kept. Data left behind by the old
  "Merck React Form Builder" plugin (its own table and upload folder) is never removed.
- **Google reCAPTCHA v2**: the site key and secret key shared by all forms. Create a v2
  "I'm not a robot" checkbox key pair at https://www.google.com/recaptcha/admin. The secret key is never
  shown again after saving: leave the field empty to keep it, or tick **Remove the saved secret key**.
  Then turn on **Use Google reCAPTCHA v2** in the **Settings** tab of each form that should use it.
  Until both keys are saved, reCAPTCHA stays off everywhere (the form builder shows a warning).

## Email delivery

Notifications are sent with WordPress's `wp_mail()`. If emails do not arrive, install an SMTP plugin.
Entries are saved in WordPress whether or not the email goes out.

## Coming from "Merck React Form Builder for Elementor"

Back up your database first. On activation, once:

- Forms are **converted** to this plugin's forms and keep their IDs. They no longer appear in the old plugin.
- Entries are **copied**, and marked as read. The old plugin's entries table is left as it was.
- reCAPTCHA keys saved on a form move to **MD Forms > Settings**.

Check the converted forms, then deactivate the old plugin. Old `[merck_form id="..."]` shortcodes keep working.

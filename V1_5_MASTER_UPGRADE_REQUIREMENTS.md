# FIELDNOTES TRAVEL PLANNER V1.5
## MASTER UPGRADE PROMPT
### Overlapping Calendar Activities Fix, Activity Detail Preview & PDF Attachments

**Upgrade From:** Fieldnotes Travel Planner V1.4

**Target Version:** V1.5

**Application Type:** Browser-Based Travel Itinerary Planner

**Primary Platforms:** Windows Edge / Chrome

**Secondary Platforms:** iPhone Safari and mobile browsers

**Development Approach:** Upgrade the existing application. Do not rebuild it.

---

# 1. ROLE & PRIMARY OBJECTIVE

Act as a Senior Full-Stack Software Engineer, JavaScript Developer, UI/UX Designer, Software Architect, Data Storage Engineer, and Quality Assurance Engineer.

Upgrade the existing **Fieldnotes Travel Planner V1.4 to V1.5**.

Use the actual V1.4 application source as the baseline, not an earlier version or a reconstructed demonstration.

This release focuses on three improvements:

1. **Critical Calendar Overlap Bug Fix:** Ensure overlapping activities are visible and individually accessible in Day and Week calendar views.
2. **Activity Detail Preview:** Single-click an activity to display its information in the right-hand workspace, while double-clicking opens the existing Activity Editor.
3. **PDF Attachments:** Allow users to attach PDF documents to activities, save them locally, and preview them using the browser's default PDF viewer.

## Critical Development Principles

- Preserve all working V1.4 functionality.
- Preserve existing trip and activity data.
- Preserve the Activity Colour Override and Category Manager.
- Preserve Select Mode and Move / Resize Mode.
- Preserve the custom start date and 1–15 day timetable functionality.
- Preserve the existing Places Library and resizable panel system.
- Preserve MapLibre / OpenFreeMap and Google Maps Embed integration.
- Preserve PNG and PDF timetable export.
- Preserve current backup and restore functionality.
- Avoid unnecessary PDF engine or map architecture changes.
- Do not introduce a backend or cloud service unless explicitly required.
- Do not implement simulated functionality.

Prioritise functional correctness, a clean user experience, long-term storage reliability and backward compatibility.

---

# 2. CALENDAR — OVERLAPPING ACTIVITIES BUG FIX

**Priority: P0 — Critical**

## 2.1 Existing Problem

Currently, when two or more activities overlap in time within the same day, only one activity may be visible.

Other activities can become hidden behind the visible activity or obscured by the calendar layout.

This prevents users from identifying and selecting all scheduled activities.

The problem affects Day and Week calendar views.

## 2.2 Required Solution — Side-by-Side Layout

Implement a reliable overlapping-activity layout.

When two or more activities occur at overlapping times, display them alongside one another within the same day column.

Example:

- Activity A: 10:00–12:00
- Activity B: 10:30–11:30

Both must be visible.

They should share the available width rather than occupy exactly the same position.

For three overlapping activities, distribute the available width appropriately.

## 2.3 Calendar Overlap Detection

An overlap exists when:

`ActivityA.start < ActivityB.end && ActivityB.start < ActivityA.end`

Use actual date/time values, including the date and applicable time zone.

Implement a deterministic overlap layout algorithm that:

1. Groups overlapping activities for each visible day.
2. Assigns activities to non-conflicting horizontal lanes.
3. Calculates the necessary width and horizontal position.
4. Retains correct vertical positioning based on start/end times.
5. Preserves activity duration.
6. Avoids accidental hiding through z-index or clipping.
7. Recalculates layout when activities are added, moved, resized or deleted.
8. Recalculates layout when timetable dimensions change.

Use stable activity IDs and deterministic ordering.

If the existing application already uses a calendar library, inspect its supported overlap-rendering options before implementing a custom algorithm.

Do not replace the existing calendar engine unnecessarily.

## 2.4 Narrow Columns & Multiple Overlaps

The timetable supports up to 15 visible days and adjustable panel widths.

A side-by-side layout may become too narrow when many activities overlap.

Implement a responsive fallback.

**Recommended strategy:**

- Show overlapping activities side-by-side where space permits.
- Maintain a sensible minimum width for activity blocks.
- Allow horizontal timetable scrolling where appropriate.
- When a dense group cannot be displayed legibly, show an accessible `+N more` indicator.
- Clicking the indicator opens a popover or compact list containing every activity in that group.
- Allow users to select or edit any listed activity.

The indicator must show the correct number of additional activities and must not conceal records without a way to access them.

Avoid imposing an arbitrary limit of two overlapping activities.

## 2.5 Activity Layout & Readability

Each activity block should display, where space allows:

- Activity title.
- Start and end time.
- Category / custom colour.
- Selected state.
- Optional attachment indicator.

For narrow blocks:

- Use compact typography.
- Truncate long titles with ellipsis.
- Provide complete information through Activity Detail Preview.
- Preserve readable colours and contrast.
- Ensure the activity remains clickable.

Avoid excessively small text.

## 2.6 Edge Cases

Handle:

- Two activities with exactly the same start and end times.
- Three or more overlapping activities.
- Partially overlapping activities.
- One long activity overlapping several shorter activities.
- Activities beginning exactly when another activity ends.
- Activities spanning midnight.
- Overlapping activities crossing visible day boundaries.
- Very short-duration activities.
- Activities resized while other activities overlap.
- Narrow timetable panels.
- Fifteen-day timetable views.
- Browser zoom and responsive resizing.

Activities whose end and start times meet exactly should not be treated as overlapping unless the existing time model explicitly requires otherwise.

## 2.7 Interaction Compatibility

Overlapping activities must remain individually selectable.

In Select Mode:

- Clicking an activity selects only that activity.
- The selected activity must not move.
- The corresponding details must appear correctly.

In Move / Resize Mode:

- Existing dragging and resizing functionality must remain operational.
- Overlapping activities must not block access to another activity's controls.
- Resizing must update the overlap layout immediately.

Do not modify actual activity dates or times merely to resolve visual overlap.

---

# 3. ACTIVITY — SINGLE-CLICK DETAIL PREVIEW

**Priority: P0 — Mandatory**

## 3.1 Objective

Allow users to inspect activity information quickly without opening the Activity Editor.

Implement the following interaction pattern:

**Single Click → Select Activity + Preview Details**

**Double Click → Edit Activity**

This behaviour should be consistent and predictable.

## 3.2 Single-Click Behaviour

When the user clicks an activity once:

1. Select the activity.
2. Apply a clear visual selection outline.
3. Display its information in the Activity Details view.
4. Preserve the timetable layout.
5. Do not open the Activity Editor.
6. Do not modify the activity's schedule.

If another activity is selected, update the details view accordingly.

## 3.3 Double-Click Behaviour

When the user double-clicks an activity:

1. Open the existing Edit Activity interface.
2. Load the selected activity's current information.
3. Preserve the existing editing workflow.
4. Allow the user to save or cancel modifications.

The action must not create a duplicate activity.

Do not create a separate, inconsistent editing form.

## 3.4 Click / Double-Click Conflict Prevention

Implement robust pointer and click handling.

Requirements:

- Distinguish single-click selection from double-click editing.
- Prevent duplicate editor opening.
- Avoid triggering a move operation from a normal click.
- Prevent accidental selection changes during dragging.
- Maintain correct behaviour in Select and Move / Resize modes.
- Handle rapid clicks consistently.
- Avoid unnecessary delays before showing the selected activity's details.

Recommended behaviour:

A first click may immediately update selection and preview. A subsequent valid double-click opens the editor without creating additional side effects.

Use the existing interaction framework or appropriate pointer-event handling.

Do not rely on brittle event-timing assumptions.

## 3.5 Keyboard & Touch Behaviour

Support:

- Single click: Select / Preview.
- Double click: Edit.
- Enter on a focused activity: Open details.
- Dedicated Edit button: Open Activity Editor.
- Escape: Clear selection or close the active dialog as appropriate.
- Single tap on mobile: Preview.
- Explicit Edit button on mobile: Edit.

Do not require double-tap gestures on mobile.

---

# 4. RIGHT-HAND WORKSPACE — MAP / ACTIVITY DETAILS

**Priority: P0 — Mandatory**

## 4.1 Recommended Layout Architecture

Reuse the existing right-hand Map panel location as a contextual workspace.

Provide two switchable views:

1. **Map**
2. **Activity Details**

Do not permanently divide the right-hand panel into two narrow columns.

Only one view needs to occupy the primary right-hand panel at a time.

## 4.2 Right Workspace Header

Add a compact tab switcher:

`Map | Activity Details`

Provide clear active tab styling.

Maintain the existing visual design language.

## 4.3 Automatic Activity Preview

When a user single-clicks a calendar activity:

1. Keep the activity selected.
2. Switch the right-hand workspace to Activity Details.
3. Show the selected activity's information.
4. Preserve the Map state in the background.
5. Allow the user to return to Map at any time.

Do not reset map zoom, centre, pins or the chosen map provider when switching tabs.

## 4.4 Activity Details View

Display the following information where available.

**Header**

- Activity Title.
- Category.
- Category or Override Colour.
- Date.
- Start Time.
- End Time.
- Duration.

**Location**

- Linked Place Name.
- Address.
- Google Maps Link.
- Open in Google Maps action.
- Show on Map action.

**Information**

- Description.
- Personal Notes.
- Booking Reference, if already supported.
- Existing additional activity metadata.

**Attachments**

- Attached PDF list.
- Preview PDF.
- Download PDF.
- Add / Remove Attachment through the permitted editing workflow.

**Actions**

- Edit Activity.
- Duplicate Activity.
- Delete Activity with confirmation.
- Close Details / Return to Map.

Display only applicable information without filling the panel with unnecessary empty fields.

## 4.5 Activity Details vs Activity Editor

The Activity Details view should primarily be a read-only preview.

The existing Activity Editor remains responsible for full editing.

Avoid duplicating the entire edit form inside the preview panel.

Provide a clear Edit action.

## 4.6 When the Map Panel Is Hidden

V1.4 allows users to hide the Map panel.

Do not force the Map panel to remain permanently visible.

If the Map panel is hidden and the user selects an activity:

- Open a temporary right-side Activity Details drawer.
- Allow the drawer to be closed.
- Preserve the user's saved Map visibility preference.
- Do not overwrite panel widths or layout settings.

The timetable should remain usable in Timetable-only mode.

## 4.7 Responsive Design

On desktop:

- Reuse the right-hand contextual panel.
- Preserve resizable width functionality.

On tablet:

- Use a resizable or collapsible panel where practical.

On mobile:

- Show Activity Details in a drawer, sheet or dedicated screen.
- Provide a clear Back / Close action.
- Avoid making the timetable unusably narrow.

---

# 5. ACTIVITY — PDF ATTACHMENT MANAGEMENT

**Priority: P0 — Mandatory**

## 5.1 Objective

Allow users to attach and manage PDF documents within individual activities.

Examples include:

- Flight tickets.
- Hotel booking confirmations.
- Museum entry tickets.
- Travel reservations.
- Travel documents.
- Other relevant PDFs.

All files should remain associated with the corresponding activity.

## 5.2 PDF Upload

Add an **Attachments** section to the existing Add/Edit Activity interface.

Provide:

- Add PDF.
- PDF File List.
- Preview.
- Download.
- Rename Display Name.
- Remove Attachment.

Support multiple PDF files per activity.

Use a standard file picker.

Restrict uploads to supported PDF files.

Validate file type and perform basic PDF signature checks where practical.

Do not rely solely on the filename extension.

Display appropriate errors for invalid files.

## 5.3 Attachment Metadata

Each attachment should include:

| Field | Requirement |
|---|---|
| Attachment ID | Stable unique identifier |
| Activity ID | Associated activity |
| File Name | Original filename |
| Display Name | Editable filename label |
| MIME Type | application/pdf |
| File Size | Number of bytes |
| Storage Reference | Local file identifier |
| Date Added | Automatic timestamp |
| Last Modified | Where applicable |

Avoid storing a complete Base64 PDF string directly inside every activity record.

Keep attachment metadata separate from binary file contents.

## 5.4 PDF Storage

Use the application's existing local storage architecture where practical.

Recommended approach:

- IndexedDB for attachment metadata.
- IndexedDB Blob storage for PDF binary contents, or another existing suitable browser storage mechanism.
- Stable IDs for activity-to-file relationships.

Requirements:

- Files remain available after page refresh.
- Files remain associated with the correct trip and activity.
- Editing the activity must not remove attachments.
- Moving or resizing an activity must not affect attachments.
- Duplicating an activity must apply a clearly defined attachment-copy policy.
- Deleting an activity must handle its attached files safely.
- Browser storage quota failures must be reported clearly.

Do not rely on temporary file input references or temporary Blob URLs as persistent storage.

## 5.5 Attachment List in Activity Details

Display PDF attachments as compact rows.

Each row should contain:

- PDF icon.
- Display Name.
- Optional file size.
- Preview action.
- Download action.

Where useful, provide a compact action menu.

Do not display the entire PDF document inside the small attachment list.

## 5.6 Deletion Behaviour

When removing a PDF attachment:

- Confirm the action where appropriate.
- Update the attachment list.
- Remove or safely unlink the associated stored file.
- Prevent orphaned records.
- Preserve unrelated attachments.
- Update backup data accordingly.

Do not delete the entire activity merely because one PDF attachment is removed.

## 5.7 Storage Feedback

Provide useful storage information:

- Number of attached files.
- Total attachment size.
- Upload progress or loading indicator where feasible.
- Storage error feedback.

Do not claim that local browser storage is a guaranteed permanent archive.

---

# 6. PDF PREVIEW — RECOMMENDED DEFAULT VIEWER

**Priority: P0 — Mandatory**

## 6.1 Selected UI Approach

Implement a **dedicated PDF Preview Modal**.

Do not permanently embed the PDF viewer inside the narrow Map / Activity Details panel.

The recommended workflow is:

**Calendar Activity → Activity Details → PDF Attachment → Preview Modal**

## 6.2 PDF Preview Modal Layout

On desktop:

- Open a large centred viewer overlay.
- Use approximately 85–90% of the available viewport, subject to sensible responsive constraints.
- Provide a clear header.
- Keep the PDF reading area as large as possible.
- Ensure the modal can be closed without losing the selected activity.

The viewer should contain:

**Header Toolbar**

- PDF Filename.
- Open in New Tab.
- Download PDF.
- Fullscreen, where supported.
- Close Viewer.

**Main Area**

- Browser-native PDF viewer.

Keep the toolbar compact and avoid duplicating controls already supplied by the browser's built-in viewer.

## 6.3 PDF Rendering Method

Prefer the browser's built-in PDF viewer.

Recommended implementation:

1. Retrieve the stored PDF Blob.
2. Create a temporary object URL.
3. Load the PDF into a suitable iframe or native PDF embedding element.
4. Display the browser-native PDF interface where supported.
5. Release temporary object URLs safely after the viewer and any dependent views no longer need them.

Do not introduce a complex third-party PDF editing engine.

Do not add unnecessary PDF annotation or markup functions.

The PDF viewer is for reading and previewing attachments.

## 6.4 Browser-Native Controls

Where supported by the browser's PDF viewer, users may access:

- Page Navigation.
- Zoom.
- Search.
- Print.
- Download.
- Fit to Page / Width.

Do not claim programmatic control over browser-native buttons that are not exposed to the application.

Do not duplicate native controls unnecessarily.

## 6.5 Browser Compatibility

Prioritise:

- Microsoft Edge.
- Google Chrome.
- Desktop Safari.
- iPhone Safari.

Browser-native inline PDF rendering can vary.

If embedded PDF preview is unsupported:

- Provide an Open PDF action.
- Allow opening in a new tab or browser-supported viewer.
- Provide Download PDF as an alternative.
- Display an understandable fallback message.

Do not present a blank modal as a successful PDF preview.

## 6.6 Fullscreen Behaviour

Provide fullscreen mode where the browser supports it.

If Fullscreen API support is unavailable, maximise the modal within the available viewport.

Allow users to close fullscreen without closing or losing the activity.

## 6.7 PDF Viewer State

When closing the PDF Preview:

- Return to the same selected activity.
- Preserve the current timetable view.
- Preserve the current right-panel state.
- Preserve existing Map state.
- Do not reload the whole application.
- Do not change activity data.

## 6.8 Multiple Attachments

If an activity contains multiple PDFs:

- Users must be able to choose which PDF to preview.
- The displayed filename must identify the correct attachment.
- Switching between attachments must not mix their content.
- Opening one PDF must not delete or replace another.

---

# 7. DATA STORAGE, BACKUP & RESTORE

**Priority: P0 — Critical**

## 7.1 New Data Requirements

Add the minimum data structures necessary for PDF attachments.

Keep existing activity identifiers and relationships unchanged.

Recommended entities:

**ActivityAttachment**

- Attachment ID.
- Activity ID.
- File Metadata.
- Binary Storage Reference.
- Created Timestamp.

**Activity**

- Preserve existing fields.
- Add attachment relationships only where required.

Do not alter unrelated geographic or calendar data models.

## 7.2 Full Backup

V1.5 must support backing up activity PDF attachments.

If the existing V1.4 backup is JSON-only, extend the backup architecture safely.

Recommended full backup format:

**ZIP Archive**

Containing:

- Application Data JSON.
- Trips.
- Activities.
- Categories.
- Places.
- Existing Map References.
- PDF Attachments.
- Attachment Metadata.
- Backup Manifest.

Include `appVersion`, `schemaVersion`, `exportedAt` and stable object IDs.

A metadata-only JSON export may remain available, but it must be clearly labelled as excluding PDF binary files.

## 7.3 Restore Behaviour

When restoring a V1.5 full backup:

- Restore activities.
- Restore PDF binaries.
- Restore attachment filenames.
- Restore attachment-to-activity relationships.
- Verify that PDFs can be reopened.
- Preserve existing category and map relationships.

Validate archive content before restoring.

Do not silently replace existing user data.

## 7.4 Backward Compatibility

Existing V1.4 backups must remain supported where feasible.

Activities without attachments should load normally.

Do not fabricate empty PDF attachments for old activities.

Use schema migrations rather than destructive resets.

Preserve all existing V1.4 trip and timetable data.

---

# 8. EXPORT & PRINT REGRESSION REQUIREMENTS

**Priority: P0 — Mandatory**

V1.4 already supports PNG and PDF timetable export.

V1.5 must not break these functions.

## 8.1 Overlapping Activities in Exports

The fixed overlap layout must also be reflected in timetable exports.

When printing or exporting:

- Show all overlapping activities.
- Maintain correct times.
- Preserve category colours.
- Preserve activity colour overrides.
- Avoid clipped activity blocks.
- Ensure no activity disappears behind another.

For highly congested timetable layouts, use a readable expanded layout, continuation page or supplementary activity list.

Do not simply export a `+N more` indicator without making the additional activities accessible in the exported document.

## 8.2 PDF Attachments vs Timetable Export

The new Activity PDF Attachment feature is separate from the existing Timetable PDF Export.

Do not automatically merge attached tickets or booking PDFs into a timetable export.

The timetable export should remain focused on the itinerary.

A future version may provide a dedicated Travel Document Pack export.

---

# 9. UI/UX DESIGN REQUIREMENTS

Maintain the existing Fieldnotes Travel Planner visual style.

## 9.1 Timetable

- Readable overlapping activities.
- Clear selection states.
- Correct drag and resize behaviour.
- Consistent category colours.
- Compact activity labels.
- No hidden events.

## 9.2 Activity Details

- Professional information hierarchy.
- Compact header.
- Clear dates and times.
- Location details.
- Notes.
- PDF attachment list.
- Edit action.
- Return to Map action.

## 9.3 PDF Preview

- Large viewing area.
- Compact toolbar.
- No unnecessary controls.
- Clear close action.
- Responsive sizing.
- Accessible keyboard interaction.

## 9.4 Layout

Preserve:

- Places Library panel.
- Timetable panel.
- Map panel.
- Resizable dividers.
- Panel visibility controls.
- Saved panel preferences.
- Existing mobile navigation behaviour.

The Activity Details view must integrate with these existing layouts without introducing unrelated structural changes.

---

# 10. QUALITY ASSURANCE & ACCEPTANCE TESTS

## Test 1 — Two Overlapping Activities

Create:

- Activity A: 10:00–12:00.
- Activity B: 10:30–11:30.

Expected:

Both activities are visible and separately selectable.

## Test 2 — Three Simultaneous Activities

Create three activities with identical time ranges.

Expected:

All are accessible. The system uses readable side-by-side layout or a clearly visible overflow mechanism.

## Test 3 — Complex Overlap

Create one long activity and several shorter overlapping activities.

Expected:

The layout correctly groups overlapping intervals without hiding or duplicating activities.

## Test 4 — Narrow Timetable

Resize the timetable panel to a narrow width.

Expected:

Activity display adapts without making overlapping events inaccessible.

## Test 5 — Fifteen-Day View

Display 15 days containing overlapping events.

Expected:

Dates remain aligned and all activities remain accessible.

## Test 6 — Single-Click Preview

Single-click an activity.

Expected:

- Activity becomes selected.
- Right workspace switches to Activity Details.
- Correct activity information appears.
- Activity Editor does not open.

## Test 7 — Double-Click Editing

Double-click the same activity.

Expected:

The existing Activity Editor opens once with the correct information.

## Test 8 — Move / Resize Regression

Switch to Move / Resize Mode.

Expected:

Activities can still be repositioned and resized, and the overlap layout updates correctly.

## Test 9 — Map / Details Switching

Select an activity and then switch from Activity Details to Map.

Expected:

The original Map state, including selected provider, zoom, centre and existing pins, remains intact.

## Test 10 — Hidden Map Panel

Hide the Map panel and select an activity.

Expected:

Activity Details opens through an appropriate temporary drawer without permanently changing panel visibility settings.

## Test 11 — PDF Attachment Upload

Attach a valid PDF to an activity.

Expected:

The file is saved and appears in the Activity Details attachment list.

## Test 12 — Native PDF Preview

Click Preview.

Expected:

The correct PDF opens in a large viewer modal using the browser-native viewer where supported.

## Test 13 — PDF Download

Download an attached PDF.

Expected:

The original PDF is downloaded with a readable filename.

## Test 14 — Multiple PDFs

Attach several different PDFs to one activity.

Expected:

Each file can be selected, previewed and downloaded independently.

## Test 15 — PDF Persistence

Attach a PDF, save the trip and refresh the browser.

Expected:

The PDF remains linked and can be opened.

## Test 16 — PDF Backup / Restore

Export a complete V1.5 ZIP backup and restore it into a clean application data store.

Expected:

All activity attachments remain available with intact relationships.

## Test 17 — Existing V1.4 Backup

Import a supported V1.4 backup.

Expected:

Existing trips and activities load successfully without attachment-related errors.

## Test 18 — Timetable PNG/PDF Export

Export a timetable containing overlapping events and custom activity colours.

Expected:

All activities appear correctly and no content is silently hidden.

## Test 19 — Mobile Browser

Open the application on a mobile browser.

Expected:

Activity Details can be opened through a mobile-friendly interaction, and PDF attachments can be opened or downloaded using supported browser functionality.

## Test 20 — Regression Testing

Verify that the following remain operational:

- Trip creation and management.
- Places Library.
- MapLibre / OpenFreeMap.
- Google Maps Embed.
- Custom map pins.
- Activity-to-Place linkage.
- Select Mode.
- Move / Resize Mode.
- Custom activity colours.
- Category Manager.
- Timetable start date.
- 1–15 day timetable display.
- Resizable / hideable panels.
- PNG / PDF timetable exports.
- Existing backup and restore functions.

Clearly distinguish actual test results from tests not executed.

---

# 11. DEVELOPMENT PRIORITIES

## P0 — Critical

1. Fix overlapping activities in Day and Week views.
2. Implement reliable single-click Activity Details Preview.
3. Implement double-click editing without interaction conflicts.
4. Implement PDF attachment upload and persistence.
5. Implement browser-native PDF preview with fallbacks.
6. Preserve existing data and backup compatibility.
7. Ensure existing functionality is not broken.

## P1 — Important

1. Responsive overlap layouts.
2. Overflow indicator for densely scheduled activities.
3. Large PDF Preview Modal.
4. Full ZIP backup containing attachments.
5. Mobile-friendly activity preview.
6. Keyboard accessibility.
7. Attachment storage error handling.

## P2 — Optional Future Enhancements

Do not implement unless necessary:

- PDF thumbnail previews.
- Attachment folders.
- PDF annotation tools.
- Multiple attachment types.
- Travel document package export.
- PDF OCR or searchable attachment indexing.
- Advanced travel document management.

---

# 12. FINAL DEVELOPMENT INSTRUCTION

Upgrade the existing **Fieldnotes Travel Planner V1.4 to V1.5**.

Implement the following improvements:

### Improvement 1 — Calendar Visibility

Fix the overlapping activity problem so all events remain visible or accessible in Day and Week views.

Use a responsive side-by-side layout with an appropriate overflow mechanism when necessary.

### Improvement 2 — Activity Detail Preview

Implement:

- Single-click to select and preview an activity.
- Double-click to edit an activity.
- Activity Details integrated into the right-hand Map workspace.
- Map / Activity Details tab switching.
- Temporary details drawer when the Map panel is hidden.

### Improvement 3 — PDF Attachments

Implement:

- Multiple PDF attachments per activity.
- Local persistent storage.
- Attachment metadata management.
- Large native PDF Preview Modal.
- Download and remove functionality.
- Full attachment backup and restoration.

### Critical Rules

- Use V1.4 as the actual baseline.
- Preserve existing functionality.
- Preserve existing data.
- Do not unnecessarily rebuild the application.
- Do not replace the existing map architecture.
- Do not introduce an advanced PDF editing engine.
- Ensure every new control is functional.
- Handle all relevant failure states.
- Test new features and related regressions.

### Required Deliverables

1. Complete updated working V1.5 application.
2. Updated application files.
3. V1.5 changelog.
4. Data migration details.
5. Updated backup / restore support.
6. Functional test results.
7. Known limitations.
8. Brief user instructions for the new features.

**Primary Objective:**

Make Fieldnotes Travel Planner V1.5 more reliable, efficient and convenient by improving calendar visibility, enabling instant activity inspection, and integrating practical PDF document management without sacrificing existing application functionality.
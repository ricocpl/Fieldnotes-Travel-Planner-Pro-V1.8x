# FIELDNOTES TRAVEL PLANNER V1.7 — iPad Productivity Edition

## MASTER UPGRADE PROMPT

### Compact Adaptive Workspace, Calendar Zoom & Trip Overview, and Integrated Travel Document Reviewer

**Upgrade From:** Fieldnotes Travel Planner V1.6 — iPad Edition

**Target Version:** V1.7 — iPad Productivity Edition

**Release Type:** Major UI/UX and Travel Productivity Upgrade

**Primary Platform:** iPadOS Safari

**Secondary Platforms:** Windows Edge / Chrome and iPhone Safari

**Deployment:** GitHub Pages / HTTPS Static Hosting

**Architecture:** Browser-only HTML / CSS / JavaScript

**Storage:** Existing IndexedDB architecture

**Development Approach:** Targeted upgrade of the actual existing V1.6 iPad Edition application.

---

# 1. ROLE & PRIMARY OBJECTIVE

Act as a Senior JavaScript Developer, iPadOS UI/UX Designer, Interaction Designer, Calendar Application Architect, PDF Viewer Integration Specialist, Browser Storage Engineer, Frontend Performance Engineer and Quality Assurance Engineer.

Upgrade the existing Fieldnotes Travel Planner V1.6 iPad Edition to V1.7.

Use the actual generated V1.6 iPad Edition source code as the baseline. Do not use the desktop edition, previous development prompts or a reconstructed demonstration as a substitute.

This release focuses on three major improvements:

1. **Adaptive Compact Toolbar and Workspace Optimisation.**
2. **Calendar Zoom, Scaling and Full Trip Overview.**
3. **Integrated Travel Document Reviewer with a Simple Built-in PDF Viewer.**

The application should support two complementary user journeys:

**Travel Planning:**

Open Trip → Review Entire Trip → Zoom into Schedule → Inspect Activity → Edit Activity.

**Travel Execution:**

Open Trip → Check Today's Activities → Open Travel Documents → Display Ticket or Booking Confirmation → Return to Itinerary.

These are user journeys, not separate applications or databases.

The upgraded application should feel like a dedicated iPad productivity application rather than a desktop website compressed into a tablet viewport.

---

# 2. CRITICAL DEVELOPMENT PRINCIPLES

The following requirements are mandatory:

- Preserve all working V1.6 iPad Edition functionality.
- Preserve existing trips, activities, categories, places and PDF attachments.
- Preserve all stable record IDs and relationships.
- Preserve the existing map architecture.
- Preserve the verified Full ZIP Backup and Restore system.
- Preserve the existing native PDF Viewer as an available fallback.
- Do not duplicate existing PDF binary files.
- Do not unnecessarily modify the IndexedDB architecture.
- Do not reset browser storage.
- Maintain compatibility with supported V1.2–V1.6 backups.
- Maintain browser-only operation.
- Maintain GitHub Pages compatibility.
- Do not introduce Python, Node.js, backend servers or cloud storage as runtime requirements.
- Do not introduce simulated or placeholder functionality.

Prioritise content visibility, touch usability, rendering performance, privacy and data integrity.

---

# 3. ADAPTIVE COMPACT TOOLBAR

**Priority: P0 — Mandatory**

## 3.1 Existing Problem

The current V1.6 iPad Edition uses excessive vertical space through multiple stacked toolbar rows.

The interface simultaneously displays:

- Application branding.
- Trip selector.
- Trip title.
- Trip date information.
- Select and Move / Resize controls.
- Undo / Redo.
- PNG / PDF export.
- Day / Week / Agenda selectors.
- Date navigation.
- Start Date.
- Visible Days.
- Snap Interval.
- Add Activity.
- View Settings.
- Current timetable date range.

Although these functions are useful, displaying all of them simultaneously reduces the usable calendar area.

## 3.2 Design Philosophy

Apply relevant Apple Human Interface Guidelines and established tablet interaction principles:

- Content-first layout.
- Progressive disclosure.
- Contextual controls.
- Adaptive toolbar composition.
- Master-detail navigation.
- Adequate touch targets.
- Consistent visual hierarchy.
- Responsive workspace behaviour.

Use Apple Calendar, Files, Notes and Freeform as general interaction references.

Do not copy proprietary visual assets.

Do not solve the existing problem merely by reducing font sizes or shrinking buttons.

## 3.3 Compact Two-Row Architecture

Where viewport width permits, organise the top application interface into two compact rows.

### Row 1 — Application Header

Include:

- Compact Fieldnotes application icon.
- Interactive Trip Title.
- Compact trip date range.
- Save status indicator.
- Primary Add Activity button.
- More menu.

Combine the existing Trip Selector and repeated Trip Title into one interactive component.

Selecting the Trip Title opens a popover containing:

- Existing trips.
- Create Trip.
- Edit Trip.
- Manage Trips.
- Existing trip management functions.

### Row 2 — Calendar Toolbar

Include:

- Previous period.
- Current date range.
- Next period.
- View selector.
- Compact interaction mode selector.
- Zoom Out.
- Current Zoom Level.
- Zoom In.
- Focus Mode, where space permits.

Move lower-priority controls into responsive overflow menus on narrow windows.

Target a combined header and calendar toolbar height of approximately 96–112 CSS pixels in typical iPad layouts.

Do not enforce this target at the expense of accessibility or essential functionality.

## 3.4 Date Navigation Popover

Selecting the current date range should open a compact popover containing:

- Date picker.
- Manual date entry.
- Today.
- Go to Trip Start.
- Go to Trip End.
- Visible Days.

Preserve the existing custom start date and 1–15 day timetable functionality.

## 3.5 Unified View Selector

Replace the permanently expanded Day / Week / Agenda buttons with a compact selector.

Support:

- Day.
- Week.
- Agenda.
- Trip Overview.

Clearly identify the current view.

## 3.6 Contextual Editing Controls

Provide a compact interaction mode selector:

- Select Mode.
- Move / Resize Mode.

When Move / Resize Mode is active, expose relevant editing controls through a contextual toolbar or popover:

- Undo.
- Redo.
- Snap Interval.
- Done / Return to Select Mode.

Undo and Redo must remain accessible through the Editing Menu and supported keyboard shortcuts.

Prevent accidental activity movement during ordinary navigation and scrolling.

## 3.7 More Menu

Group secondary functionality logically.

**Calendar Settings**

- Visible Days.
- Visible Time Range.
- Calendar Scale.
- Snap Interval.
- Editing Settings.

**Export**

- PNG Export.
- PDF Export.
- Print Preview.

**Data Management**

- Full ZIP Backup + PDFs.
- Restore Backup.
- JSON Metadata Backup.

**Workspace and Appearance**

- Category Manager.
- Workspace Layout.
- Theme.
- Reset Layout.
- Application Information.

Retain the actual existing functionality behind every command.

---

# 4. CALENDAR ZOOM & SCALE ENGINE

**Priority: P0 — Mandatory**

## 4.1 Primary Objective

Introduce genuine calendar scaling independent of browser page zoom.

Users must be able to zoom out to inspect the entire trip and zoom in for detailed scheduling.

Do not use a global CSS transform as the primary scaling implementation.

Calendar grid dimensions, date headers, time labels, activity positions and interaction calculations must remain synchronised.

## 4.2 Vertical Scaling

Allow independent adjustment of the height represented by one hour.

Recommended presets:

- 35% — Ultra Compact.
- 50% — Overview.
- 75% — Compact.
- 100% — Standard.
- 125% — Comfortable.
- 150% — Detailed.
- 200% — Maximum Detail.

Support intermediate values through a slider.

Changing vertical scale must not change activity dates, start times, end times or durations.

## 4.3 Horizontal Scaling

Allow independent adjustment of day-column width.

Support:

- Compact.
- Standard.
- Comfortable.
- Custom Width.
- Fit Visible Days.
- Automatic Width.

Maintain date header alignment and correct activity positioning.

Allow horizontal scrolling where necessary.

## 4.4 Calendar Scale Popover

Provide:

- Horizontal Scale slider.
- Vertical Scale slider.
- Link / Unlink axes.
- Zoom presets.
- Fit Width.
- Fit Height.
- Fit to Screen.
- Fit Entire Trip.
- Reset Scale.

Keep primary Zoom In / Out controls accessible from the calendar toolbar.

Clearly indicate whether these controls adjust both axes or the currently selected axis.

## 4.5 Scale Architecture

Use a consistent presentation model, such as:

- `verticalScale`
- `horizontalScale`
- `baseHourHeight`
- `baseDayColumnWidth`
- `calendarZoomMode`
- `visibleTimeRange`

Derive rendered calendar dimensions from these values.

All pointer-to-date and pointer-to-time calculations must use the actual rendered dimensions.

Avoid duplicated or conflicting scale calculations.

Preserve the existing overlap-layout algorithm where practical.

## 4.6 Zoom Anchoring

When changing scale:

- Preserve the selected activity.
- Preserve the current date range.
- Preserve the approximate scroll position.
- Keep relevant calendar content within view.

Use the pinch gesture midpoint as the zoom anchor where practical.

Avoid jumping back to midnight or the first day of the trip after every zoom operation.

---

# 5. TOUCH & PINCH-TO-ZOOM

**Priority: P0 — Mandatory**

Support calendar-specific two-finger pinch-to-zoom where technically supported.

Expected interactions:

- Single tap: Select activity.
- One-finger swipe: Scroll calendar.
- Two-finger pinch: Zoom calendar.
- Explicit Edit action: Open Activity Editor.
- Move / Resize Mode: Reschedule activities.
- Resize handle: Adjust activity duration.

Preserve desktop double-click editing.

Provide Apple Pencil, trackpad and keyboard compatibility where supported.

Prevent conflicts between calendar zoom, scrolling, map gestures, Safari browser zoom, activity manipulation and panel resizing.

When a valid pinch gesture begins, cancel any uncommitted activity drag or resize operation safely.

Handle pointer cancellation and interrupted gestures.

Do not globally disable browser accessibility zoom.

Provide reliable button-based and slider-based alternatives if pinch gestures are unavailable.

Use efficient rendering updates and save zoom preferences only after the interaction has completed.

---

# 6. TRIP OVERVIEW & SEMANTIC ZOOM

**Priority: P0 — Mandatory**

## 6.1 Detailed Mode

Optimised for activity editing.

Provide:

- Larger time rows.
- Wider day columns.
- Readable titles and times.
- Accurate dragging and resizing.
- Accessible overlapping activities.

Recommended scale: 100–200%.

## 6.2 Compact Mode

Optimised for daily and weekly travel planning.

Provide:

- Reduced spacing.
- Compact activity labels.
- More visible dates and hours.
- Quick access to Activity Details.

Recommended scale: 60–100%.

## 6.3 Trip Overview Mode

Optimised for reviewing the entire trip.

Display:

- All trip dates.
- Scheduled activities.
- Category colours.
- Custom activity colours.
- Daily activity distribution.
- Free periods.
- Overnight activities.
- Overlapping activities.

Use semantic zoom to progressively simplify activity labels as display density increases.

At small scales, prioritise titles, colours and activity accessibility.

Provide overflow indicators or accessible activity lists where individual activity blocks cannot be displayed legibly.

Never silently hide activities.

Selecting a date should allow the user to open that date in Day or Detailed View.

## 6.4 Fit Entire Trip

Provide a dedicated command that automatically presents the complete trip.

Retain the existing 1–15 day controls for ordinary calendar editing.

However, do not apply the 15-day limit to Trip Overview.

For trips longer than 15 days, use readable multi-week sections, progressive rendering or another suitable overview layout.

Do not compress a 30-day trip into thirty unreadably narrow columns.

Every trip date and scheduled activity must remain accessible.

## 6.5 Editing Safety

Trip Overview should primarily support inspection and navigation.

Disable direct activity manipulation when the display becomes too compact for reliable editing.

Provide a clear action to switch to Detailed Mode before rescheduling activities.

---

# 7. FIT WIDTH, FIT HEIGHT & AUTOMATIC ACTIVITY RANGE

**Priority: P0 — Mandatory**

## 7.1 Fit Width

Automatically calculate available calendar width, accounting for:

- Time axis.
- Open workspace panels.
- Scrollbars.
- Safe-area insets.
- Current viewport dimensions.

Maintain practical minimum day-column widths.

## 7.2 Fit Height

Support the following time-range options:

- Full Day: 00:00–24:00.
- Travel Day: 06:00–23:00.
- Daytime: 08:00–20:00.
- Automatic Activity Range.
- Custom Time Range.

Automatic Activity Range should derive the earliest and latest relevant activity times from the selected date range, with appropriate visual padding.

Correctly handle overnight activities and activities crossing date boundaries.

Indicate activities occurring outside the selected visible time range and provide a way to access them.

Changing the visible time range must never modify or delete activity data.

## 7.3 Fit to Screen

Combine Fit Width and Fit Height.

Recalculate when:

- Device orientation changes.
- Workspace panels are opened or closed.
- Split workspace dimensions change.
- Browser viewport dimensions change.
- The selected date range changes.

Do not reset manual zoom settings unexpectedly.

---

# 8. CALENDAR FOCUS MODE

**Priority: P0 — Mandatory**

Provide a dedicated Calendar Focus Mode.

When enabled:

- Temporarily hide Places Library.
- Temporarily hide Map / Activity Details.
- Simplify the application header.
- Expand the calendar to the available viewport.
- Retain essential date navigation and zoom controls.
- Provide a clearly accessible Exit Focus Mode action.

Restore the previous workspace layout when exiting.

Do not permanently overwrite saved panel widths or visibility preferences.

Use a CSS-based maximised workspace where browser fullscreen is unavailable.

---

# 9. BOTTOM NAVIGATION — DOCUMENT REVIEWER

**Priority: P0 — Mandatory**

Add a new Documents destination to the existing bottom navigation ribbon.

Recommended navigation:

**Itinerary | Places | Map | Documents | Split**

Preserve existing navigation functionality.

Use compact icons with clear labels and selected states.

Respect iPad safe-area insets.

Do not allow the bottom ribbon to obscure calendar content or PDF pages.

Split may remain an adaptive workspace control rather than a permanent navigation destination where this improves available space.

The full module name should be:

**Travel Documents — Document Reviewer**

The bottom navigation label should be:

**Documents**

---

# 10. TRAVEL DOCUMENT REVIEWER — CORE FUNCTIONALITY

**Priority: P0 — Mandatory**

## 10.1 Objective

Provide a centralised workspace containing every PDF attachment associated with activities in the currently selected trip.

The user must not need to open individual activities manually to discover attached documents.

Typical documents include:

- Flight tickets.
- Boarding passes.
- Hotel booking confirmations.
- Train tickets.
- Museum and attraction tickets.
- Restaurant reservations.
- Travel insurance documents.
- Other existing activity PDF attachments.

## 10.2 Single Source of Truth

The Document Reviewer must use existing activity attachment records and PDF binary storage.

Do not create a separate PDF database containing duplicate copies of existing attachments.

Derive the document collection from existing relationships:

Trip → Activities → Attachment Metadata → Stored PDF Binary.

Use stable Attachment IDs and Activity IDs.

Two files with identical filenames must remain independently accessible.

## 10.3 Automatic Synchronisation

The Document Reviewer must reflect changes when:

- A PDF is attached to an activity.
- An attachment is renamed.
- An attachment is removed.
- An activity is moved to another date.
- An activity is duplicated.
- An activity is deleted.
- A different trip is selected.
- A backup is restored.

Preserve the existing activity duplication and attachment ownership policy.

Do not introduce a second independent attachment management workflow that can cause inconsistent data.

## 10.4 Document Library

Provide a compact document list.

Each item should display, where available:

- PDF icon or optional thumbnail.
- Display filename.
- Related activity name.
- Activity date.
- Activity start time.
- Activity category.
- File size.
- Page count, if already determined.
- Favourite indicator.

Do not open or parse every PDF merely to populate the document list.

Retrieve optional page counts and thumbnails lazily.

## 10.5 Grouping and Sorting

Default grouping: By Travel Day.

Support:

- Group by Date.
- Group by Activity.
- Group by Category.
- Ungrouped List.

Sorting options:

- Activity Date and Time.
- Filename.
- Recently Added.
- Recently Viewed.

Keep recently viewed and favourite information lightweight.

## 10.6 Quick Filters

Provide:

- All Documents.
- Today.
- Upcoming.
- Favourites.
- Category filter.

Today and Upcoming must use the trip's applicable time-zone model rather than blindly using the device's current date.

Document count indicators must reflect the actual active filter.

## 10.7 Search

Allow searching across:

- Attachment display filename.
- Original filename.
- Linked activity title.
- Activity category.
- Activity date.

PDF content OCR and full-library document text indexing are outside the scope of this release.

## 10.8 Document Actions

Provide:

- Preview PDF.
- Open Fullscreen.
- Open in Browser.
- Download Original PDF.
- Share PDF, where supported.
- Favourite / Unfavourite.
- Go to Activity.

Go to Activity should return the user to the correct trip date and highlight the associated activity.

Do not automatically open the Activity Editor unless requested.

Attachment rename and deletion should use the existing attachment management workflow or equivalent shared business logic.

## 10.9 Missing or Invalid Attachments

If attachment metadata exists but the stored PDF binary cannot be retrieved:

- Display the affected attachment in the document list.
- Clearly indicate the missing-file condition.
- Identify the associated activity.
- Offer an appropriate recovery or replacement workflow.

Do not silently hide missing attachments or report an unsuccessful preview as successful.

---

# 11. DOCUMENT REVIEWER — RESPONSIVE UI/UX

**Priority: P0 — Mandatory**

## 11.1 Landscape Layout

Use an adaptive master-detail workspace.

Recommended arrangement:

**Left Panel — Document Library**

Approximately 28–35% of available width.

Include:

- Document count.
- Search.
- Filters.
- Grouped document list.

**Right Panel — PDF Viewer**

Approximately 65–72% of available width.

Include:

- Selected document title.
- Compact viewer controls.
- PDF reading area.

Allow the divider to be adjusted where practical.

Ensure adequate minimum viewer width.

Do not permanently allocate screen space to the calendar or map while the Documents workspace is active.

## 11.2 Portrait Layout

Use a navigation-based layout.

Workflow:

Document List → Select PDF → Full-width Viewer → Back to Documents.

Do not force the library and PDF viewer into two narrow columns.

Preserve the document list's scroll position, filters and selected item when returning.

## 11.3 Fullscreen Reading Mode

Provide an immersive reading mode.

When enabled:

- Hide the document list.
- Hide non-essential application controls.
- Maximise the PDF viewing area.
- Retain a compact Back / Close action.
- Allow viewer controls to be temporarily hidden and restored.

Use an in-app maximised layout where browser fullscreen is unsupported.

## 11.4 Rapid Document Switching

Allow users to switch between documents without returning to the calendar.

Provide:

- Previous Document.
- Next Document.
- Document selection from the library.
- Compact document selector where appropriate.

Restore the previous reading position and zoom when reopening a document within the session.

Persist these preferences only where appropriate.

---

# 12. HYBRID PDF VIEWER ARCHITECTURE

**Priority: P0 — Mandatory**

Implement a simple hybrid PDF reading system.

## 12.1 Primary Viewer — Lightweight Built-in Reader

Use a maintained, security-patched version of Mozilla PDF.js as the primary reader within the Document Reviewer.

The viewer is intended for reading travel documents, not editing PDFs.

Bundle the required PDF.js files locally with the application.

Requirements:

- Browser-compatible PDF.js distribution.
- Matching library and worker versions.
- Correct relative asset paths.
- GitHub Pages compatibility.
- No server-side PDF conversion.
- No external PDF upload service.
- No runtime dependency on an external PDF Viewer website.

Use official distribution files and preserve applicable licence notices.

Do not select an obsolete PDF.js version merely to simplify implementation.

Verify compatibility with the target Safari versions.

## 12.2 Existing Native Viewer — Preserve as Alternative

Retain the existing V1.6 browser-native PDF Preview Modal and external opening functionality.

Provide an Open in Browser or Native Viewer action.

Users should be able to choose between the built-in reader and the existing native viewing workflow.

Do not remove the original working attachment preview entry point.

Where practical, use shared document retrieval logic to support both viewers.

## 12.3 Download and Share Fallback

Provide access to the original PDF binary through:

- Download PDF.
- Save to Files through supported browser workflows.
- Share PDF through the Web Share API where file sharing is supported.

Use browser feature detection.

Do not claim direct integration with Apple Files or Preview unless the relevant browser or operating system supports the action.

Always retain a working download alternative.

## 12.4 PDF Privacy

All PDF processing must occur locally within the browser.

PDF files may contain sensitive travel and identity information.

Do not:

- Upload PDFs to external servers.
- Send PDF content to third-party analytics.
- Introduce external document conversion services.
- Expose document contents through public URLs.

Use a maintained PDF.js distribution and appropriate security settings.

Do not enable unnecessary PDF scripting or active content execution.

Treat imported PDFs as untrusted input.

---

# 13. SIMPLE PDF READER — REQUIRED FEATURES

**Priority: P0 — Mandatory**

## 13.1 Compact Viewer Toolbar

Include:

- Back / Close.
- PDF filename.
- Current Page / Total Pages.
- Zoom Out.
- Zoom In.
- Fit Width.
- Fullscreen.
- More menu.

Move less frequently used actions into the More menu:

- Fit Page.
- Rotate Page.
- Open in Browser.
- Download.
- Share.

Where practical, support text search for PDFs containing readable text layers.

Do not introduce OCR or advanced document editing.

## 13.2 Multi-Page Reading

Support:

- Continuous vertical scrolling.
- Previous / Next Page.
- Jump to Page.
- Accurate page count.
- Portrait and landscape PDF pages.
- Different page sizes within one PDF.

Do not display only the first page of a multi-page document and treat it as complete.

## 13.3 PDF Zoom

Support:

- Fit Width.
- Fit Page.
- Zoom In / Out.
- Pinch-to-Zoom where supported.
- Appropriate maximum zoom limits.

Use a suitable rendering strategy to keep text, tickets, QR codes and barcodes clear.

Avoid unnecessary image conversion or permanent rasterisation of the stored PDF.

The original PDF binary must remain unchanged.

## 13.4 Reading Mode

Provide a clean, distraction-free viewing experience.

Do not introduce:

- Annotation toolbars.
- Shape drawing.
- PDF editing.
- Signature editing.
- Form authoring.
- Complex document management controls.

Display original document contents faithfully.

Do not automatically apply dark-mode colour inversion to tickets or barcode-containing documents.

## 13.5 Error Handling

Handle:

- Missing PDF binary.
- Invalid PDF.
- Password-protected PDF.
- Unsupported PDF features.
- Rendering failure.
- Worker loading failure.
- Browser memory limitations.

Display clear feedback and offer Native Viewer or Download alternatives.

Do not store PDF passwords without explicit user authorisation.

---

# 14. PDF PERFORMANCE & MEMORY MANAGEMENT

**Priority: P0 — Mandatory**

iPad Safari memory limitations must be considered throughout implementation.

## 14.1 Lazy Loading

Load the PDF.js library only when the Document Reviewer or built-in reader is first required.

Do not significantly increase initial application startup time.

Load the selected PDF only when the user opens it.

Do not load every trip attachment simultaneously.

## 14.2 Lazy Page Rendering

Render only:

- Currently visible pages.
- A limited number of nearby pages where beneficial.

Use an appropriate page-rendering queue.

Avoid rendering every page at maximum device-pixel resolution.

Use practical canvas dimension and memory limits.

## 14.3 Resource Cleanup

When switching PDFs or leaving the reader:

- Cancel unnecessary rendering tasks.
- Release obsolete canvas resources.
- Destroy unused PDF document instances.
- Release unnecessary worker resources.
- Revoke temporary Blob URLs when safe.

Do not revoke object URLs while active viewers or downloads still require them.

## 14.4 Race Condition Prevention

Handle rapid document switching safely.

An earlier asynchronous PDF loading operation must not overwrite a newer selected document.

Use cancellation, request identifiers or another reliable mechanism.

## 14.5 Offline Behaviour

Stored PDFs should be readable without internet access once the required application and viewer assets are available locally.

If offline application startup is supported, ensure the required PDF.js assets are included in the appropriate application-shell caching strategy.

Do not claim complete offline operation merely because PDF binaries are stored in IndexedDB.

Retain existing map connectivity limitations.

---

# 15. DATA STORAGE & BACKUP INTEGRITY

**Priority: P0 — Critical**

Preserve the V1.6 verified Full ZIP Backup and Restore architecture.

The new Document Reviewer must not alter existing PDF binary integrity.

## 15.1 Existing Attachment Architecture

Preserve:

- Attachment IDs.
- Activity IDs.
- Trip IDs.
- Original filenames.
- Display filenames.
- Existing metadata.
- PDF binary contents.
- Storage references.

Do not store temporary Blob URLs or rendered Canvas content as permanent attachment data.

## 15.2 New Presentation Preferences

Where necessary, add lightweight preference fields for:

- Calendar horizontal scale.
- Calendar vertical scale.
- Preferred calendar display mode.
- Visible time range.
- Document grouping and sorting.
- Document favourites.
- Preferred PDF viewer.
- Optional reading-position preferences.

Use existing preference structures where practical.

Document favourites should reference stable Attachment IDs.

Remove stale preference references safely when an attachment is permanently deleted.

## 15.3 Database Compatibility

Do not unnecessarily change:

- IndexedDB database name.
- IndexedDB version.
- Existing binary stores.
- Existing attachment ownership model.
- Backup format version.

Introduce a schema migration only where genuinely required.

Document any new fields and their migration behaviour.

## 15.4 Full ZIP Backup

Preserve the existing V1.6 backup integrity requirements, including:

- Complete PDF binary inclusion.
- Unique attachment archive paths.
- Manifest validation.
- File-size validation.
- CRC32 validation.
- SHA-256 verification where supported.
- Safe and atomic restoration.
- Existing storage and archive-size limits.

Include new persistent user preferences within the existing backup architecture where compatible.

Verify that restored attachments appear correctly in the Document Reviewer without requiring re-upload.

JSON Metadata Backup must remain clearly distinguished from Full ZIP Backup containing actual PDF files.

---

# 16. RESPONSIVE IPAD DESIGN

**Priority: P0 — Mandatory**

Support:

- iPad mini.
- Standard iPad.
- iPad Air.
- iPad Pro.
- Portrait orientation.
- Landscape orientation.
- Split View.
- Stage Manager and resizable windows where supported.

Use actual viewport dimensions rather than relying exclusively on device detection.

Respect:

- Dynamic viewport heights.
- Safe-area insets.
- Safari toolbar changes.
- Browser text scaling.
- Touch accessibility.
- Keyboard focus.
- Light and Dark Modes.

Target primary touch controls of approximately 44 × 44 CSS pixels.

Do not reduce every control to an excessively small size merely to fit more functions on screen.

---

# 17. STRICT V1.6 REGRESSION PROTECTION

Preserve all existing working functionality.

## Calendar

- Day / Week / Agenda.
- Custom Start Date.
- Adjustable 1–15 day display.
- Overlapping Activity Layout.
- Select Mode.
- Move / Resize Mode.
- Time snapping.
- Activity dragging and resizing.

## Activity Management

- Create, Edit, Duplicate and Delete.
- Activity Details.
- Category Manager.
- Activity Colour Override.
- Google Maps links.
- Multiple PDF Attachments.

## Workspace

- Places Library.
- Map / Activity Details.
- Resizable panels.
- Hideable panels.
- Existing iPad navigation and split workspace.

## Map

- MapLibre / OpenFreeMap.
- Google Maps Embed.
- Geographic coordinates.
- Existing map pins.
- Saved Map Areas.
- Activity-to-Place relationships.

## Export

- PNG Export.
- Timetable PDF Export.
- Print Preview.
- Existing print settings.

Interactive calendar scaling must not unintentionally affect exported timetable resolution or completeness.

Do not confuse Timetable PDF Export with attached travel documents.

## Data Reliability

- IndexedDB persistence.
- Verified Full ZIP Backup.
- PDF binary restoration.
- Backup manifests.
- Validation and error reporting.
- Supported older backup formats.

---

# 18. QUALITY ASSURANCE & ACCEPTANCE TESTS

## Test 1 — Compact Toolbar

Compare actual V1.6 and V1.7 toolbar heights using representative iPad viewport sizes.

Expected: More usable calendar space without losing access to existing functionality.

## Test 2 — Calendar Scaling

Test vertical and horizontal zoom at multiple scales.

Expected: Dates, activity positions, durations and overlaps remain accurate.

## Test 3 — Drag and Resize Accuracy

Move and resize activities at 50%, 100% and 150% scale.

Expected: Correct stored dates and times at every tested scale.

## Test 4 — Trip Overview

Test trips containing 3, 7, 15, 21 and 30 days.

Expected: Every date and activity remains accessible.

## Test 5 — Fit Height

Test Automatic Activity Range with early-morning, late-night and overnight activities.

Expected: Accurate display bounds with no hidden or lost records.

## Test 6 — Pinch Gesture

Test calendar pinch-to-zoom.

Expected: No accidental activity movement or unintended map zoom.

## Test 7 — Document Discovery

Create multiple activities across several dates with PDF attachments.

Expected: All current-trip attachments appear in Documents.

## Test 8 — Trip Isolation

Switch between trips containing different documents.

Expected: Only documents belonging to the selected trip are displayed.

## Test 9 — Document Synchronisation

Rename an attachment, reschedule an activity and remove an attachment.

Expected: The Document Reviewer updates correctly.

## Test 10 — Duplicate Filenames

Attach different PDFs with identical filenames.

Expected: Both files remain independently accessible and open correctly.

## Test 11 — Document Filters

Test All, Today, Upcoming, Favourites and Search.

Expected: Accurate filtered results and document counts.

## Test 12 — Multi-Page PDF

Open a multi-page PDF.

Expected: All pages are accessible with accurate page numbering and navigation.

## Test 13 — PDF Zoom and Fullscreen

Test Fit Width, Fit Page, Zoom and Fullscreen.

Expected: The selected document remains readable and controls remain accessible.

## Test 14 — Large PDF

Test representative PDFs of different sizes and page counts within the existing attachment limits.

Expected: Lazy rendering, controlled memory consumption and clear error handling.

## Test 15 — Rapid Document Switching

Rapidly switch between several PDFs.

Expected: No stale document content, incorrect filenames or unnecessary memory retention.

## Test 16 — Native Viewer Fallback

Simulate a built-in PDF Viewer failure.

Expected: Native Viewer and Download alternatives remain available.

## Test 17 — Go to Activity

Select Go to Activity from a document.

Expected: The correct date and activity are opened in the timetable.

## Test 18 — Orientation Change

Rotate between Portrait and Landscape while reading a PDF.

Expected: The same document remains selected and its approximate reading position is preserved.

## Test 19 — Full ZIP Regression

Attach multiple PDFs, export a verified Full ZIP backup and restore into an isolated clean environment.

Expected:

- Original PDF bytes remain unchanged.
- All activity relationships remain valid.
- All restored documents appear in Document Reviewer.
- Restored documents can be previewed and downloaded.

Verify binary integrity using checksums where practical.

## Test 20 — Older Backup Compatibility

Restore supported V1.2–V1.6 backups.

Expected: Existing data remains accessible and new presentation settings receive safe defaults.

## Test 21 — Offline Reading

After the required application and viewer assets are locally available, disconnect internet access.

Expected: Existing locally stored PDFs remain readable, subject to supported browser storage behaviour.

## Test 22 — Full Application Regression

Test existing timetable, map, attachment, category, export and backup workflows.

Clearly distinguish actual test results, simulated browser testing and untested real-device behaviour.

Do not claim real iPad Safari compatibility based solely on Chromium emulation.

---

# 19. DEVELOPMENT SCOPE RESTRICTIONS

Do not introduce unrelated features, including:

- New map providers.
- PDF editing or annotation engines.
- OCR.
- AI travel planning.
- Cloud storage.
- Multi-user collaboration.
- Account management.
- Automatic external document uploads.
- Unnecessary database restructuring.
- Python or Node.js runtime requirements.
- Backend server requirements.

The only new PDF rendering dependency authorised in this release is a suitable maintained PDF.js reader and its required local assets.

Avoid unnecessary additional libraries.

---

# 20. REQUIRED DELIVERABLES

Deliver:

1. Complete Fieldnotes Travel Planner V1.7 iPad Productivity Edition application.
2. Updated HTML, CSS and JavaScript files.
3. Compact Adaptive Toolbar.
4. Calendar Horizontal and Vertical Zoom.
5. Pinch-to-Zoom with accessible alternatives.
6. Fit Width, Fit Height and Fit Entire Trip.
7. Trip Overview Mode.
8. Calendar Focus Mode.
9. Bottom Navigation with Documents.
10. Centralised Travel Document Reviewer.
11. Lightweight Built-in PDF Viewer.
12. Native Viewer and Download fallback.
13. All required local PDF.js distribution assets and licence notices.
14. Landscape and Portrait screenshots.
15. Before-and-after toolbar comparison.
16. V1.7 changelog.
17. Data compatibility and migration report.
18. Actual functional and regression test results.
19. Known limitations.
20. Brief user instructions.

Package the complete working application into a downloadable ZIP suitable for GitHub Pages deployment.

Do not deliver only a development plan, mockup, Upgrade Builder or isolated example code snippets.

---

# 21. FINAL DEVELOPMENT INSTRUCTION

Upgrade the existing Fieldnotes Travel Planner V1.6 iPad Edition to V1.7.

The application should provide three connected productivity experiences:

**PLAN — Flexible Calendar and Full Trip Overview**

**EXPLORE — Existing Places Library and Interactive Map**

**TRAVEL — Immediate Access to Tickets, Bookings and Attached PDF Documents**

The user must be able to review an entire trip, zoom naturally into individual days, inspect scheduled activities and access all related travel documents without repeatedly opening separate activity editors.

Maximise usable screen space.

Minimise unnecessary navigation.

Keep the PDF reader simple, responsive and reliable.

Preserve original PDF binaries, existing user data, geographic relationships and verified backup integrity.

Prioritise functional correctness, efficient iPad interaction, privacy, performance and long-term maintainability over decorative complexity.
# FIELDNOTES TRAVEL PLANNER V1.8 — iPad Edition

## MASTER UPGRADE PROMPT

### Adaptive Export Workspace, Independent Trip Documents, Local PDF.js Integration & Compact Document Toolbar

**Upgrade From:** Fieldnotes Travel Planner V1.7 — iPad Productivity Edition

**Target Version:** V1.8 — iPad Document & Export Workspace Edition

**Release Type:** UI/UX Optimisation and Document Management Upgrade

**Primary Platform:** iPadOS Safari

**Secondary Platforms:** Windows Edge / Chrome and iPhone Safari

**Deployment:** GitHub Pages / HTTPS Static Hosting

**Architecture:** Browser-only HTML / CSS / JavaScript

**Storage:** Existing IndexedDB architecture

**Provided Dependency:** `pdfjs-6.5.438-dist(2).zip`

**Development Approach:** Targeted upgrade of the actual existing V1.7 iPad Edition application.

---

# 1. ROLE & PRIMARY OBJECTIVE

Act as a Senior JavaScript Developer, iPadOS UI/UX Designer, Interaction Designer, PDF Rendering Specialist, Browser Storage Engineer, Frontend Performance Engineer and Quality Assurance Engineer.

Upgrade the existing Fieldnotes Travel Planner V1.7 iPad Edition to V1.8.

Use the actual generated V1.7 application source code as the baseline, not previous development prompts, the desktop edition or a reconstructed demonstration.

This release focuses on four improvements:

1. Redesign the Export / Print interface into an adaptive, preview-first workspace.
2. Enable independent PDF uploads directly within the Documents workspace.
3. Evaluate and integrate the supplied local PDF.js distribution where technically suitable for iPad Safari.
4. Consolidate the existing Document Viewer action buttons into a single compact toolbar.

The primary objective is to maximise usable iPad screen space while improving document accessibility, PDF reading quality and reliable data management.

Follow established iPad productivity application design principles, including adaptive split views, progressive disclosure, contextual controls and content-first layouts.

---

# 2. CRITICAL DEVELOPMENT PRINCIPLES

The following requirements are mandatory:

- Preserve all working V1.7 functionality.
- Preserve existing trips, activities, categories, places and PDF attachments.
- Preserve the existing calendar zoom and Trip Overview functionality.
- Preserve the Compact Toolbar introduced in V1.7.
- Preserve existing map architecture and geographic relationships.
- Preserve original PDF binary contents.
- Preserve the existing verified Full ZIP Backup and Restore system.
- Preserve the existing browser-native PDF Viewer as a fallback.
- Do not unnecessarily redesign unrelated application modules.
- Do not reset existing browser storage.
- Do not delete existing IndexedDB databases.
- Do not introduce unnecessary duplicate PDF storage.
- Maintain browser-only operation.
- Maintain GitHub Pages compatibility.
- Do not introduce Python, Node.js, backend servers or cloud storage as runtime requirements.
- Do not deliver placeholder functionality.

Prioritise usability, reliable PDF viewing, privacy, performance and data integrity.

---

# 3. EXPORT / PRINT — ADAPTIVE WORKSPACE REDESIGN

**Priority: P0 — Mandatory**

## 3.1 Existing Problem

The current Export / Print Timetable interface consumes excessive vertical screen space because export settings are stacked above the print preview.

The existing modal contains:

- Content Scope.
- Paper Size.
- Orientation.
- Scale / Density.
- Custom Scale Percentage.
- Optional Content Settings.
- Print Preview.
- Export Actions.

On an iPad, the settings occupy a substantial proportion of the available screen, leaving insufficient space for reviewing the actual timetable output.

Do not resolve this problem merely by reducing font sizes or shrinking controls.

## 3.2 New Export Workspace

Replace the existing vertically stacked modal with an adaptive, near-fullscreen Export Workspace.

The primary design must be preview-first.

Use a responsive master-detail layout inspired by professional print setup and document productivity applications.

The workspace must have:

- Compact top header.
- Export Settings Sidebar.
- Large Print Preview Canvas.
- Accessible export actions.
- Clear close or return action.

Preserve the user's current calendar state when entering or leaving the Export Workspace.

## 3.3 Landscape Layout

Recommended arrangement:

**Left Sidebar — Export Settings**

Approximately 25–30% of the available width.

Suggested practical width: approximately 240–320 CSS pixels, subject to available viewport dimensions.

**Right Workspace — Live Print Preview**

Approximately 70–75% of the available width.

The preview must receive the majority of available screen space.

Use responsive CSS Grid or Flexbox rather than fixed absolute positioning.

Allow the settings sidebar to be collapsed.

Where practical, support an adjustable divider while maintaining adequate minimum widths.

## 3.4 Portrait and Narrow Window Layout

When the viewport becomes too narrow for a usable side-by-side layout:

- Display the Print Preview as the primary full-width workspace.
- Move export settings into a temporary sidebar, drawer or sheet.
- Provide a clearly labelled Settings button.
- Allow users to open and close settings without losing the preview.
- Preserve the current settings and preview position.

Do not revert to the existing oversized vertically stacked settings layout.

Use actual available viewport dimensions rather than relying exclusively on orientation detection.

## 3.5 Export Workspace Header

Provide one compact header containing:

- Back / Close.
- Export Timetable title.
- Current trip name where space permits.
- Settings Sidebar toggle.
- Appropriate primary export action.

Avoid duplicated headers and repeated trip information.

## 3.6 Export Settings Organisation

Organise settings into logical sections.

### Section A — Content

- Current Visible Timetable.
- Custom Date Range.
- Entire Trip.

Display relevant date controls only when required.

### Section B — Page Setup

- A4.
- A3.
- Letter.
- Portrait / Landscape.
- Existing margin settings, where supported.

### Section C — Layout and Density

- Fit Width.
- Fit Page.
- Existing supported density options.
- Custom Scale.

Display the custom scale percentage input only when Custom Scale is selected.

### Section D — Include Content

Preserve:

- Trip Title.
- Date Range.
- Category Legend.
- Activity Notes Appendix.
- Print Date.
- Other existing supported export options.

Use compact checkboxes or switches with accessible touch targets.

### Section E — Export Actions

Provide:

- Download PNG.
- Print / Save as PDF.

Preserve the existing export engine.

Do not introduce a second inconsistent timetable export workflow.

## 3.7 Progressive Disclosure

Keep frequently used settings expanded.

Allow secondary options to be placed within an Advanced Settings section where appropriate.

Do not permanently display controls that are irrelevant to the selected export configuration.

For example, hide the custom percentage field when an automatic fitting mode is active.

## 3.8 Sticky Export Actions

Keep primary export actions accessible while the settings panel scrolls.

Depending on the available layout, place the actions:

- At the bottom of the settings sidebar; or
- In a compact workspace header or action footer.

Avoid duplicating the same export buttons in multiple permanent toolbars.

---

# 4. LIVE PRINT PREVIEW

**Priority: P0 — Mandatory**

## 4.1 Preview-First Design

The preview must occupy the majority of the Export Workspace.

Use:

- Neutral preview background.
- Clearly defined paper boundaries.
- Accurate paper aspect ratio.
- Appropriate page spacing.
- Readable page information.
- Light and Dark Mode-compatible surrounding interface.

The exported paper itself should retain its intended print appearance.

## 4.2 Live Preview Updates

Automatically update the preview when the user changes:

- Content scope.
- Date range.
- Paper size.
- Orientation.
- Export scale.
- Optional content.
- Other supported layout settings.

Use appropriate debouncing for expensive rendering operations.

Display a genuine loading or updating state when necessary.

Prevent outdated rendering tasks from overwriting newer preview settings.

## 4.3 Compact Preview Toolbar

Provide:

- Page Count.
- Current Page.
- Previous Page.
- Next Page.
- Jump to Page.
- Zoom Out.
- Zoom In.
- Fit Page.
- Fit Width.
- Maximise Preview.

Use compact contextual controls rather than introducing another oversized toolbar.

## 4.4 Independent Preview Zoom

Separate interactive Preview Zoom from actual Export Scale / Density.

**Preview Zoom**

Changes only the on-screen magnification of the preview.

**Export Scale**

Changes the actual exported document layout, density and pagination.

Changing Preview Zoom must not:

- Change the exported page dimensions.
- Change activity positions within the output.
- Change the number of exported pages.
- Modify the calendar data.
- Modify existing export scale settings.

Clearly distinguish the two controls in the UI.

## 4.5 Preview Modes

Support:

- Fit Page.
- Fit Width.
- Custom Preview Zoom.
- Continuous Page Scrolling.
- Single Page Navigation, where practical.

Provide a maximised preview mode that temporarily hides the settings sidebar.

Restore the previous workspace layout when leaving maximised preview.

## 4.6 Output Accuracy

The preview and generated output must use the same export layout calculations.

Preserve:

- Correct paper dimensions.
- Date ranges.
- Activity titles and times.
- Category colours.
- Activity colour overrides.
- Overlapping activity visibility.
- Notes appendix.
- Readable pagination.

Do not silently omit activities when the timetable contains many days or dense overlaps.

Do not capture the application's editing controls, map or navigation ribbon in timetable exports.

## 4.7 iPad PDF Output Behaviour

Retain the existing Print / Save as PDF workflow where supported.

Clearly distinguish:

- Actual PDF file generation.
- Opening the browser's print workflow.
- Saving a PDF through supported iPad sharing or Files workflows.

Do not claim that a PDF has been saved to the device unless the browser provides confirmation.

Do not use PDF.js as a PDF generation engine.

PDF.js is authorised for PDF reading, not timetable PDF creation.

---

# 5. DOCUMENTS — INDEPENDENT PDF UPLOAD

**Priority: P0 — Mandatory**

## 5.1 Existing Limitation

The V1.7 Documents workspace primarily derives its PDF collection from attachments associated with scheduled activities.

Users may also possess travel documents that do not correspond to a specific calendar activity.

Examples include:

- Travel insurance.
- Visas.
- General booking documents.
- Travel guides.
- Rail passes.
- Emergency information.
- Hotel lists.
- General trip references.

Users must not be required to create unnecessary placeholder activities simply to store these documents.

## 5.2 Unified Trip Document Library

Extend the existing Documents workspace to support two document ownership types.

### Type A — Activity Attachment

A PDF associated with an existing activity within the current trip.

### Type B — Independent Trip Document

A PDF associated directly with the current trip without requiring an Activity ID.

Display both document types within one unified Documents workspace.

Do not create a separate unrelated document management application.

## 5.3 Upload PDF Action

Add a clearly accessible Upload PDF action to the Documents workspace header.

Use the existing compact header design.

Support:

- iPad Files selection through the browser file picker.
- Multiple PDF selection.
- Desktop drag-and-drop where supported.
- Upload progress or processing feedback.
- File validation.
- Storage error handling.

Reuse the existing attachment upload validation and storage logic where practical.

Preserve the existing single-file and backup-size restrictions unless changes are justified through testing.

## 5.4 Upload Workflow

Recommended workflow:

1. Open Documents.
2. Select Upload PDF.
3. Select one or more PDF files.
4. Review selected filenames.
5. Choose document destination.
6. Confirm upload.
7. Display the documents immediately.

Provide two destinations:

- Save to Current Trip — default.
- Attach to Existing Activity — optional.

The user must be able to upload a PDF without selecting an activity.

Do not create artificial activities to satisfy legacy data validation.

## 5.5 Document Metadata

Support the necessary document information:

- Stable Document / Attachment ID.
- Trip ID.
- Ownership type.
- Optional Activity ID.
- Original filename.
- Editable display name.
- MIME type.
- File size.
- Existing binary storage reference.
- Date added.
- Last modified date.
- Optional notes.
- Optional document category.
- Favourite status.

Suggested document categories may include:

- Flight.
- Accommodation.
- Transport.
- Attraction.
- Insurance.
- Identity / Visa.
- Reference.
- Other.

Document categories should remain separate from calendar activity categories unless a shared category model is genuinely appropriate.

Do not introduce an unnecessarily complex document taxonomy.

---

# 6. LINK AND UNLINK DOCUMENTS

**Priority: P0 — Mandatory**

## 6.1 Link to Activity

Allow an independent Trip Document to be linked to an existing activity belonging to the same trip.

Provide an accessible activity selector showing:

- Activity name.
- Date.
- Start time.
- Category.

Support searching for the appropriate activity.

After linking:

- The document appears under the relevant activity.
- The document becomes accessible from Activity Details.
- The existing stored PDF binary is reused.
- The stable attachment identifier is preserved wherever possible.

Do not duplicate the PDF file merely because its ownership changes.

## 6.2 Unlink from Activity

Allow an existing Activity Attachment to become an independent Trip Document.

Unlinking must:

- Remove the Activity relationship.
- Preserve the Trip relationship.
- Preserve the PDF binary.
- Preserve the document filename.
- Preserve favourites and applicable metadata.

Clearly distinguish Unlink from Delete.

## 6.3 Reassign Activity

Allow a document to be reassigned to another activity within the same trip.

Validate the destination activity before saving.

Update the existing relationship atomically where practical.

Preserve the existing single-activity ownership model unless a multi-activity relationship model is genuinely necessary.

Multi-activity document linking is outside the required scope of this release.

## 6.4 Activity Deletion

Preserve the existing V1.7 activity deletion behaviour where appropriate, but ensure users cannot accidentally lose important PDF documents.

When deleting an activity with attachments, provide clear information about the attached documents.

Where technically suitable, offer:

- Delete Activity and Keep PDFs as Trip Documents.
- Delete Activity and Its Attachments.
- Cancel.

Keeping PDFs should transfer them to independent trip ownership without copying the binary.

Do not change unrelated activity deletion behaviour.

---

# 7. DOCUMENT LIBRARY UI/UX

**Priority: P0 — Mandatory**

## 7.1 Unified Document List

The Documents workspace must display:

- All independent Trip Documents.
- All Activity Attachments belonging to the selected trip.

Use one consistent list design.

Each document row should display applicable information:

- PDF icon.
- Display filename.
- Linked activity name, if applicable.
- Activity date and time, if applicable.
- Document category.
- File size.
- Favourite status.
- Ownership indicator.

Avoid displaying empty activity fields for independent Trip Documents.

## 7.2 Default Grouping

Recommended default grouping:

**General Trip Documents**

Independent documents without an activity relationship.

**Day 1 / Day 2 / Subsequent Travel Dates**

Documents associated with scheduled activities.

Preserve existing grouping and sorting options where compatible.

## 7.3 Filters

Support:

- All Documents.
- Today.
- Upcoming.
- Trip Documents / Unlinked.
- Activity Attachments.
- Favourites.
- Existing category filters.

Today and Upcoming should use the trip's applicable time-zone model.

Independent documents without a scheduled date should remain available through All Documents and Trip Documents filters.

Do not assign artificial dates to independent documents.

## 7.4 Search

Support searching across:

- Display filename.
- Original filename.
- Linked activity name.
- Document category.
- Applicable dates.
- Optional document notes.

Do not introduce OCR or full-library PDF text indexing.

## 7.5 Document Actions

Provide applicable actions:

- Preview.
- Download.
- Open in Native Viewer.
- Fullscreen.
- Share, where supported.
- Rename.
- Favourite / Unfavourite.
- Link to Activity.
- Reassign Activity.
- Unlink from Activity.
- Go to Activity.
- Delete.

Use a contextual More menu for secondary actions.

For independent Trip Documents, hide Go to Activity and provide Link to Activity instead.

## 7.6 Responsive Layout

Preserve the existing V1.7 master-detail Documents workspace.

Landscape:

- Document library on the left.
- PDF Viewer on the right.

Portrait and narrow windows:

- Full-width document list.
- Full-width PDF reading workspace.
- Clear Back navigation.

Preserve filters, selection and list scroll position when returning from a document.

---

# 8. SUPPLIED PDF.JS DISTRIBUTION — TECHNICAL EVALUATION

**Priority: P0 — Mandatory**

The user has provided:

`pdfjs-6.5.438-dist(2).zip`

Inspect the actual supplied archive before implementation.

The archive includes the modern PDF.js V6.5.438 distribution, including core library, worker, viewer and supporting assets.

Do not ignore the supplied dependency without evaluation.

However, successful integration must not be assumed merely because the archive contains PDF.js files.

## 8.1 Dependency Inspection

Verify:

- PDF.js version.
- Matching core and worker versions.
- Distribution integrity and provenance.
- Licence requirements.
- Required supporting assets.
- Browser module compatibility.
- Web Worker compatibility.
- WebAssembly requirements.
- Relative asset paths.
- GitHub Pages compatibility.
- Known security issues.
- Target Safari compatibility.

Compare against the official Mozilla release where technically possible.

Do not treat the supplied modern build as universally compatible with iPad Safari.

## 8.2 Compatibility Decision

Use the following decision hierarchy.

### Option A — Supplied Modern Build

Use the provided distribution if its required capabilities are supported and the actual rendering workflow passes compatibility tests.

### Option B — Compatible Official Legacy Build

If the supplied modern build is incompatible, consider the corresponding maintained official Legacy Build or another suitable security-patched release.

Use matching core, worker and supporting assets.

Do not mix assets from incompatible releases.

### Option C — Native Viewer Fallback

If a reliable built-in PDF.js implementation cannot be achieved:

- Preserve the existing native PDF Viewer.
- Preserve Open in Browser.
- Preserve Download.
- Continue delivering the other V1.8 improvements.
- Clearly document why PDF.js was not used.

Do not introduce an unstable PDF rendering dependency simply to satisfy a feature checklist.

A functioning native fallback is preferable to an unreliable built-in viewer.

---

# 9. LIGHTWEIGHT BUILT-IN PDF READER

**Priority: P0 — Required where technically suitable**

## 9.1 Rendering Architecture

Prefer using the PDF.js core rendering library with a Fieldnotes-specific lightweight reading interface.

Do not embed the complete generic PDF.js viewer with all its default toolbars unless a deliberately simplified and tested integration proves more suitable.

The built-in reader should use the existing stored PDF binaries.

Recommended data flow:

IndexedDB PDF Blob → Binary Retrieval → PDF.js Rendering → Fieldnotes Reader.

Do not upload PDFs to third-party services.

Do not convert the original stored PDF into permanent PNG or JPG files.

## 9.2 Local Dependency Packaging

Where PDF.js integration succeeds:

- Include all required distribution assets locally.
- Configure the matching worker using appropriate relative paths.
- Include required fonts, CMaps, WASM and other supporting assets.
- Preserve licence notices.
- Exclude unnecessary demo documents and development artefacts where safe.
- Lazy-load the viewer dependency.

The final application must not require users to install PDF.js manually.

Do not rely on an external PDF viewer website or remote conversion service.

## 9.3 Reader Features

Support:

- Multi-page PDF reading.
- Continuous vertical scrolling.
- Current Page / Total Pages.
- Previous / Next Page.
- Jump to Page.
- Zoom In / Out.
- Fit Width.
- Fit Page.
- Page Rotation.
- Fullscreen Reading.
- Pinch-to-Zoom where supported.
- Download Original PDF.
- Native Viewer fallback.

Text search may be included if supported without significant complexity.

Do not introduce PDF editing or annotation functions.

## 9.4 Rendering Quality

Ensure that:

- Text remains readable when zoomed.
- QR codes and barcodes remain clear.
- Original PDF content is displayed faithfully.
- Different PDF page dimensions are supported.
- Portrait and landscape documents display correctly.

Do not automatically invert PDF colours in Dark Mode.

## 9.5 Memory Management

Optimise for iPad Safari.

Requirements:

- Render only visible pages and a limited number of nearby pages.
- Avoid rendering every page at maximum resolution.
- Apply practical Canvas memory and dimension limits.
- Cancel obsolete rendering tasks.
- Release unused Canvas resources.
- Destroy obsolete PDF document instances.
- Prevent memory leaks during repeated document switching.
- Prevent asynchronous loading races.

Do not preload every PDF in the current trip.

Use lazy metadata extraction and optional thumbnails.

## 9.6 Security and Privacy

Treat imported PDFs as untrusted input.

Use maintained PDF.js security protections.

Disable unnecessary PDF scripting and active-content execution.

Do not automatically open external document links without appropriate user interaction.

Do not transmit travel document content to external services.

Do not persist PDF passwords.

## 9.7 Failure Handling

Handle:

- Unsupported browser capabilities.
- Worker loading failure.
- Incorrect asset paths.
- Invalid PDF.
- Password-protected PDF.
- Missing PDF binary.
- Rendering errors.
- Memory limitations.

Provide understandable feedback and immediate access to Native Viewer and Download alternatives.

Never report a blank viewer as successful rendering.

---

# 10. DOCUMENT VIEWER — SINGLE COMPACT TOOLBAR

**Priority: P0 — Mandatory**

## 10.1 Existing Problem

The existing V1.7 Document Viewer displays approximately five document-level action buttons in a separate row above the PDF content.

These include actions such as Go to Activity and Native Viewer.

The additional action row unnecessarily reduces the available PDF reading area.

## 10.2 Consolidated Document Toolbar

Inspect the actual V1.7 viewer and identify all existing document-level action buttons.

Move these actions into the existing upper document header.

Remove the redundant secondary action row.

Do not remove existing working actions merely to simplify the interface.

Recommended toolbar structure:

**Leading Area**

- Back / Document Library toggle.
- Document filename.
- Optional related activity information.

**Trailing Area**

- Go to Activity or Link to Activity.
- Native Viewer.
- Download.
- Fullscreen.
- More menu.

Use compact icons with appropriate accessible names.

Maintain touch targets of approximately 44 × 44 CSS pixels for primary actions.

## 10.3 Responsive Overflow

Where available width is insufficient:

- Move lower-priority actions into the More menu.
- Truncate long filenames safely.
- Retain access to the complete filename.
- Avoid wrapping actions into multiple permanent toolbar rows.
- Maintain essential Back and Close controls.

Do not sacrifice touch usability to achieve a single-row layout.

## 10.4 Context-Aware Actions

For Activity Attachments:

- Provide Go to Activity.

For independent Trip Documents:

- Provide Link to Activity.

For supported browser environments:

- Provide Share.

Where a browser does not support a particular action:

- Hide or appropriately disable the action.
- Provide a reliable alternative.

## 10.5 Floating Reading Controls

Separate document-level actions from page-level reading controls.

Where practical, provide a compact floating reading toolbar containing:

- Previous Page.
- Current Page / Total Pages.
- Next Page.
- Zoom Out.
- Current Zoom / Fit Mode.
- Zoom In.

Move secondary controls into a reading settings popover.

The floating toolbar should:

- Avoid permanently reducing the PDF viewport.
- Avoid obscuring important document content.
- Respect safe-area insets.
- Support temporary hiding and restoration.
- Remain accessible through touch and keyboard interaction.

Do not auto-hide essential controls in a way that traps users.

## 10.6 Fullscreen Reading Mode

When fullscreen reading is activated:

- Hide the document library.
- Temporarily hide the bottom navigation ribbon.
- Hide non-essential application headers.
- Expand the PDF reading area.
- Preserve essential reading controls.
- Provide a clear exit action.

Use CSS-based maximisation when the Fullscreen API is unavailable.

Preserve the selected document, page and zoom when leaving fullscreen.

---

# 11. DATA ARCHITECTURE & BACKWARD COMPATIBILITY

**Priority: P0 — Critical**

The existing V1.6 and V1.7 attachment architecture primarily associates PDF attachments with activities.

Independent Trip Documents introduce a new ownership requirement.

Inspect the actual data model, validation rules and restore architecture before implementing this change.

## 11.1 Recommended Ownership Model

Reuse the existing attachment metadata and PDF binary store wherever practical.

Extend document ownership to support:

- Trip-owned document.
- Activity-owned document.

Suggested conceptual fields:

- `id`
- `tripId`
- `ownerType: "trip" | "activity"`
- `activityId: string | null`
- Existing binary storage reference.
- Existing metadata.

The exact field names must follow the existing application architecture.

Do not create a redundant binary database solely for independent documents.

## 11.2 Relationship Validation

For trip-owned documents:

- Trip ID must reference a valid trip.
- Activity ID may be null.
- Binary reference must remain valid.

For activity-owned documents:

- Activity ID must reference a valid activity.
- Activity must belong to the same trip.
- Binary reference must remain valid.

Reject inconsistent or ambiguous relationships.

Do not classify valid independent Trip Documents as orphaned attachments.

## 11.3 Migration

Migrate existing Activity Attachments safely.

Derive their Trip IDs only from valid existing activity relationships.

Preserve:

- Existing attachment IDs.
- Existing activity IDs.
- Existing filenames.
- Original PDF binaries.
- Existing storage references.
- Existing favourites.

Do not guess ownership when legacy relationships are invalid.

Report unresolved records without silently deleting their files.

## 11.4 Database Versioning

Avoid unnecessary IndexedDB restructuring.

Retain the existing database name.

Increment schema or IndexedDB versions only where genuinely required by the implemented data structure.

Document:

- Previous schema.
- New schema.
- Migration logic.
- Compatibility behaviour.
- Rollback considerations.

Do not assume that adding trip-owned documents requires no changes to backup validation.

---

# 12. FULL ZIP BACKUP & RESTORE — DOCUMENT INTEGRITY

**Priority: P0 — Critical**

The verified V1.6 backup architecture must remain reliable.

Extend it to include independent Trip Documents as well as existing Activity Attachments.

## 12.1 Complete Backup Contents

The Full ZIP Backup must include:

- All existing trip data.
- Activities and places.
- Categories.
- Calendar preferences.
- Geographic data.
- Activity Attachments.
- Independent Trip Documents.
- All actual PDF binary files.
- Document metadata.
- Trip ownership relationships.
- Optional activity relationships.
- Favourites and relevant persistent preferences.

Do not export only document filenames or metadata.

## 12.2 Backup Validation

Update the attachment ownership validation to recognise both supported ownership types.

Preserve:

- Unique archive paths.
- Manifest validation.
- Attachment counts.
- File-size validation.
- CRC32 checks.
- SHA-256 checks where supported.
- Consistent backup snapshots.
- Safe error handling.
- Post-generation ZIP verification.

An independent Trip Document with a valid Trip ID and PDF binary must not cause Full ZIP Backup to fail merely because its Activity ID is null.

Missing binary files must still be reported as errors.

## 12.3 Restore

Restore:

- Original PDF binaries.
- Original filenames.
- Document metadata.
- Stable IDs.
- Trip ownership.
- Optional activity relationships.

Use the existing atomic restoration architecture where practical.

Validate the complete incoming archive before destructive operations.

Ensure independent documents appear in Documents immediately after restoration.

## 12.4 Backward Compatibility

Maintain support for existing supported V1.2–V1.7 backups.

Old Activity Attachments should migrate into the new ownership model without requiring re-upload.

If the introduction of independent documents changes the backup format contract, increment the Backup Format Version appropriately.

Do not claim that older applications can restore V1.8 backups containing independent documents unless this has been verified.

Provide a clear downgrade compatibility warning where necessary.

## 12.5 JSON Metadata Backup

Preserve the distinction between:

- Full ZIP Backup containing actual PDF files.
- JSON Metadata Backup excluding PDF binaries.

Ensure both document ownership types are represented correctly in applicable metadata exports.

Do not describe JSON Metadata Backup as complete document recovery.

---

# 13. RESPONSIVE IPAD & ACCESSIBILITY REQUIREMENTS

**Priority: P0 — Mandatory**

Support:

- iPad mini.
- Standard iPad.
- iPad Air.
- iPad Pro.
- Landscape.
- Portrait.
- Split View.
- Stage Manager and resizable windows where supported.

Use actual workspace dimensions to determine responsive layouts.

Respect:

- Safe-area insets.
- Dynamic viewport heights.
- Safari browser controls.
- Keyboard appearance.
- Browser accessibility zoom.
- Touch input.
- Apple Pencil input where supported.
- Trackpad and keyboard input.
- Light and Dark Modes.

Provide accessible labels and visible focus states.

Use progressive disclosure instead of excessively small buttons.

Avoid unnecessary horizontal toolbars, duplicate headers and permanently expanded settings sections.

---

# 14. STRICT V1.7 REGRESSION PROTECTION

Preserve all existing working functionality.

## Calendar

- Compact Adaptive Toolbar.
- Horizontal and Vertical Zoom.
- Calendar Fit Width / Height.
- Trip Overview.
- Automatic Activity Range.
- Calendar Focus Mode.
- Day / Week / Agenda.
- Overlapping activity layout.
- Activity dragging and resizing.
- Existing snapping behaviour.

## Activity Management

- Create, Edit, Duplicate and Delete.
- Activity Details.
- Category Manager.
- Activity Colour Override.
- Google Maps links.
- Existing attachment management.

## Documents

- Existing Activity Attachments.
- Search.
- Filters.
- Favourites.
- Grouping.
- Go to Activity.
- Original PDF download.
- Native Viewer fallback.

## Maps

- MapLibre / OpenFreeMap.
- Google Maps Embed.
- Geographic coordinates.
- Existing pins.
- Saved Map Areas.
- Activity-to-Place relationships.

## Export

- PNG generation.
- Print / Save as PDF.
- Existing date range options.
- Paper sizes.
- Orientation.
- Export Scale / Density.
- Category and custom colours.
- Multi-page exports.
- Overlapping activity visibility.

## Data Integrity

- Existing IndexedDB data.
- Verified Full ZIP Backup.
- Safe ZIP Restore.
- Supported older backup formats.
- PDF binary integrity.

---

# 15. QUALITY ASSURANCE & ACCEPTANCE TESTS

## Test 1 — Export Workspace Landscape

Open Export / Print on representative iPad landscape viewport sizes.

Expected:

Settings occupy approximately one-quarter of the available width where practical. Print Preview occupies the remaining majority.

## Test 2 — Export Workspace Portrait

Rotate to portrait or reduce the window width.

Expected:

The preview remains usable. Settings are available through an adaptive drawer or sidebar without recreating the oversized original layout.

## Test 3 — Preview Space Measurement

Compare the usable preview dimensions in V1.7 and V1.8 at equivalent viewport sizes.

Report actual measured dimensions and improvements.

## Test 4 — Live Preview

Change paper size, orientation, date range and export density.

Expected:

The preview updates correctly without stale rendering results.

## Test 5 — Preview Zoom Independence

Change Preview Zoom without changing Export Scale.

Expected:

Output layout, paper dimensions and page count remain unchanged.

## Test 6 — Export Regression

Export an 11-day and a 15-day trip containing overlapping activities and custom colours.

Expected:

All requested dates and activities remain present and readable.

## Test 7 — Independent PDF Upload

Upload a PDF directly from Documents without selecting an activity.

Expected:

The file is saved to the current trip and immediately appears in the document library.

No placeholder activity is created.

## Test 8 — Multiple PDF Upload

Upload several PDFs simultaneously.

Expected:

Each valid PDF is stored independently and can be opened.

Failures are clearly reported.

## Test 9 — Link to Activity

Link an independent Trip Document to an activity.

Expected:

The existing PDF becomes available through Activity Details without creating a duplicate binary.

## Test 10 — Unlink from Activity

Unlink an Activity Attachment.

Expected:

It becomes a valid independent Trip Document without losing its original file.

## Test 11 — Document Isolation

Create independent documents in different trips.

Expected:

Only documents belonging to the currently selected trip are displayed.

## Test 12 — Duplicate Filenames

Upload different PDFs with identical filenames.

Expected:

Both documents retain unique IDs and correct binary contents.

## Test 13 — PDF.js Compatibility

Evaluate the supplied PDF.js distribution using the target browser environment.

Verify:

- Module loading.
- Worker loading.
- Multi-page rendering.
- Zoom.
- Page navigation.
- Supporting asset loading.
- PDF switching.
- Error handling.

Record the actual distribution and browser version tested.

Do not report success based solely on source inspection.

## Test 14 — Native Viewer Fallback

Simulate PDF.js loading or rendering failure.

Expected:

Native Viewer and Download remain available.

## Test 15 — Compact Document Toolbar

Verify that all existing document actions are accessible without a permanently expanded secondary action row.

Measure toolbar height before and after the upgrade.

## Test 16 — Narrow Viewer Layout

Reduce viewer width.

Expected:

Lower-priority actions move into overflow without clipping or inaccessible controls.

## Test 17 — PDF Rendering Performance

Test representative multi-page PDFs and large attachments within the supported limits.

Expected:

Lazy page rendering and resource cleanup prevent unnecessary memory growth.

Report actual tested sizes and limitations.

## Test 18 — Full ZIP Backup

Create a trip containing both independent Trip Documents and Activity Attachments.

Export a verified Full ZIP Backup.

Expected:

All document metadata and actual PDF binaries are included.

## Test 19 — Clean Environment Restore

Restore the V1.8 ZIP into an isolated clean environment.

Expected:

All PDFs are restored with correct ownership relationships and original binary contents.

Verify file hashes where practical.

## Test 20 — V1.7 Compatibility

Restore an existing V1.7 backup.

Expected:

Existing Activity Attachments migrate safely and remain readable.

## Test 21 — Persistence

Upload an independent document, refresh the application and reopen the document.

Expected:

The PDF remains available with correct ownership information.

## Test 22 — Full Regression

Test existing calendar, map, document, export and backup workflows.

Distinguish:

- Actual automated tests.
- Desktop browser tests.
- Simulated iPad viewport tests.
- Actual iPad Safari tests.
- Untested functionality.

Do not claim real-device compatibility solely from Chromium emulation.

---

# 16. DEVELOPMENT SCOPE RESTRICTIONS

Do not introduce:

- New map providers.
- Unrelated calendar redesign.
- AI travel planning.
- Cloud document storage.
- Account management.
- Multi-user collaboration.
- PDF editing.
- PDF annotation.
- OCR.
- Unnecessary document binary duplication.
- Unnecessary database restructuring.
- Python or Node.js runtime requirements.
- Backend server requirements.

The PDF.js integration is conditional on technical suitability and reliable operation.

If the supplied distribution proves unsuitable, use the existing native viewer fallback rather than destabilising the application.

---

# 17. REQUIRED DELIVERABLES

Deliver:

1. Complete Fieldnotes Travel Planner V1.8 iPad Edition application.
2. Updated HTML, CSS and JavaScript files.
3. Adaptive Export Settings / Print Preview workspace.
4. Functional preview zoom and page navigation.
5. Independent PDF Upload functionality.
6. Unified Trip Document Library.
7. Link / Unlink / Reassign Activity functionality.
8. Consolidated Document Viewer toolbar.
9. Working built-in PDF.js Reader where technically suitable.
10. Required local PDF.js assets and licence notices if used.
11. Native Viewer and Download fallback.
12. Updated Full ZIP Backup and Restore functionality.
13. PDF.js compatibility evaluation report.
14. Data ownership and migration report.
15. Landscape and Portrait screenshots.
16. Before-and-after Export Workspace comparison.
17. Before-and-after Document Viewer toolbar comparison.
18. V1.8 changelog.
19. Actual functional and regression test results.
20. Known limitations.
21. Brief user instructions.

Package the complete working application into a downloadable ZIP suitable for GitHub Pages deployment.

Do not deliver only an Upgrade Builder, mockup, isolated code snippets or development plan.

---

# 18. FINAL DEVELOPMENT INSTRUCTION

Upgrade the existing Fieldnotes Travel Planner V1.7 iPad Edition to V1.8.

The upgraded application must provide three improved workflows:

**EXPORT**

Open Export → Adjust Settings in Sidebar → Review Large Live Preview → Export or Print.

**DOCUMENT MANAGEMENT**

Open Documents → Upload PDF → Save to Trip or Link to Activity → Find and Review Documents.

**PDF READING**

Select Document → Read in a Clean Viewer → Zoom or Navigate Pages → Download, Share or Return to Activity.

Maximise the space available for actual content.

Minimise permanent toolbar rows.

Allow users to store travel documents independently of scheduled activities.

Use the supplied PDF.js distribution only where it provides a stable, compatible and meaningful improvement to the iPad reading experience.

Preserve existing data, PDF binaries, application functionality and verified backup integrity.

Prioritise functional correctness, efficient iPad interaction, reliable document recovery, privacy and maintainability over decorative complexity.
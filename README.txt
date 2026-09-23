CreditPath Curriculum Credit Planner

Open index.html in a modern browser. Keep jszip.min.js in the same folder; it is used to read Excel workbooks. The project also includes vercel.json and is prepared as a static Vercel site.

Choose Import spreadsheet to load a curriculum .xlsx or .csv file. The app reads workbook tabs locally, detects category requirements and course rows, and presents them for review/editing before saving the curriculum. Imported courses start as Planned.

Use the search box to find courses, then set each course to Completed, In Progress, or Planned. Category balances and course-fit suggestions recalculate automatically. Suggestions use the uploaded course catalog and are credit matches only; confirm prerequisites and choice rules.

The shared starter contains the CSE curriculum requirements and course catalog, but no student's completed-course history. Add your own statuses after opening the site. Your data is stored in browser local storage on this device. Print creates a printable progress report. The prototype has no server or multi-user sync; each visitor's saved curricula remain in their own browser.

Vercel deployment: deploy this folder as a static site (no build command required). To use Git-based deployments, push this project folder to a GitHub repository and import that repository into Vercel.

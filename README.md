# BenchCue — installable lab-run checklist


**Assignment:** SWE-BR-09-23 | **Prototype:** Fictional run list and optional spoken cues

BenchCue is a dependency-free progressive web app (PWA). It displays three fabricated runs and their next steps. It has no accounts, backend, real laboratory procedures, sample data, or microphone access.

## Live link

https://bench-cue-pwa.vercel.app/
# Video Link
https://www.loom.com/share/0ac6196e05734ba9b7c16ed04297f6bf


## Reset the demo

Click **Reset demo** next to the Run list heading at any time. It resets all three fictional runs to 0%, returns to the first step of **Label review**, cancels active speech, switches off auto-read and simulated unavailable speech, and saves the clean state locally. Reloading after reset starts from the beginning. The action affects only this demo, not other browser data.

## Start on Windows

1. Clone the GitHub repository or extract the ZIP. Open the folder containing `server.mjs` in VS Code.
2. In VS Code's terminal (PowerShell or Command Prompt), run:
   ```powershell
   node server.mjs
   ```
   Alternatively, with Python installed: `py -m http.server 8080 --directory dist`.
3. Open **http://127.0.0.1:8080/** in Chrome. Leave the terminal running.
4. Select a fictional run. Click **Read step aloud**. Enable **Speak each next step automatically** to read the selected step immediately, and read each newly selected next step after a deliberate **Complete & next** click. **Stop speech** cancels a cue. The app never advances automatically.
5. Expand **Accessibility & browser checks** to see voice count, service worker status, and display mode. Enable **Simulate unavailable speech** to test the unsupported-API path: speech controls disable, but the large text card and checklist remain functional.
6. Use the browser menu to install the app if offered. On Chrome, look for Install page as app in the browser menu; on Edge, look for Apps → Install this site as an app or the install icon. Launch it using its new OS shortcut. If no installation option is provided, use the normal browser tab/bookmark.
7. To stop the server, press Ctrl+C in the terminal. For another device, deploy the contents of `dist/` to an HTTPS static host.

Do not open index.html as a file if testing PWA installation or offline behavior. HTTPS or localhost is required for service workers. Browser support and voice availability vary.

## Test using two real browsers

Use Chrome and Edge (or Firefox). In each, click **Reset demo**, check the exact browser version, then:
- Observe the current next-step card; click **Read step aloud**; listen for the exact spoken words and check the status.
- Enable automatic cues. Complete a step and verify whether the newly selected step is spoken without a second read button click. Confirm that speaking never completes a step.
- Click **Stop speech** during a spoken cue, if available. Switch runs quickly and check that no old cue continues.
- Force text-only fallback, advance to the next step and confirm the text updates.
- Refresh and check progress restoration.
- Advance more than one run, then click **Reset demo**. Confirm all runs return to 0%, the first step is selected, speech stops, and the reset survives a refresh.
- If install is offered, install and relaunch. Verify standalone display mode. With the app loaded once, test offline by disabling network in browser developer tools, then reload; speech may still be unavailable offline.

Record what actually happens in `Browser-Test-Report.md`. The supplied report documents **one** real browser test in cloud Chrome, plus a simulated fallback. A second browser, native audible output, actual OS installation and offline reload need verification on a real device; do not mark these as passed without testing.

## Automated logic tests

Run `npm test` (or `node --test tests/app.test.cjs`). Tests use a simulated document and speech adapter, not a real second browser or actual audio. No npm installation is required. The reset feature is covered by automated tests for all run progress, speech cancellation, preference restoration, and persistence.

## Deploy to Vercel

Import the GitHub repository, choose **Other** as the application preset, set the output directory to `dist`, leave the build and install commands empty (override them), and deploy. No environment variables are required. An updated service worker cache version allows previously installed PWAs to pick up new files; reopen or refresh the app after publication.

## Structure

- `dist/index.html`: semantic markup, run selection, next step and diagnostics
- `dist/style.css`: responsive layout, focus styles, accessible text
- `dist/app.js`: run state, persistence, speech capability detection, utterances, cancellation, timeouts, error fallback, installation event
- `dist/manifest.webmanifest`: app metadata and icons
- `dist/sw.js`: same-origin cached shell, navigation fallback when network fetch fails
- `dist/icons/`: original install icons
- `server.mjs`: local HTTP server (no dependencies)
- `tests/`: reproducible logic tests and actual test output
- `evidence/`: screenshots captured in real Chrome, not second-browser evidence
- `Browser-Test-Report.md`: test table, limitations and verdict
- `Recording-Guide.md`: 60-second recording plan

## Implementation notes

Only the browser-native Speech Synthesis component of Web Speech API is used, with `SpeechSynthesisUtterance` and `speechSynthesis.speak()`. The app starts speech only after explicit user action. An auto-read option eliminates repeated read-button presses, but transitions remain manual. A token prevents delayed events from affecting a newer cue; speech errors or a missing start callback turn off auto-read. Visible text remains authoritative.

The service worker caches only fictional app files; current real lab data would need a carefully designed authenticated online workflow. Progress of this demo is stored locally in the browser; this is not a validated laboratory record. A real implementation must evaluate voice privacy, pronunciation, noise, interruption, user preferences and audit requirements.

## References

- BioLab.run, [Install the web app](https://biolab.run/apps/web). The instructions open the portal, add it through the selected browser, then launch it via the new icon. BenchCue follows that pattern and provides a bookmark fallback.
- MDN, [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API). The Speech Synthesis component provides text-to-speech; recognition/microphone input is not needed for this experiment.

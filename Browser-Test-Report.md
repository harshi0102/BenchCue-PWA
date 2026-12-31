# BenchCue — browser experiment and verdict
**Assignment:** SWE-BR-09-23  
**Date:** 31 December 2026  
**Question:** Would an installable run checklist with optional next-step speech help lab staff avoid looking at the screen while working?

## Method
The prototype uses fictional runs, a web app manifest, a service worker, and Web Speech synthesis. I tested the application in a real cloud Chrome browser on localhost, inspecting its application status and visible UI. The environment did not expose a second browser or working speech voices. No claims are made about audible playback or another browser without direct verification.

## Small browser comparison

| Browser / condition | Install / app shell | Read aloud | Fallback and workflow |
|---|---|---|---|
| Chrome (cloud, actual test) | Page loaded; service worker active and controlling. OS installation and offline reload not tested; install button not offered in this environment. | API detected; 0 voices listed. Manual and auto-read attempts returned `synthesis-failed`. No audible cue confirmed. | Pass: visible instructions remained; no unintended step advance; completion, run switching, reset and progress restoration worked. |
| Microsoft Edge (Windows, planned second browser) | Pending: try browser menu installation and launch from app shortcut. | Pending: test audible read, automatic next cue and stop with system voices. | Pending: force text-only and confirm progression; reload and check restoration. |

**Additional check, not a second browser:** In Chrome, forced unavailable-speech mode disabled speech controls, kept the next step readable, and allowed progress from step 2 (25%) to step 3 (50%). After reload, the saved 50% progress returned. Completing the run reached 100%.

**Automated logic check:** All 9 Node tests passed with simulated speech events (including manual and automatic read requests, absent API, synthesis error, timeout, stop/cancel, run progression and saved state). This is not evidence of audible speech or browser compatibility beyond the actual Chrome run. The unit-test result is included in the code package.

## Sensible fallback
If speech is absent or fails, the app exposes the same protocol text in a large, high-contrast card with a status explaining the failure. The checklist remains navigable by keyboard and pointer. The app does not automatically complete steps. If installation is unavailable, staff can continue in a normal browser tab or bookmark it. There is no microphone requirement.

## Verdict
**Promising, but not proven.** On a device with working speech synthesis, optional automatic next-step cues could reduce repeated glances at a workstation, particularly when a staff member's hands are occupied. The large written step remains useful in noisy shared rooms, or when audio fails. The observed Chrome failure demonstrates why progressive enhancement is important. A successful second-browser audio and installation test, plus a small staff usability trial, are needed before recommending a portal rollout. Voice should remain opt-in, with clear stop/repeat controls and explicit human confirmation before moving forward.

## Evidence and verification
The evidence screenshots are from the actual Chrome session. The 60-second walkthrough uses these captured screenshots with narration and captions; it is an edited walkthrough, not a continuous live recording or evidence of working native audio. Record a live minute on a device with working speech once the second test is complete, using the included guide.

**References:** [BioLab.run web app installation](https://biolab.run/apps/web) · [MDN Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API)

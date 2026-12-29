# Employee Awareness Day

For one GitHub Pages project, publish the root `index.html`, `Magnet_Moments/` and `Tap_and_Win/` together. Keep the folder names and capitalization. The root opens a menu. Each experience also runs independently if you publish the contents of its folder in a separate repository. No build step is needed. All addresses below are examples.

Keep `Tap and Win - 27 Icons.ai` and the Figma sources locally. The Illustrator file has a group for each destination in map order and a separate labels layer. The website has its own inline SVG copies. Editing the Illustrator file does not change the website.

## Tap & Win

Open the published page with `?setup` at the end. For example, `https://your-username.github.io/event/Tap_and_Win/?setup`. The setup screen uses the published address and generates 27 links in map order. Download the CSV for the sticker installer. Replace any sample address before use.

| Sticker | City | Example of the URL on the sticker |
| --- | --- | --- |
| 11 | Paris | `https://your-username.github.io/event/Tap_and_Win/?city=paris` |
| 26 | Medina | `https://your-username.github.io/event/Tap_and_Win/?city=medina` |
| 27 | Mecca | `https://your-username.github.io/event/Tap_and_Win/?city=mecca` |

1. Test a generated link on a phone using the same network as guests. The link must open the correct city without a sign-in step.
2. On an NFC-enabled Android phone in Chrome, select the city in setup and choose **Write sticker**. Hold one blank NTAG213 at the phone's NFC antenna. Lift it after success, choose **Verify sticker** and scan that sticker again. The built-in writer requests a blank tag and never locks it.
3. Alternatively, use a dedicated NFC writer to save a single NDEF URL / URI record containing the city link. Avoid plain text, the setup link and the address without the city query. The setup screen checks a conservative size limit for NTAG213.
4. Label each physical sticker with its number. Test each mounted sticker on the event surface with a second unlocked phone. Tap the phone notification if prompted. Check for cross-reads with nearby stickers. Keep tags rewritable through installation.
5. The tag opens a destination screen. **Play** opens one question. Either choice reveals the correct answer. **Continue** opens the final screen. **Ask the medical team** shows a question the guest can take to staff. Closing it returns to the final screen. There is no replay control, submission or visitor tracking. Opening a link again starts a new visit.

The `cities` array in `Tap_and_Win/index.html` contains the city, country, question, correct answer, distractor, explanation and opening line. The `sights` object contains the outlines. Changing a city name can affect its SVG key and NFC link. Moving the published site also changes its links.

## Magnet Moments

1. Print **Shape magnets.pdf** on matte stock, single-sided at 100%. Give pages 1–2 to Player 1 and 3–4 to Player 2. Cut around the 12 navy tiles for each player and attach magnetic backing. Keep the printed colours and proportions. These magnets work without codes.
2. Place white boards to the left and right of the display. Reserve a horizontal row at least 45 cm wide. Keep tiles upright and at least 1 cm apart. Keep spare magnets outside the guide. Avoid glare. Position each camera square to the board. Match camera models, framing and lighting for fair timing.
3. Connect two independent cameras to the same computer. Open `https://your-username.github.io/event/Magnet_Moments/` in Chrome or Edge. Choose **Set up cameras** on the first visit. For a rehearsal without hardware choose **Try demo**, press **Start round**, then tap the left or right side or press **1** or **2** to simulate the winner. Demo input is disabled in camera mode.
4. Choose **Find cameras**, allow camera access, assign different devices to the two players, and choose **Preview both**. Adjust each guide and rotate the image if needed. Move a tile on one side at a time to verify which player responds. Test all tiles and the four-letter sequence from left to right. Check that the previews read the same order the players see. Frames are processed in the browser.
5. Select **Use cameras** to save the device choices, guide sizes, rotation and reader in this browser. The same page will try to reconnect automatically on subsequent visits. Keep using the same URL and browser profile. Remove all tiles and press **Start round** when the button becomes active. The display shows only the question while the cameras process answers in the background. Play five rounds. Use one tile per answer for rounds 1–4. In round 5, place four separate letters from left to right. Players can correct wrong answers. Keep hands away from the artwork once mounted.
6. The game compares fresh images from both cameras together. A correct answer must stay in place for at least 140 ms across at least three samples. The first qualifying placement earns one point. Both correct in the same initial sample means a replay with no point. Times reflect what the cameras see, including camera latency. The reader cannot tell a stationary tile held by hand from one attached to the board.
7. The winner stays on screen. Select **Next round**, clear both boards and press **Start round**. Space or Enter activates the current round button. Select **New match** after the final score, or reload to reset early.
8. Press **F** for full screen. Press **S** or hold the center of the screen for two seconds to reopen setup. This pauses an active round so it can be restarted. To force setup on page load, add `?setup`. A camera disconnect stops play and requires another preview.

The default questions are editable rehearsal placeholders in `Magnet_Moments/game.js`. Change each `prompt` and its ordered `answer` tile IDs together. The placeholder answers are **6 weeks**, **Yes**, **No**, **A clinician**, and **A C W Y**. The earlier event draft remains available at `?event`.

**Shape detection** is the default. The browser locates navy tiles and runs a small neural classifier on the artwork of each tile. Green boxes show detected tiles during setup. Orange means the tile needs checking. If a tile is missing or misidentified, zoom the guide, straighten the camera and check the lighting. The model was trained on simulated views of the supplied designs. Different artwork may require retraining. Check all twelve answers on each mounted camera before the event.

For the previous **Magnet sets.pdf** with square codes, switch Recognition to **Original coded magnets**. This option uses [js-aruco2](https://github.com/damianofalcioni/js-aruco2). Keep the codes and their white borders visible. Use the same set for both players.

The questions and tile order are in Magnet_Moments/game.js. For training after artwork changes, run `node qa/artwork.cjs` and then `python qa/train_shapes.py` from the project root with Playwright, Chrome, NumPy, OpenCV and PyTorch available. Run `node qa/check.cjs`, `node qa/pages.cjs` with Poppler, `node qa/boards.cjs`, `node qa/boards.cjs --codes` and `node --test qa/race.test.cjs` for local checks. The station needs only a browser.

## Content and hardware review

The 27 travel questions are draft event copy. The optional board questions at `?event` are drafts with EU wording in round one. Have the medical team check both games against the approved Egyptian label and event materials before release. The EU reference does not establish Egyptian approval. Rehearse with the installed cameras, printed magnets, completed map and intended phones.

- [EMA product information for MenQuadfi](https://www.ema.europa.eu/en/documents/product-information/menquadfi-epar-product-information_en.pdf) covers EU indications, study populations and antibody persistence.
- [CDC pre-travel guidance](https://wwwnc.cdc.gov/travel/page/before-travel) informs the travel prompts.
- [NXP NTAG213 specifications](https://www.nxp.com/products/NTAG213_215_216), [Chrome Web NFC](https://developer.chrome.com/docs/capabilities/nfc) and [Apple background tag reading](https://developer.apple.com/documentation/CoreNFC/adding-support-for-background-tag-reading) describe tag storage and phone behaviour.


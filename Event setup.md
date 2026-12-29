# Employee Awareness Day

For one GitHub Pages project, publish the root `index.html`, `Magnet_Moments/`, `Magnet_Moments_NFC/` and `Tap_and_Win/` together. Keep the folder names and capitalization. The root opens a menu. Each experience also runs independently if you publish the contents of its folder in a separate repository. No website build step is needed. All addresses below are examples.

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

## Magnet Moments NFC

Open **Magnet Moments NFC** from the menu. For rehearsal without readers, select **Try demo** and **Start round**. Tap the left or right half to answer correctly. Keys **1** and **2** give a correct answer and **Q** and **P** give a wrong answer for Player 1 and Player 2 respectively.

### Choose the station

- **GitHub Pages** works with R20C readers that type a 10-digit decimal ID. Keep leading zeroes. When two USB readers type at once, the browser can mix their digits and miss a scan. For pairing in the browser, scan one tag at a time.
- **Windows station** is recommended for the eight-reader race. It uses Windows Raw Input to keep each reader's digits separate. It runs the same NFC game locally in WebView2. On a Windows computer with the .NET 8 SDK and WebView2 Runtime, run `dotnet publish R20C_Station -c Release` from the project root. Copy the entire `R20C_Station/bin/Release/net8.0-windows/publish/` folder to the event computer and run `R20C_Station.exe`. The event computer needs the .NET 8 Desktop Runtime and WebView2 Runtime. Republish after editing the web game. The Windows app is separate from GitHub Pages.

### Pair and play

1. Install four readers per wall in a 2 × 2 grid. Use nine answer tiles per player, with a different NTAG213 sticker centered on the back of each of the 18 tiles. Keep each player's set separate. The sticker identifies both player and answer, so any position works. **ACWY** and **ABWY** each occupy one tile. No URL or text needs to be written to these tags.
2. Choose **Set up tiles**. Select a player and answer, then scan that sticker. Repeat for all 18. Scan with no selection to check an assignment. If a sticker is already assigned elsewhere, unpair its old tile first. Verify that each reader produces the same 10 digits for the same sticker. Test the actual mounted acrylic, magnets and reader spacing, including two simultaneous placements.
3. Choose **Export setup** for a backup and **Save setup** to play. The browser and Windows station store their settings separately. To transfer a backup, select **Import setup** then **Save setup** on the destination.
4. Clear both walls, keep the game in focus and press **Start round**. Only the question appears. A wrong answer locks that player until the opponent answers. If both are wrong, both can retry the same question immediately. Lift the tiles away from the readers and place the next answers. Unknown stickers are ignored.
5. The first complete, recognized correct scan wins one point. Reader latency can affect very close races. The winner stays on screen until the operator selects **Next round**. Remove all tiles before pressing **Start round** again. These readers send scans and the game cannot check removal. Use the buttons or Space to advance. Enter is reserved for the reader.
6. Press **F** for full screen. Press **S** or hold the center for two seconds to adjust setup. Losing focus during play pauses the round. Restart that question with the scores intact. After round five, choose **Final score**, then **New match** for a new pair.

Edit the rehearsal questions and answers in `Magnet_Moments_NFC/game.js`. Use `?event` in a browser or launch `R20C_Station.exe --event` for the event drafts. If you reorder or change the tiles, check and reassign each saved sticker before playing.

## Magnet Moments with cameras

1. Print **Shape magnets.pdf** on matte stock, single-sided at 100%. Give pages 1–2 to Player 1 and 3–4 to Player 2. Cut around the 12 navy tiles for each player and attach magnetic backing. Keep the printed colours and proportions. These magnets work without codes.
2. Place white boards to the left and right of the display. Reserve a horizontal row at least 45 cm wide. Keep tiles upright and at least 1 cm apart. Keep spare magnets outside the guide. Avoid glare. Position each camera square to the board. Match camera models, framing and lighting for fair timing.
3. Connect two independent cameras to the same computer. Open `https://your-username.github.io/event/Magnet_Moments/` in Chrome or Edge. Choose **Set up cameras** on the first visit. For a rehearsal without hardware choose **Try demo**, press **Start round**, then tap the left or right side or press **1** or **2** to simulate the winner. Demo input is disabled in camera mode.
4. Choose **Find cameras**, allow camera access, assign different devices to the two players, and choose **Preview both**. Adjust each guide and rotate the image if needed. Move a tile on one side at a time to verify which player responds. Test all tiles and the four-letter sequence from left to right. Check that the previews read the same order the players see. Frames are processed in the browser.
5. Hold a recognizable tile still on each board until both show **Tested**. After adjusting a guide, test that side again. Select **Use cameras** to save the devices, guide sizes and positions, rotation and reader in this browser. Closing setup with × or Escape discards unsaved adjustments. The same page tries to reconnect automatically on subsequent visits. Keep using the same URL and browser profile.
6. Remove all tiles and press **Start round**. Alternatively select **Start when clear** to start as soon as both guides have been empty for 450 ms. You can cancel this automatic start. If the screen still asks you to clear a board, choose **Check cameras** and move or resize that guide to exclude spare tiles and dark objects. The display shows only the question during play. Use one tile per answer for rounds 1–4. In round 5, place four separate letters from left to right. Players can correct wrong answers. Keep hands away from the artwork once mounted.
7. The game compares fresh images from both cameras together. A correct answer must stay in place for at least 140 ms across at least three samples. The first qualifying placement earns one point. Both correct in the same initial sample means a replay with no point. Times reflect what the cameras see, including camera latency. The reader cannot tell a stationary tile held by hand from one attached to the board.
8. The winner stays on screen. Select **Next round**, clear both boards and press **Start round**. Space or Enter activates the current round button. Select **New match** after the final score, or reload to reset early.
9. Press **F** for full screen. Press **S** or hold the center for two seconds to reopen setup. This pauses an active round so it can be restarted. To force setup on page load, add `?setup`. During startup choose **Set up cameras** to interrupt an automatic reconnect. Use **Cancel** to stop a stalled preview. If a feed fails during play, restore the connection and choose **Reconnect cameras** to keep the current round and scores. If a device changed, use **Find cameras** and preview the new pair.

The default questions are editable rehearsal placeholders in `Magnet_Moments/game.js`. Change each `prompt` and its ordered `answer` tile IDs together. The placeholder answers are **6 weeks**, **Yes**, **No**, **A clinician**, and **A C W Y**. The earlier event draft remains available at `?event`.

**Shape detection** is the default. The browser locates navy tiles and runs a small neural classifier on the artwork of each tile. Green boxes show detected tiles during setup. Orange means the tile needs checking. If a tile is missing or misidentified, zoom the guide, straighten the camera and check the lighting. The model was trained on simulated views of the supplied designs. Different artwork may require retraining. Check all twelve answers on each mounted camera before the event.

For the previous **Magnet sets.pdf** with square codes, switch Recognition to **Original coded magnets**. This option uses [js-aruco2](https://github.com/damianofalcioni/js-aruco2). Keep the codes and their white borders visible. Use the same set for both players.

The questions and tile order are in Magnet_Moments/game.js. For training after artwork changes, run `node qa/artwork.cjs` and then `python qa/train_shapes.py` from the project root with Playwright, Chrome, NumPy, OpenCV and PyTorch available. Run `node qa/check.cjs`, `node qa/pages.cjs` with Poppler, `node qa/boards.cjs`, `node qa/boards.cjs --codes` and `node --test qa/race.test.cjs` for local checks. The station needs only a browser.

## Content and hardware review

The 27 travel questions are draft event copy. The optional board questions at `?event` are drafts with EU wording in round one. Have the medical team check both games against the approved Egyptian label and event materials before release. The EU reference does not establish Egyptian approval. Rehearse with the installed cameras, printed magnets, completed map and intended phones.

- [EMA product information for MenQuadfi](https://www.ema.europa.eu/en/documents/product-information/menquadfi-epar-product-information_en.pdf) covers EU indications, study populations and antibody persistence.
- [CDC pre-travel guidance](https://wwwnc.cdc.gov/travel/page/before-travel) informs the travel prompts.
- [NXP NTAG213 specifications](https://www.nxp.com/products/NTAG213_215_216), [Chrome Web NFC](https://developer.chrome.com/docs/capabilities/nfc) and [Apple background tag reading](https://developer.apple.com/documentation/CoreNFC/adding-support-for-background-tag-reading) describe tag storage and phone behaviour.


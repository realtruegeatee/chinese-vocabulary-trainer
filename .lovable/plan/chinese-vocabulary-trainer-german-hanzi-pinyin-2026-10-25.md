# Chinese Vocabulary Trainer (German ↔ Hanzi / Pinyin)

## What you get
1. **Upload**: Upload a PDF or a photo of your vocab list. AI reads it and pulls out each entry as **Hanzi + Pinyin + German**. You check the list, fix mistakes, and save it as a deck (for example "Lektion 3").
2. **Four practice modes** for each deck:
   - **German → draw the character**: you write the Hanzi with your finger or a pen on a drawing pad.
   - **German → pinyin**: you write the pinyin by hand on the pad, or type it with tone marks (ā á ǎ à) using an on-screen tone helper.
   - **Character → German** (reverse): you see the Hanzi and type the German meaning.
   - **Pinyin → German** (reverse): you see the pinyin and type the German meaning.
3. **Checking answers**: AI checks drawn characters and handwritten pinyin and says if they are right, almost right (like a wrong tone or a missing stroke), or wrong. Then it shows the correct answer. Typed answers are compared directly, with some tolerance for small typing differences.
4. **Progress**: You get a score after each session. Words you got wrong come back more often. Each deck shows how many words you know.
5. **Accounts**: You sign in with email so your decks and progress are saved on any device.

## Design
- Built for phones first, with a large drawing pad.
- Calm "ink and paper" look: off-white paper background, ink-black text, cinnabar-red accents, and a serif Chinese font for the characters.
- All app text is in German.

## Pages
- Login
- My decks (list and upload button)
- Upload and review the extracted words
- Deck detail (word list, choose a mode)
- Practice session, then results

## Technical details
- Lovable Cloud: auth, tables `decks`, `cards` (hanzi, pinyin, german), `card_progress` (per user, per mode, with a simple spaced-repetition weight), all with RLS. Uploaded files are stored in a private bucket.
- PDF pages are converted to images in the browser (pdf.js), then sent to a server function that uses Lovable AI Gateway (Gemini vision) and returns structured JSON.
- Drawing pad: an HTML canvas with pointer events. The PNG is sent to a server function that uses AI vision to grade it against the expected answer and returns a verdict plus feedback.
- Pinyin is compared after normalizing tone marks and tone numbers. German answers are compared case-insensitively and allow several valid meanings.

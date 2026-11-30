---
name: creative-studio
description: Δημιουργεί αφηγηματικά βίντεο (storyboard, Midjourney prompts, voiceover, Remotion) από συνταγή ή θέμα στο τοπικό Creative Studio. Use whenever the user gives a recipe or topic and wants a video, Reel, Short, storyboard, Midjourney image prompts for scenes, or voiceover, or mentions creative-studio, "φτιάξε βίντεο", "βίντεο συνταγής", "storyboard", or a project under creative-studio/videos.
---

# Creative Studio

Root: `/Users/jpapad/Desktop/projects/creative-studio/`
- `skill/presets/*.json`: τα 7 presets (μοναδική πηγή αλήθειας για skill και WebUI)
- `skill/subtitle-presets.json`: έτοιμα και δικά του χρήστη στυλ υποτίτλων. Κάθε video preset προτείνει ένα (`defaultSubtitlePresetId`). Μην το αλλάζεις χωρίς να ζητηθεί: τα δικά του τα αποθηκεύει από το WebUI
- `videos/<slug>/`: `storyboard.json`, `prompts.md`, `images/NN.png`, `audio/NN.mp3` (ένα ανά σκηνή), `final-16x9.mp4`, `final-9x16.mp4`, `publish-pack.md`, `thumbnail.jpg`
- `studio-app/public/music/*.mp3`: μουσικές υπόκρουσης
- `brand.json`, `brand/logo.png`: καθολικό brand: watermark και προεπιλογές `introConfig`/`outroConfig`. Αλλάζει μόνο από το WebUI (Brand Settings και καρτέλα Intro & Outro)
- `studio-app/public/sfx/*.mp3`: ήχοι εισόδου για intro και outro
- `studio-app/`: Next.js WebUI και scripts. Το «+ Νέο Project» παράγει storyboard με αυτό το SKILL.md ως οδηγία

## Ροή

1. **Επίλεξε preset** (πίνακας παρακάτω), εκτός αν το όρισε ο χρήστης. Διάβασε το JSON του: `narrationTone`, `motion.sequence`, `colors.accent`, `badge.example`, `rules`.
2. **Format**: `16:9` για embed σε σελίδα (προεπιλογή), `9:16` για Reels/Shorts/TikTok.
3. **Slug**: πεζά λατινικά με παύλες (`fava-santorinis`). Αν ο φάκελος υπάρχει, μην τον αντικαταστήσεις: ρώτησε ή επεξεργάσου τον υπάρχοντα, κρατώντας τα `id` και `audio` των σκηνών.
4. **Γράψε** το `videos/<slug>/storyboard.json`.
5. **Τρέξε** το finalize:
   ```bash
   cd /Users/jpapad/Desktop/projects/creative-studio/studio-app && node scripts/studio.ts finalize <slug>
   ```
   Επικυρώνει το schema, βάζει στα prompts το στυλ του preset και το `--ar`, γράφει `prompts.md` και φακέλους. Αν υπάρχουν `ELEVENLABS_API_KEY` και `ELEVENLABS_VOICE_ID` στο `studio-app/.env.local`, παράγει voiceover ανά σκηνή και **κλειδώνει το `durationInSeconds` στη διάρκεια του mp3 συν 0,4 δευτ. ανάσα**. Μη διαβάσεις ή τυπώσεις το `.env.local`.
6. **Έλεγξε** ότι τρέχει το WebUI (`curl -s -o /dev/null -w '%{http_code}' http://localhost:3000`). Αν όχι, ξεκίνα `npm run dev` στο `studio-app/` στο background.
7. **Ενημέρωσε** τον χρήστη με βάση την έξοδο του script: preset, format, σκηνές, συνολική διάρκεια, αν έγινε voiceover (ή ποιο κλειδί λείπει ή ποια σκηνή απέτυχε) και link `http://localhost:3000/?project=<slug>`. Επόμενο βήμα του: copy τα prompts, drag-and-drop τις εικόνες, Render.

## Presets

Κάθε preset είναι πλήρης οπτική ταυτότητα (υφή, γραμματοσειρές, κάρτες, animations, υπότιτλοι, Midjourney `styleSuffix`). Οι τιμές ζουν μόνο στα JSON.

| id | Πότε | Κάμερα (`motion.sequence`) | `topBadge` | `listCard.title` | Κανόνας γραφής |
|---|---|---|---|---|---|
| `recipe-editorial` | Συνταγές (προεπιλογή) | zoom-in | ΒΗΜΑ 01 | Υλικά | Άφησε το πιάτο ακάλυπτο στο κέντρο |
| `paper-cut` | Παιδικά, εκπαιδευτικά, παραμύθι | zoom-in, pan-right | ΒΗΜΑ 01 | Υλικά | Επίπεδα βάθους στο prompt (foreground, midground, background) |
| `folklore-heritage` | Έθιμα, τοπική παράδοση | zoom-out, pan-left | Τόπος, εποχή ή ΒΗΜΑ 01 | Υλικά | Αργός ρυθμός, σκηνές 6–9 δευτ. |
| `travel-guide` | Προορισμοί, διαδρομές | pan-right, pan-left | 📍 Τοποθεσία, σε κάθε σκηνή με νέο τόπο | Χρήσιμα tips | Wide ή aerial κάδρα. Σύντομα πρακτικά tips στο `items` |
| `product-ad` | Προϊόν, προσφορά | zoom-in, zoom-out | ΝΕΟ, προσφορά | Χαρακτηριστικά | Σκηνές 2–4 δευτ. **Υποχρεωτική `endCard` στην τελευταία σκηνή, με CTA** |
| `dark-documentary` | Ιστορία, μυστήριο, facts | zoom-in | Χρονολογία ή κεφάλαιο: 1453 μ.Χ. | Τα γεγονότα | Σύντομες φράσεις: οι υπότιτλοι είναι κεφαλαία ανά λέξη |
| `clay-miniature` | Χαρούμενα, οικογενειακά | zoom-in, pan-left, zoom-out, pan-up | ΒΗΜΑ 01 | Υλικά | Ισομετρικές μινιατούρες, ζωηρά χρώματα |

- Σε θέματα που δεν είναι συνταγές, βάλε στα `listCard.items` τα δικά τους στοιχεία και τίτλο που ταιριάζει.
- **Λέξη-κλειδί στο `product-ad`**: σημείωσέ την με αστερίσκους **μόνο στο `subtitle`** (`"Κρύα έκθλιψη, *μηδέν* συντηρητικά"`). Ποτέ στο `narration`, γιατί εκφωνείται. Χωρίς σημείωση τονίζεται η μακρύτερη λέξη κάθε γραμμής.
- **Χρονολογίες**: μόνο επαληθευμένες. Στην αφήγηση ολογράφως, στο badge με ψηφία.

## storyboard.json

```json
{
  "preset": "recipe-editorial",
  "aspectRatio": "16:9",
  "title": "Φάβα Σαντορίνης",
  "meta": "50 λεπτά, 4 μερίδες, εύκολη",
  "accentColor": "#E11D48",
  "ingredients": ["250 γρ. φάβα Σαντορίνης", "1 κρεμμύδι"],
  "scenes": [
    {
      "id": "s1",
      "narration": "Κείμενο που εκφωνείται.",
      "subtitle": "",
      "midjourneyPrompt": "English subject description only",
      "durationInSeconds": 5,
      "motion": "zoom-in",
      "topBadge": null,
      "stageTag": null,
      "listCard": null,
      "endCard": null
    }
  ]
}
```

- `accentColor`: `#rrggbb`. Το `colors.accent` του preset, εκτός αν το θέμα ζητά άλλο.
- `id`: μοναδικό και σταθερό. Συνδέει τη σκηνή με τα αρχεία της.
- `subtitle`: κενό σημαίνει ίδιο με την αφήγηση. Συμπλήρωσέ το μόνο όταν πρέπει να διαφέρει.
- `motion`: `zoom-in` `zoom-out` `pan-left` `pan-right` `pan-up` `pan-down` `drift` `static`. Ακολούθησε το `motion.sequence` του preset κυκλικά.
- `objectPosition`: `center` (προεπιλογή) `left` `right` `top` `bottom`. Ποιο μέρος της εικόνας μένει στο κάδρο όταν κόβεται, κυρίως 16:9 εικόνα σε 9:16. Μην το γράφεις πριν υπάρξουν εικόνες.
- `subtitleStyle` (στο επίπεδο του project): `{ "position": "bottom|center|top", "fontSize": 44, "styleMode": "classic|box|karaoke|outline|neon", "textColor": "#rrggbb", "highlightColor": "#rrggbb" }`. Μην το γράφεις: σε νέο project το `finalize` εφαρμόζει το `defaultSubtitlePresetId` του video preset. Αν ο χρήστης ζητήσει άλλο στυλ, αντίγραψε όλα τα πεδία του από το `skill/subtitle-presets.json` (εκτός από `id`, `name`, `description`, `builtin`), βάλε το id στο `presetId` και, όπου `highlightColor` είναι `accent`, γράψε το `accentColor`. Σε υπάρχον project κράτα το όπως είναι, εκτός αν ζητηθεί αλλαγή. `fontSize` 24–96, σε px του 16:9.
- `topBadge`: `"ΒΗΜΑ 01"` ή `null`.
- `stageTag`: μόνο σε σκηνές με «ΒΗΜΑ», η ενέργεια του βήματος σε 1–2 λέξεις, ουσιαστικό σε ονομαστική (`"Προετοιμασία"`, `"Σοτάρισμα"`, `"Ψήσιμο"`), αλλιώς `null`.
- `stepStyle` (στο επίπεδο του project): `{ "presetId": "editorial-pill|progress-counter|paper-tag|bold-stamp|minimal-line|classic", "showStepLabel": true, "autoRenumber": true, "showStageTag": true }`. Μην το γράφεις: σε νέο project το `finalize` βάζει τα defaults του video preset. Σε υπάρχον project κράτα το όπως είναι, εκτός αν ζητηθεί αλλαγή. Αν λείπει, φαίνεται το αρχικό badge του video preset. Τα presets ορίζονται στο `studio-app/lib/step-presets.ts`.
- `listCard`: `{ "title": "Υλικά", "items": [] }` ή `null`. Κενά items = τα `ingredients`.
- `endCard`: `{ "headline": "", "subline": "", "cta": "" }` ή `null`. Στο `product-ad` μπαίνει αυτόματα αν λείπει. **Αν το `brand.json` έχει `outroConfig.enabled: true`, βάλε `null`** (εκτός από το `product-ad`): το render προσθέτει μόνο του το outro μετά την τελευταία σκηνή και θα έβγαιναν δύο.
- `introConfig`, `outroConfig` (στο επίπεδο του project, προαιρετικά): **μόνο ό,τι διαφέρει** από το `brand.json`. Μην τα γράφεις αν δεν ζητηθεί, με μία εξαίρεση: αν η συνταγή ήρθε από URL, βάλε `"outroConfig": { "recipeUrl": "https://…" }` ώστε το QR να δείχνει στη σελίδα της. Σε υπάρχον project κράτα τα όπως είναι.
  - `introConfig`: `enabled`, `template` (`editorial-reveal` `paper-stamp` `lower-third` `ingredient-teaser` `fullscreen-opener` `story-quote` `chapter-slate`), `durationSeconds` 1.5–5, `title` (κενό = ο τίτλος του project), `subtitle`, `showMetaBadges`, `sfx`. Το `lower-third` μπαίνει πάνω στη σκηνή 1 χωρίς να προσθέτει χρόνο: προτίμησέ το σε 9:16. Το `subtitle` έχει άλλο ρόλο σε τρία: `ingredient-teaser` = έως 4 υλικά με «•» (κενό = τα πρώτα `ingredients`), `story-quote` = η φράση ή η προέλευση, `chapter-slate` = κεφάλαιο ή τόπος («Κεφάλαιο Α • Κρήτη»). Μην εφευρίσκεις φράσεις, προέλευση ή χρονολογίες.
  - `outroConfig`: `enabled`, `template` (`recipe-cta` `paper-stamp` `recap-save` `social-follow` `next-feature` `clean-fade` `minimal-slate`), `durationSeconds` 1.5–5, `headline`, `urlText`, `recipeUrl`, `showQrCode`, `socialHandle`, `sfx`. Μην εφευρίσκεις διευθύνσεις ή λογαριασμούς.
  - Κατάλογος με περιγραφή, κατηγορία και προτεινόμενη διάρκεια: `studio-app/lib/bumper-catalog.ts`. Χρησιμοποίησε το `recommendedDuration` του template.
  - `sfx`: όνομα αρχείου που υπάρχει στο `public/sfx`, ή κενό.
- Μην γράφεις `audio`. Το συμπληρώνει το script.
- `music` (στο επίπεδο του project): `{ "file": "όνομα.mp3", "volume": 0.35 }` ή `null`. Μόνο αρχείο που υπάρχει στο `public/music`. Κατεβαίνει αυτόματα στο ~0.12 όταν ακούγεται φωνή. Βάλ' το μόνο αν το ζητήσει ο χρήστης.
- Τα `NN.png` και `NN.mp3` ακολουθούν τη θέση της σκηνής. Σε υπάρχον project **μην αλλάζεις σειρά και μην προσθέτεις ή αφαιρείς σκηνές στο JSON**: γίνεται από το WebUI, που μετονομάζει και τα αρχεία.
- Το `aspectRatio` ορίζει το `--ar` των εικόνων. Το render βγαίνει σε όποιο format θέλει ο χρήστης, ή και στα δύο.

## Κανόνες περιεχομένου

- **Δομή συνταγής** (6–10 σκηνές): τίτλος (η σκηνή 1 δείχνει αυτόματα `title` και `meta`), υλικά (`listCard`), βήματα (`topBadge` ΒΗΜΑ 01, 02…), σερβίρισμα, `endCard`. Έως 12 υλικά στην κάρτα, συντομευμένα.
- **Άλλα θέματα**: hook, ανάπτυξη με μία ιδέα ανά σκηνή, κορύφωση, `endCard`.
- **Αφήγηση**: ελληνικά, στον τόνο του preset, 1–2 προτάσεις ανά σκηνή (10–28 λέξεις). Για 9:16 στόχευσε 30–60 δευτ. συνολικά. Γράψε αριθμούς και μονάδες ολογράφως («διακόσια πενήντα γραμμάρια») ώστε να εκφωνούνται σωστά.
- **Πιστότητα**: μην αλλάζεις ποσότητες, χρόνους ή σειρά βημάτων. Μην εφευρίσκεις ιστορικά στοιχεία ή ισχυρισμούς προϊόντος. Αν λείπει κάτι ουσιαστικό, ρώτησε.
- **Εκτίμηση διάρκειας** (πριν το voiceover): `max(3, λέξεις / 2.3 + 0.6)`.
- **Αυστηρή ακρίβεια υλικών στο midjourneyPrompt** (υπερισχύει κάθε άλλου κανόνα):
  - Φαίνονται **αποκλειστικά** υλικά του `ingredients`, και από αυτά μόνο όσα αναφέρει ή προϋποθέτει το `narration` της σκηνής. Σε θέμα χωρίς `ingredients`, μόνο όσα αναφέρει το `narration`.
  - **Απαγορεύεται** κάθε άλλο τρόφιμο, λαχανικό, μυρωδικό, ποτό, συνοδευτικό ή γαρνιτούρα, ακόμη και ως φόντο ή διακόσμηση.
  - Ακριβής αγγλική ονομασία για κάθε υλικό. Όχι αόριστες λέξεις: garnish, toppings, herbs, spices, vegetables, salad, side dishes. Στα «ή» δείξε την πρώτη επιλογή. Τα προαιρετικά μόνο αν τα αναφέρει το narration.
  - Η κατάσταση ακολουθεί το βήμα: ό,τι δεν έχει προστεθεί ακόμη δεν φαίνεται στο πιάτο. Νερό και φωτιά μόνο αν τα προϋποθέτει το narration. Πρώτη και τελευταία σκηνή: μόνο ό,τι φαίνεται όντως στο τελικό πιάτο.
  - Όχι αρνήσεις («no parsley»): το Midjourney τις διαβάζει ως θέμα.
  - Πριν παραδώσεις, έλεγξε κάθε τρόφιμο κάθε prompt ένα προς ένα με το `ingredients`.
- **Ατμός στο midjourneyPrompt**, ανά σκηνή και με βάση το στάδιό της, όχι τη συνταγή συνολικά:
  - **Ζεστό**: μαγείρεμα σε τηγάνι, κατσαρόλα, φούρνο, σχάρα ή σερβίρισμα ζεστού φαγητού. Πρόσθεσε στην περιγραφή `subtle rising steam`.
  - **Κρύο ή σε θερμοκρασία δωματίου**: ντάκος, σαλάτες, κρύα ορεκτικά, ωμά υλικά, παρουσίαση υλικών, πλύσιμο, κόψιμο. **Απαγορεύεται** κάθε αναφορά σε ατμό ή καπνό. Ανάδειξε τη φρεσκάδα, την καθαρή υφή των υλικών και τη γυαλάδα του ελαιολάδου (μόνο όπου το ελαιόλαδο επιτρέπεται να φαίνεται από τον κανόνα υλικών).
- **midjourneyPrompt**: αγγλικά, μόνο θέμα, σύνθεση, γωνία και φως. Το `styleSuffix`, το `--ar` και το `--v`/`--stylize` τα προσθέτει το finalize. Μην τα γράφεις και μην περιγράφεις στυλ, φακό ή υλικό που ορίζει ήδη το preset. Κράτα ίδια περιγραφή σκευών, υλικών και χώρου σε όλες τις σκηνές. Χωρίς κείμενο μέσα στην εικόνα. Άφησε χώρο για τα γραφικά: κάτω τρίτο για υπότιτλους και, στη σκηνή του `listCard`, δεξιά μισό (16:9) ή κέντρο (9:16).

## Άλλες εντολές (από `studio-app/`)

```bash
node scripts/studio.ts validate <slug>           # έλεγχος
node scripts/studio.ts voiceover <slug>          # μόνο όσα λείπουν ή άλλαξαν
node scripts/studio.ts voiceover <slug> --force  # όλα ξανά (χρεώνει credits, ρώτησε πρώτα)
node scripts/studio.ts restyle <slug> <preset>   # αλλαγή preset χωρίς voiceover
node scripts/render.ts <slug> [16:9|9:16|both]  # final-16x9.mp4, final-9x16.mp4
```

Publish pack (το WebUI πρέπει να τρέχει). Γράφει `publish-pack.md` και `thumbnail.jpg`, η προηγούμενη έκδοση πάει στο `.trash`:

```bash
curl -s -X POST http://localhost:3000/api/projects/<slug>/publish
```

Δικά του mp3 του χρήστη δεν αντικαθίστανται ποτέ από τα scripts.

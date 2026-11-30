# Creative Studio

Τοπική εφαρμογή που μετατρέπει μια συνταγή ή ένα θέμα σε αφηγηματικό βίντεο με ελληνικούς υπότιτλους, για web (16:9) και για Reels, Shorts και TikTok (9:16).

Το Claude γράφει το storyboard και τα prompts, εσύ φτιάχνεις τις εικόνες στο Midjourney, το ElevenLabs δίνει τη φωνή και το Remotion βγάζει το τελικό mp4. Όλα τα αρχεία μένουν στον υπολογιστή σου.

- [Τι κάνει](#τι-κάνει)
- [Απαιτήσεις](#απαιτήσεις)
- [Εγκατάσταση](#εγκατάσταση)
- [Ρυθμίσεις (.env.local)](#ρυθμίσεις-envlocal)
- [Το πρώτο σου βίντεο](#το-πρώτο-σου-βίντεο)
- [Video presets](#video-presets)
- [Υπότιτλοι](#υπότιτλοι)
- [Γραμμή εντολών](#γραμμή-εντολών)
- [Skill για το Claude Code](#skill-για-το-claude-code)
- [Δομή φακέλων](#δομή-φακέλων)
- [Μεταφορά σε άλλον υπολογιστή](#μεταφορά-σε-άλλον-υπολογιστή)
- [Αντιμετώπιση προβλημάτων](#αντιμετώπιση-προβλημάτων)
- [Ασφάλεια](#ασφάλεια)
- [Άδειες](#άδειες)

## Τι κάνει

- **Storyboard από κείμενο ή URL.** Επικόλλησε μια συνταγή ή δώσε τη διεύθυνσή της. Διαβάζει Recipe Schema (JSON-LD) και, αν δεν υπάρχει, το κείμενο του άρθρου.
- **Midjourney prompts πιστά στη συνταγή.** Κάθε prompt περιορίζεται στα υλικά της συνταγής και στην αφήγηση της σκηνής. Ατμός μπαίνει μόνο σε ζεστές σκηνές.
- **7 video presets** με δικό τους ύφος: χρώματα, γραμματοσειρές, κάρτες, μεταβάσεις, κίνηση κάμερας.
- **8 subtitle presets**, και όσα δικά σου αποθηκεύσεις, με live προεπισκόπηση.
- **Κάδρο και κίνηση ανά σκηνή**, ώστε το θέμα να μένει στο κέντρο και στο 9:16.
- **Φωνή** από ElevenLabs με χρονισμό ανά λέξη, ή δικό σου mp3.
- **Μουσική** που χαμηλώνει μόνη της όταν ακούγεται φωνή.
- **Brand:** watermark σε όλα τα βίντεο.
- **Step Style:** 5 στυλ για τα «ΒΗΜΑ 01», με stage tags (Σοτάρισμα, Ψήσιμο) και αυτόματη αρίθμηση.
- **Intro & Outro:** 7 templates για άνοιγμα και 7 για κλείσιμο, με φίλτρο ανά κατηγορία, με logo, QR code προς τη συνταγή, ήχους εισόδου και προεπιλογές στο Brand Kit.
- **Publish pack:** κείμενα για άρθρο, YouTube, Instagram και TikTok, μαζί με thumbnail.

## Απαιτήσεις

| Τι | Υποχρεωτικό | Για ποιο λόγο |
|---|---|---|
| [Node.js](https://nodejs.org) 24 ή νεότερο | Ναι | Εφαρμογή και scripts (εκτελούν απευθείας TypeScript) |
| [git](https://git-scm.com) | Ναι | Λήψη του κώδικα |
| Anthropic API key **ή** [Claude Code](https://claude.com/claude-code) συνδεδεμένο | Για τα κείμενα | Νέο project, Regenerate Prompt, Publish Pack |
| [ElevenLabs](https://elevenlabs.io): API key και voice ID | Προαιρετικό | Παραγωγή φωνής. Χωρίς αυτό ανεβάζεις δικά σου mp3 |
| Midjourney ή άλλη πηγή εικόνων | Προαιρετικό | Σκηνές χωρίς εικόνα παίρνουν χρώμα του preset |
| [ffmpeg](https://ffmpeg.org) | Προαιρετικό | Ακριβέστερη διάρκεια ήχου (μέσω `ffprobe`) |

Έχει αναπτυχθεί και δοκιμαστεί σε macOS (Apple Silicon). Για άλλα συστήματα δες τις [σημειώσεις](#windows-και-linux).

## Εγκατάσταση

### 1. Εργαλεία

Σε macOS με [Homebrew](https://brew.sh):

```bash
brew install git node ffmpeg
node -v   # v24 ή νεότερο
```

### 2. Κώδικας

```bash
git clone https://github.com/jpapad/Creative-Studio.git creative-studio
cd creative-studio/studio-app
npm ci
```

### 3. Κλειδιά

```bash
cp .env.example .env.local
```

Άνοιξε το `.env.local` και συμπλήρωσε όσα χρειάζεσαι ([αναλυτικά](#ρυθμίσεις-envlocal)).

### 4. Εκκίνηση

```bash
npm run dev
```

Άνοιξε το **http://localhost:3000**. Για να σταματήσει, `Ctrl+C` στο τερματικό.

Το πρώτο render κατεβάζει τον Chrome του Remotion, οπότε αργεί περισσότερο και θέλει σύνδεση.

## Ρυθμίσεις (.env.local)

| Μεταβλητή | Περιγραφή |
|---|---|
| `ELEVENLABS_API_KEY` | [Κλειδί ElevenLabs](https://elevenlabs.io/app/settings/api-keys) |
| `ELEVENLABS_VOICE_ID` | Η φωνή: ElevenLabs → Voices → Copy voice ID |
| `ELEVENLABS_MODEL_ID` | Προαιρετικό. Προεπιλογή `eleven_multilingual_v2` |
| `ANTHROPIC_API_KEY` | [Κλειδί Anthropic](https://platform.claude.com/settings/keys). Αν μείνει κενό, χρησιμοποιείται το τοπικό `claude` CLI |

Οι αλλαγές ισχύουν αμέσως, χωρίς επανεκκίνηση. Το αρχείο αγνοείται από το git.

> Η παραγωγή φωνής χρεώνει credits στο ElevenLabs. Οι κλήσεις στο Claude χρεώνονται στο API key σου ή μετρούν στη συνδρομή σου.

## Το πρώτο σου βίντεο

1. **+ Νέο Project.** Βάλε URL συνταγής και πάτησε «Φέρε Συνταγή», ή επικόλλησε κείμενο. Έλεγξε το κείμενο, διάλεξε preset και format και πάτησε «Δημιουργία project». Με το CLI παίρνει συνήθως 30–90 δευτερόλεπτα.
2. **Έλεγχος κειμένων.** Διάβασε αφηγήσεις και υλικά. Αν αλλάξεις μια αφήγηση, το «Regenerate Prompt» ξαναγράφει το prompt της σκηνής.
3. **Εικόνες.** Πάτησε «Copy» σε κάθε prompt, φτιάξε την εικόνα στο Midjourney και σύρε την στην κάρτα της σκηνής. Όλα τα prompts υπάρχουν και στο `prompts.md`.
4. **Φωνή.** «Generate All Missing Audio», ή «Ανέβασε mp3» ανά σκηνή. Η διάρκεια κλειδώνει στον ήχο συν 0,4 δευτερόλεπτα ανάσα.
5. **Κάδρο.** Δες το preview στο 9:16 και διόρθωσε «Εστίαση εικόνας» και «Κίνηση» όπου κόβεται το θέμα.
6. **Υπότιτλοι και μουσική** από τη δεξιά στήλη.
7. **Render.** «Render Active Format» ή «Render Both».
8. **Publish pack.** «Generate Publish Pack» για κείμενα και thumbnail. Διάβασέ τα πριν τα δημοσιεύσεις.

Οι αλλαγές σώζονται αυτόματα. Σκηνές και αρχεία που διαγράφεις μετακινούνται στο `.trash` του project.

**Δική σου μουσική:** βάλε mp3 στο `studio-app/public/music/`. Βεβαιώσου ότι έχεις δικαίωμα χρήσης.

**Βήματα:** στην καρτέλα «Step Style» διαλέγεις πώς φαίνονται τα «ΒΗΜΑ 01». Ποια σκηνή είναι βήμα ορίζεται με το «Βήμα εκτέλεσης» στην κάρτα της. Με ενεργή την αυτόματη αρίθμηση, τα νούμερα ακολουθούν τη σειρά των σκηνών.

**Intro και outro:** άνοιξε την καρτέλα «Intro & Outro» κάτω από το preview, φίλτραρε (Συνταγές, Social 9:16, Editorial/Doc), διάλεξε template και πάτησε Preview. Νέα templates δηλώνονται στο `studio-app/lib/bumper-catalog.ts`. Με «Αποθήκευση ως Default στο Brand Kit» οι επιλογές ισχύουν σε όσα projects δεν έχουν δικές τους. Αν το project δημιουργήθηκε από URL συνταγής, το QR code δείχνει ήδη σε αυτή. Δικοί σου ήχοι: mp3 έως 4 δευτ. στο `studio-app/public/sfx/`.

**Αν το Midjourney προσθέσει υλικό που δεν ζήτησες**, γράψε στο τέλος του prompt π.χ. `--no parsley`. Οι δικές σου σημαίες διατηρούνται και μετά το Regenerate Prompt.

## Video presets

| Preset | Κατάλληλο για | Προτεινόμενοι υπότιτλοι |
|---|---|---|
| Recipe Editorial | Συνταγές | Editorial Clean |
| Paper Cut | Παιδικά, εκπαιδευτικά, παραμύθι | Paper-Cut Tag |
| Folklore Heritage | Έθιμα, τοπική παράδοση | Heritage Cream |
| Travel Guide | Προορισμοί, διαδρομές | Cinema Box |
| Product Ad | Προϊόν, προσφορά (κλείνει πάντα με CTA) | Neon Glow |
| Dark Documentary | Ιστορία, μυστήριο | Viral Shorts Pop |
| Clay Miniature | Χαρούμενα, οικογενειακά | Soft Bubble |

Ορίζονται στο `skill/presets/*.json`. Αν αλλάξεις preset σε υπάρχον project, ό,τι έχεις ρυθμίσει με το χέρι διατηρείται.

## Υπότιτλοι

Στο panel «Υπότιτλοι» διαλέγεις ένα έτοιμο στυλ και το προσαρμόζεις: θέση, μέγεθος, γραμματοσειρά, χρώματα, φόντο, περίγραμμα, κίνηση. Με το «+ Αποθήκευση ως Preset» το στυλ σου γίνεται διαθέσιμο σε όλα τα projects (`skill/subtitle-presets.json`).

| Preset | Στυλ |
|---|---|
| Editorial Clean | Λευκό με απαλή σκιά |
| Viral Shorts Pop | Μεγάλα κεφαλαία, περίγραμμα, karaoke |
| Cinema Box | Λευκό σε ημιδιαφανές μαύρο πλαίσιο |
| Paper-Cut Tag | Σκούρο μελάνι σε χάρτινη ετικέτα |
| Neon Glow | Λάμψη στο χρώμα έμφασης |
| Heritage Cream | Κρεμ serif |
| Bold Outline | Έντονο λευκό με μαύρο περίγραμμα |
| Soft Bubble | Λευκή φούσκα, χρώμα στην ενεργή λέξη |

- Το μέγεθος μετριέται σε px του 16:9 και προσαρμόζεται στο 9:16.
- Σε σκηνές με κάρτα υλικών ή τέλους οι υπότιτλοι μένουν κάτω, για να μην την καλύπτουν.

## Γραμμή εντολών

Από τον φάκελο `studio-app/`. Το `<slug>` είναι το όνομα του φακέλου στο `videos/`.

```bash
npm run dev                                      # WebUI στο localhost:3000
npm run build && npm run start                   # production
npm run typecheck                                # έλεγχος τύπων

node scripts/studio.ts finalize <slug>           # επικύρωση, prompts.md, voiceover
node scripts/studio.ts validate <slug>           # μόνο έλεγχος
node scripts/studio.ts voiceover <slug>          # φωνή όπου λείπει ή άλλαξε το κείμενο
node scripts/studio.ts voiceover <slug> --force  # όλη η φωνή ξανά (χρεώνει credits)
node scripts/studio.ts restyle <slug> <preset>   # αλλαγή video preset
node scripts/render.ts <slug> [16:9|9:16|both]   # render χωρίς το WebUI
```

Τα δικά σου mp3 δεν αντικαθίστανται ποτέ από τα scripts. Με κλειδιά ElevenLabs στο `.env.local`, το `finalize` παράγει φωνή και χρεώνει credits.

## Skill για το Claude Code

Προαιρετικό. Με το skill ζητάς βίντεο απευθείας από το [Claude Code](https://claude.com/claude-code), π.χ. «φτιάξε βίντεο για αυτή τη συνταγή».

Από τον φάκελο `creative-studio/`:

```bash
mkdir -p ~/.claude/skills
ln -s "$PWD/skill" ~/.claude/skills/creative-studio
```

Το `skill/SKILL.md` περιέχει την απόλυτη διαδρομή του project. Αν το έβαλες αλλού, διόρθωσέ την (εντολή για macOS):

```bash
sed -i '' "s#/Users/jpapad/Desktop/projects/creative-studio#$PWD#g" skill/SKILL.md
```

Για να μη μπει αυτή η τοπική αλλαγή στα commits σου:

```bash
git update-index --skip-worktree skill/SKILL.md
```

Αν αργότερα το `git pull` διαμαρτυρηθεί για το αρχείο, ακύρωσέ το με `git update-index --no-skip-worktree skill/SKILL.md`, κάνε `git restore skill/SKILL.md`, μετά `git pull`, και ξανατρέξε τις δύο εντολές.

Το WebUI δεν χρειάζεται καμία από αυτές τις αλλαγές: βρίσκει μόνο του τον φάκελο.

## Δομή φακέλων

```text
creative-studio/
├── skill/
│   ├── SKILL.md                 οδηγίες συγγραφής, τις διαβάζει και το WebUI
│   ├── presets/*.json           video presets
│   └── subtitle-presets.json    στυλ υποτίτλων, έτοιμα και δικά σου
├── studio-app/
│   ├── app/                     σελίδα και API (Next.js)
│   ├── components/              editor
│   ├── lib/                     λογική, schema, αποθήκευση
│   ├── remotion/                σύνθεση του βίντεο
│   ├── scripts/                 γραμμή εντολών
│   ├── public/music/            μουσικές υπόκρουσης
│   └── public/sfx/              ήχοι εισόδου για intro και outro
├── videos/<slug>/               τα projects σου (εκτός git)
│   ├── storyboard.json
│   ├── prompts.md
│   ├── images/NN.png
│   ├── audio/NN.mp3
│   ├── final-16x9.mp4, final-9x16.mp4
│   └── publish-pack.md, thumbnail.jpg
├── brand.json                   watermark και προεπιλογές intro/outro (εκτός git)
└── brand/logo.png               (εκτός git)
```

Μην αλλάζεις σειρά σκηνών με το χέρι στο `storyboard.json`: τα `NN.png` και `NN.mp3` ακολουθούν τη θέση. Κάν' το από το WebUI, που μετονομάζει και τα αρχεία.

## Μεταφορά σε άλλον υπολογιστή

Το git περιέχει μόνο τον κώδικα και τα presets. **Δεν είναι backup των projects σου.**

1. Ακολούθησε την [εγκατάσταση](#εγκατάσταση) στον νέο υπολογιστή.
2. Αντέγραψε με AirDrop, USB ή δίσκο, στις ίδιες θέσεις:
   - `videos/`
   - `brand.json` και `brand/`, αν υπάρχουν
   - όσα δικά σου mp3 έχεις στο `studio-app/public/music/`, αν δεν τα έκανες commit
3. Συμπλήρωσε εκ νέου το `.env.local`. Μη στέλνεις κλειδιά με email ή chat.
4. Αν χρησιμοποιείς το skill, κάνε και τα βήματα της [ενότητάς του](#skill-για-το-claude-code).

Αν δουλεύεις και στους δύο, κάνε `git pull` πριν ξεκινήσεις και commit/push όταν τελειώσεις, ώστε να συγχρονίζονται κώδικας και subtitle presets. Τα projects δεν συγχρονίζονται: μην επεξεργάζεσαι το ίδιο και στους δύο.

**Ενημέρωση σε νεότερη έκδοση:**

```bash
git pull
cd studio-app && npm ci
```

## Αντιμετώπιση προβλημάτων

| Πρόβλημα | Λύση |
|---|---|
| `Port 3000 is in use` | Τρέχει ήδη. Βρες το με `lsof -iTCP:3000 -sTCP:LISTEN` και κλείσ' το με `kill <PID>` |
| «Βάλε ANTHROPIC_API_KEY…» | Συμπλήρωσε το κλειδί ή εγκατάστησε το `claude` και συνδέσου τρέχοντάς το μία φορά |
| Ανενεργό «Generate Audio» | Λείπει κλειδί ή voice ID του ElevenLabs, ή η σκηνή δεν έχει αφήγηση |
| «Η αφήγηση άλλαξε μετά την παραγωγή» | Πάτησε «Regenerate Audio» |
| `Unknown file extension ".ts"` ή συντακτικό σφάλμα σε script | Παλιό Node. Χρειάζεται 24 ή νεότερο |
| Το URL συνταγής δίνει 403 | Το site δεν επιτρέπει αυτόματη ανάγνωση. Επικόλλησε το κείμενο |
| «Δεν βρέθηκε κείμενο συνταγής» | Η σελίδα φορτώνει με JavaScript. Επικόλλησε το κείμενο |
| «Το storyboard.json άλλαξε στον δίσκο» | Το άλλαξε script ή άλλη καρτέλα. Διάλεξε ποια έκδοση κρατάς |
| «Λείπει η μουσική…» | Βάλε το mp3 στο `public/music/` ή διάλεξε άλλο |
| Περίεργα σφάλματα μετά από ενημέρωση | Κλείσε τον server, σβήσε το `studio-app/.next` και ξανά `npm run dev` |
| Προειδοποίηση `allow-scripts` στο `npm ci` | Αναμενόμενη, δεν εμποδίζει τη λειτουργία |

### Windows και Linux

Δεν έχει δοκιμαστεί. Γνωστά σημεία:

- **Windows:** ο εντοπισμός του `claude` CLI είναι γραμμένος για macOS και Linux. Χρησιμοποίησε `ANTHROPIC_API_KEY`, ή δοκίμασε WSL.
- **Linux:** η Georgia (τίτλοι του Recipe Editorial) συνήθως λείπει και τη θέση της παίρνει η Noto Serif Display. Ο Chrome του Remotion μπορεί να χρειάζεται [πρόσθετες βιβλιοθήκες](https://www.remotion.dev/docs/miscellaneous/linux-dependencies).

## Ασφάλεια

- Η εφαρμογή ακούει μόνο στο `127.0.0.1` και απορρίπτει αιτήματα από άλλα sites. Δεν έχει λογαριασμούς χρηστών: **μην την εκθέσεις στο internet**.
- Η εισαγωγή από URL δεν ανοίγει τοπικές ή ιδιωτικές διευθύνσεις και δηλώνεται ως κανονικός browser. Σεβάσου τους όρους και τα πνευματικά δικαιώματα του κάθε site.
- Κείμενα, storyboards και prompts στέλνονται στην Anthropic και οι αφηγήσεις στο ElevenLabs, μόνο όταν ζητάς παραγωγή.
- Μην κάνεις commit το `.env.local`. Αν διαρρεύσει κλειδί, ακύρωσέ το αμέσως από τον πάροχο.

## Άδειες

Το repository δεν έχει ακόμη άδεια χρήσης: ο κώδικας είναι ορατός, αλλά δεν παραχωρούνται δικαιώματα χρήσης ή αναδιανομής.

- Το [Remotion](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md) είναι δωρεάν για ιδιώτες και μικρές εταιρείες, και θέλει εταιρική άδεια για μεγαλύτερες.
- Για εικόνες και φωνή ισχύουν οι όροι του Midjourney και του ElevenLabs.
- Το `demo-ambient.mp3` παράγεται από το `scripts/sample-music.ts`.

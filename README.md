# Old Columbia Recovery

A class activity: it's the year 2500, and students restore corrupted journal files to work out where the
late-20th-century rise in CO₂ came from.

## Run it on your computer

You need Node.js (version 18 or newer) installed once.

```sh
npm install      # first time only
npm run dev      # opens a local copy at http://localhost:5173
```

The page reloads by itself whenever you save a file.

## Where things are

| What you want to change | File |
| --- | --- |
| Any words students see, dropdown options, answers, tolerances | `src/content.ts` |
| How answers are checked (number reading, either-order pairs, carry-forward) | `src/check.ts` |
| The look: colours, outlines, shadows, the dither | `src/styles.css` |
| The chain of files across the top bar | `src/trail.ts` |
| The screens, the archive, saving progress | `src/main.ts` |
| The figures | `public/figures/` |

`src/content.ts` is the one you'll edit most. Its comment at the top explains the format: `{{blank_id}}` drops a
blank into a sentence, and each entry's `blanks` says what that blank accepts.

## Check the answer key

```sh
npm run check
```

This plays every entry with the key's answers, plus the most likely student mistakes, and reports anything the
checker gets wrong. Run it after changing answers or tolerances.

## Publish to GitHub Pages

1. Make a new repository on GitHub and push this folder to it.
2. In the repository's **Settings → Pages**, set **Source** to **GitHub Actions**.
3. Every push to `main` now rebuilds and publishes the site (see `.github/workflows/deploy.yml`). The address is
   `https://<your-username>.github.io/<repository-name>/`.

## Notes

- Progress saves in the student's browser as they work, so closing the tab loses nothing. **Start over** (bottom
  right) erases it.
- Students on the same computer and browser share saved progress.

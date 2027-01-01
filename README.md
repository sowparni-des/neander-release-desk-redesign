# Release Desk, redesigned

Release Desk is a small app where a product team reviews proposed releases. This is my redesign for the Neander design engineering assignment.

**Live app:** https://neander-release-desk-redesign.vercel.app

| Release list | Release detail |
|---|---|
| ![Release list on desktop](docs/screenshots/desktop-list.png) | ![Release detail on desktop](docs/screenshots/desktop-detail.png) |

| List on mobile | Detail on mobile | After approving |
|---|---|---|
| ![Release list on mobile](docs/screenshots/mobile-list.png) | ![Release detail on mobile](docs/screenshots/mobile-detail.png) | ![The result after approving a release](docs/screenshots/desktop-approved.png) |

## What made it hard to use

I used the original app as a reviewer before changing anything. These bothered me most:

- **There was no clear hierarchy**, so scanning was hard. Everything had a similar size and weight.
- **The preview looked clickable.** It had a button that did nothing and looked like part of the page.
- **Releases only came in date order.** That didn't help me see what needed my review.
- **Asking a question meant requesting changes.** I wanted to ask "why 4pm?" and the only way to say it changed the release's status.
- **The app kept me guessing after a decision.** Approve and Request changes stayed on screen, even on releases that were already approved, and there was no way to take a decision back.

Going through the app with Claude also turned up a few I hadn't noticed: the feedback sat below the decision form, the count cards looked clickable but weren't, and refreshing cleared the search and filter.

## What I changed and why

**Finding what to review**
- Releases are grouped by status, with pending ones first and the highest priority at the top. You can still sort by review date.
- The count cards and the status dropdown became one row of filters.
- Each row reads straight across in labelled columns, and the whole row opens the release.
- I removed the left sidebar, because Releases was its only section. That gives the list more room.

**Understanding a release**
- The page follows the order you need it in: context, preview, discussion, decision.
- The preview is framed like a screenshot and labelled "Preview only".

**Discussing it**
- Comments are separate from decisions, so a question never changes the status.
- You can edit or delete your own comments. Decisions stay on record.

**Deciding**
- Approving takes one click. Requesting changes asks what needs to change.
- The buttons are then replaced by what happened, with Undo and the next release to review.
- Undo is for mistakes, so it needs no reason. Once you leave the page, withdrawing an approval does need one, so the team knows it wasn't an accident.
- On mobile, the decision stays within reach at the bottom of the screen.

The part I'm happiest with is how comments and decisions now work. Approve, Request changes, Undo and Change decision each tell you exactly what has happened.

**Visual design**
- I kept the purple, but solid purple now only marks things you can act on.
- Type, spacing and colour do the work that boxes and borders did before.

## Assumptions

- **Drafts can't be approved**, because they aren't ready for review. You can still comment on them.
- **Any teammate can review, and one approval is enough.** The sample data doesn't say who approved what.

## What I'd do next

- Tag people in comments, with notifications so that a tag actually reaches them
- Resolve comments, and filter by resolved and unresolved
- Link to a working prototype from each release
- Add reviewer roles, so it's clear who can approve
- Bring the left sidebar back if the app gets more sections alongside Releases

## AI tools and references

I used **Claude** for the whole assignment. Claude helped me audit the app, wrote the code, ran the tests and helped me edit this README. I tested each version, decided what to change and directed the design.

I didn't take every suggestion. Claude suggested that drafts should be approvable and added a "Start review" button, and I overruled both. Separating comments from change requests came from my own testing. I also kept pushing on the design when Claude suggested wrapping up, because the remaining fixes were small and worth making.

- **Visual references:** five dashboard concepts (PeopleGraph, Taskify, Drivery and two others), for type, spacing, hierarchy and colour
- **Font:** [Plus Jakarta Sans](https://fontsource.org/fonts/plus-jakarta-sans), under the Open Font License
- **Time spent:** about three hours

## Run it locally

You need Node.js 22.12 or newer.

```sh
git clone https://github.com/sowparni-des/neander-release-desk-redesign.git
cd neander-release-desk-redesign
npm ci
npm run dev
```

Open the address it prints. To check the production build, run `npm run build` and then `npm run preview`.

Your decisions and comments are saved only in your browser. **Reset demo data**, at the bottom of the page, restores the original sample data.

The app uses React, TypeScript and Vite. It started from Neander's [starter project](https://github.com/neanderhq/neander-design-engineering-assignment), and the sample releases are unchanged.

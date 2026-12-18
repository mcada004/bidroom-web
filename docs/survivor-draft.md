# Survivor 51 draft

Public route: `/survivor`. Isolated Firestore document: `survivorDrafts/survivor-51-2026`.

The organizer can set a limit of 1–5 teams before starting. The default is four. Guests join using a name with Firebase anonymous authentication, which persists ownership in their browser. The organizer can move joined teams, then press “Go to draft” to shuffle or keep the displayed order. Starting locks in the teams currently present and uses that count, even if fewer joined than the saved limit. Thus a two-person test snakes through all 20 contestants with ten picks apiece. Three teams receive 7, 7, and 6 picks; four receive five each, five receive four each. Guests cannot join after the draft starts. Reset before the real draft; the warning explains that teams and picks are cleared. Shared state uses Firestore transactions and live snapshots.

The separate public summary at `/survivor/summary` shows each team's roster and all remaining castaways, updated from the same Firestore room. The board links to it and remains the place to join and make picks. Firestore rules enforce the count, unique names and owners, organizer-only configuration/order/start/reset, valid castaways, turn order, and append-only picks. There is no round-one video feature.

Scoring is stored separately at `survivorScores/survivor-51-2026`, read-only for the public, organizer-writeable after validated source retrieval, and available to the scheduled server service account when configured. Departures of the 20 draftable castaways (vote-outs, quits, medical evacuations, and withdrawals) receive 1, 2, ... points in the order they leave (Aaliyah was eliminated before the draft and is excluded). A juror adds 5, final tribal adds another 10, and the winner another 20. At the final, the three finalists receive base survival placements 18, 19, and 20 before bonuses. Bonuses are additive. Resetting a test draft does not erase season results.

Automatic scores are released Sundays at 9 a.m. America/Los_Angeles. Both views subscribe to Firestore for organizer updates and read the Sunday edition, including on reload or return to an open tab. The public feed resolves the historical revision of the season table at or before the most recent release cutoff. It caches that immutable edition by cutoff and never substitutes the live page. The initial fallback is the last confirmed organizer-published snapshot from before the release policy changed. Older or inconsistent responses cannot roll back an already published result.

Two Sunday UTC cron slots cover the Pacific daylight and standard time offsets. Only the slot in the local 9 a.m. hour warms that edition and optionally backs it up to Firestore with authenticated service credentials. If the scheduled job is delayed or no service account is available, a later read still resolves the same Sunday edition, never later edits. The unrelated rides cron is unchanged. Only the authenticated organizer POST behind “Please update scoring” reads the current season page on demand; the organizer transaction publishes the verified result for all viewers. A later automatic release cannot remove already awarded points.

Cast facts and photos checked September 29, 2026 against https://parade.com/tv/survivor-51-cast-2026. Aaliyah Puglia is excluded. Photos: Robert Voets/CBS, served by Parade. This is a fixed draft snapshot, not an automatic elimination feed.

Shared contestant-table cells (for example, “9th & 10th voted out” spanning two rows) apply to every castaway in the shared group. Each player receives the next departure-order score in the source table's order, plus the applicable bonus. The shared vote numbers must be consecutive and match the number of spanned rows; malformed or conflicting groups still fail without changing scores. A later “Withdrew from jury” label preserves the bonus already earned by reaching the jury. The November 11 double elimination and Brady's changed jury label are covered by a reduced source-table regression fixture.

The final vote can have one shared “Co-runners-up” placement spanning two rows, with a separate day cell spanning all three finalists. As with other shared finishes, the two rows take consecutive fantasy base points (18 and 19) in source order. This is a fantasy scoring convention, not a difference in jury votes. The winner gets base 20. All three receive the jury and final tribal bonuses; only the winner receives the winner bonus. The importer requires 17 prior departures, three distinct finalists and one winner before publishing any final placements. Refreshing cannot change previously awarded placements.

## Maximum team totals

Both `/survivor` and `/survivor/summary` show three team-level ceilings using the saved scores and live draft rosters. Actual earned points stay fixed; only players not listed as departed or finalized receive projected points. Each remaining player takes a distinct best finish. The jury-only scenario starts at fourth, final tribal without a winner starts at second, and the winner scenario starts at first. Remaining non-finalists are assumed to make the jury. First through fifth are worth 55, 34, 33, 22, and 21 points under the existing additive rules, so three players left can add at most 122, four can add 144, and one can add 55. These are alternative outcomes, not cumulative columns or predictions.

A scenario displays a dash if there are not enough unoccupied finishing places left. With no remaining players, every column shows the earned final score. An expandable breakdown lists remaining castaways and each scenario's arithmetic without predicting which named player takes which place. Loading/errors and the saved result timestamp are shown so unreceived data is not presented as a current projection. This feature only reads existing data; no database schema, permission or scoring-sync changes are needed.

## Release prerequisite for draft-rule changes

Publish the updated `/survivorDrafts/{draftId}` rule in Firebase project `bidroom-web` before merging the website changes. Compare live rules first and preserve unrelated differences. GitHub/Vercel publication does not deploy Firestore rules.

Checks: `node --test src/lib/survivor/draft.test.mts`, `npx tsc --noEmit`, and `npm run build` with normal public Firebase configuration.

Database tests: `npx firebase-tools@14.27.0 emulators:exec --project demo-survivor --config firebase.rules-test.json --only firestore 'node scripts/test-survivor-rules.mjs && node scripts/test-fantasy-room-rules.mjs'`.

The emulator tests cover simultaneous submissions, all 20 turns, invalid/out-of-turn/duplicate picks, early start with the present teams, team caps, duplicate names, organizer-only shuffle/start/reset and rejoin, public read-only scoring access, and existing fantasy rules regression.

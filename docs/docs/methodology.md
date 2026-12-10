# Methodology

U.S. Election Deepfakes Tracker: <https://salwa-naveed.github.io/deepfake_election/>

This file explains where the data came from, how records were merged and labeled, and what the numbers can and cannot show. The same points appear on the site's About page.

## Scope

- United States only.
- Incidents: 2020 to 2024.
- Legislation: actions through December 31, 2024. The map and state pages also show two older laws (California and Texas, 2019).
- The sources are updated into 2026. Outcomes here use only actions dated 2024 or earlier, so a law enacted in 2025 is not shown as enacted. Bills with no action by 2024 are excluded.

## Sources

| Data | Source | Records |
|---|---|---|
| Incidents | WIRED AI Elections Project, "Election Deepfakes Dataset" (2024 elections) | 23 U.S. records |
| Incidents | Compiled by hand from news reports and fact-checks, each linked to its source | 17 cases |
| Legislation | [Public Citizen, Tracker: Legislation on Deepfakes in Elections](https://www.citizen.org/article/tracker-legislation-on-deepfakes-in-elections/) | Main bill list |
| Legislation | [NCSL, Artificial Intelligence in Elections and Campaigns](https://www.ncsl.org/elections-and-campaigns/artificial-intelligence-ai-in-elections-and-campaigns) | Statute table (type, penalties) |
| Legislation | [LegiScan](https://legiscan.com/) | Official titles and summaries; 27 added bills the other two sources missed (2020 to 2024, chosen by hand from keyword searches) |

The legislation file holds 152 records. 27 were excluded (see below), leaving 125 in the counts.

## How records were built

1. **Merging.** A bill listed by both Public Citizen and NCSL is merged into one record, matched on state and bill number. Public Citizen's status text takes priority.
2. **Outcomes.** Each bill's outcome is derived from its status text: Enacted, Vetoed, Failed, Passed (including bills folded into a passed bill), or Pending. A bill added from LegiScan counts as Enacted or Vetoed if LegiScan says so, and otherwise as Failed, because every session in scope had ended by the end of 2024.
3. **Excluded records.** 27 bills listed by Public Citizen were removed from every count because their official LegiScan title has nothing to do with election deepfakes. Most are bills introduced in late 2024 for the 2025 session, so the source may have linked the wrong bill. Their rows stay in `data/data.js` with a `review` note. Check them against the source before adding any back.
4. **Framework labels for bills.** Each bill gets an option label from keywords in its official title and summary: B Disclosure, C Prohibition, B + C, or D Study or other. Bills whose title and summary mention neither, or that LegiScan could not match, are Unlabeled. Statutes use NCSL's type (Disclosure or Prohibition).
5. **Framework labels for incidents.** Each incident is labeled Deceptive, Disclosed or Unclear from its deceptive-intent code.

## Coding "deceptive intent"

"Deceptive intent" records whether the person or group who made or shared the media meant to make viewers believe something false. It is about the creator's apparent intent, not whether the media is fake. Authentic footage can be deceptive when edited or framed to mislead, and AI media can be harmless when it is labeled. It is a judgment from public reporting, not a legal finding, and it does not use any state statute's definition of "materially deceptive."

| Value | Assign when | Examples in this collection |
|---|---|---|
| Yes | The media was presented as genuine (or in a way a reasonable viewer would take as genuine) and at least one sign of intent to mislead is documented: a fact-checker or reporting says it was fabricated or edited to change its meaning; the source was hidden or impersonated; or it was released at a time that limits correction, such as just before a vote. | Biden New Hampshire robocall; Vallas audio posted the night before the Chicago election; the fake Warren clip |
| No | The creator disclosed the media as AI-made, satire, parody or a demonstration, either on the media itself (label, disclaimer, watermark) or openly when it was released. | RNC ad labeled "Built entirely with AI imagery"; the Arizona Agenda's Kari Lake demonstration |
| Unclear | Intent cannot be established from the sources: the creator says it was a demonstration but copies spread as real; the creator denies manipulating it; the creator admitted a prank only after it spread; or the authenticity itself is unresolved. | Midjourney Trump arrest images; the Biden clip Twitter labeled "manipulated media"; the Clinton-endorses-DeSantis video |

Signals are checked in this order:

1. **Disclosure:** is there a label, disclaimer, watermark or on-record statement that it is AI, satire or a demonstration?
2. **Presentation:** was it framed as real footage or a real statement?
3. **Fact-check verdict:** did a fact-checker or news outlet find it fabricated or edited to change meaning?
4. **Concealment:** was the source hidden, impersonated, or a newly created account?
5. **Timing and target:** was it timed near a vote, or aimed at voters or a candidate in a way that limits response?
6. **Creator statement:** did the creator claim, deny or admit anything, and when? An admission after spreading does not count as disclosure.

Tie-break rules:

- Disclosure alone gives No. A label that is hidden, tiny or removed when reshared does not, so such cases default to Unclear unless reporting shows deliberate removal.
- If signals conflict, the entry is marked Unclear and the Notes field says why.

## Who coded what

- WIRED's records use WIRED's own "Deceptive intent?" label, applied as published. WIRED's criteria are not published alongside the data, and some labels may not match the rules above. For example, WIRED marks the deepfake porn of Rep. Ocasio-Cortez as "No." It was not changed, but it is worth checking.
- The other records were coded by this project using the rules above, by one reviewer working from the cited sources. They are not double-coded and have no inter-coder reliability check. Treat the labels as a starting point and check the source links before relying on any of them.

## Fields

| Field | Applies to | Meaning |
|---|---|---|
| category | Incident | Purpose of the use (Campaigning, Sow discord/confusion, Voting misinformation, and others) |
| deceptive | Incident | Whether the use was intended to deceive |
| method | Incident | How the media was made (AI voice clone, edited video, stage actors, and so on) |
| cost | Incident | Estimated cost to produce the cheapfake equivalent (WIRED) |
| framework | Incident | Deceptive, Disclosed or Unclear, from the deceptive-intent code |
| outcome | Legislation | Derived outcome as of Dec. 31, 2024 |
| design | Legislation | Framework option: Disclosure (B), Prohibition (C), both, Study or other (D), or Not classified |
| lawType | Statute | Disclosure or Prohibition (NCSL) |
| penalties | Statute | Civil, criminal, or both (NCSL) |

## Limits and misuse

- **Counts are collected records, not a complete count** of election deepfakes or laws. Inclusion does not establish that media is fake.
- **Incidents are thin before 2024.** Only a handful of U.S. cases from 2020 to 2023 were found, and 2024 is dominated by the WIRED project. The rise over time reflects collection effort as well as real growth. Treat earlier cases as notable examples, not a count.
- **Do not read the charts as effect.** The data does not show how widely content spread or whether it changed any election.
- **Do not read a law label as strength.** Disclosure or Prohibition describes a law's design, not how well it works, how it is enforced, or whether it would survive a First Amendment challenge.
- **Do not rank states by raw bill counts.** Bills can be duplicated across sessions or folded into other bills, and a state with one strong law can have fewer records than a state with many failed ones.
- **Outcomes are a snapshot.** A bill still pending at the end of 2024 may have been decided later, and laws since struck down or repealed are not tracked here.
- **Labels are judgments.** Bill framework labels come from keywords in titles and summaries, and incident intent labels are one reviewer's reading of the reporting. Check the cited sources before using any label.
- **Statute text is not reproduced here.** A companion codebook of state election-deepfake laws, with the statutes themselves, is kept in the project's course repository.

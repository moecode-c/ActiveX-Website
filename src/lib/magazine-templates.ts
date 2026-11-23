import {
  blockSchema,
  newBlock,
  newPage,
  type Block,
  type BlockType,
  type MagazinePage,
} from "@/lib/magazine";

/* ──────────────────────────────────────────────────────────────
   Ready-made issues. Pick one when starting an issue and every page
   is laid out already: swap the photos, rewrite the words, publish.
   Each page is also offered on its own under "Add page", so a
   Matchday photo spread can go into a Monthly Recap.

   Nothing here is special: these are ordinary pages and blocks, so
   everything in them can be moved, restyled or deleted.

   Placed blocks use page-width units: x/y/w of 50 is half the page's
   width; a page is 135 units tall.
   ────────────────────────────────────────────────────────────── */

type Over = Record<string, unknown>;

/** A block that sits in the page's flow. */
function b(type: BlockType, over: Over = {}): Block {
  return blockSchema.parse({ ...newBlock(type), ...over });
}

/** A block placed at an exact spot, with a width. */
function at(type: BlockType, x: number, y: number, w: number, over: Over = {}): Block {
  return b(type, { ...over, pos: { x, y, w } });
}

export interface TemplatePage {
  label: string;
  make: () => MagazinePage;
}

export interface IssueTemplate {
  key: string;
  name: string;
  description: string;
  accent: string;
  pages: TemplatePage[];
}

/* ── 1. Matchday ───────────────────────────────────────────── */

const matchday: IssueTemplate = {
  key: "matchday",
  name: "Matchday",
  description: "One big game, start to finish: result, report, photos and the player of the match.",
  accent: "#FED501",
  pages: [
    {
      label: "Cover",
      make: () =>
        newPage({
          background: "ink",
          valign: "bottom",
          bgDim: 40,
          blocks: [
            at("masthead", 6, 6, 88, { align: "center" }),
            at("kicker", 60, 46, 34, { text: "Matchday special", align: "right", rotate: -8 }),
            b("heading", { text: "Final whistle", size: "xl" }),
            b("text", {
              font: "sans",
              body: "Every goal, every save, every face from the big game.\nPlus: the player of the match, in their own words.",
            }),
          ],
        }),
    },
    {
      label: "The result",
      make: () =>
        newPage({
          background: "blue",
          columns: 2,
          blocks: [
            b("kicker", { text: "Full time" }),
            b("heading", { text: "ActiveX 3 — 1 Rivals", size: "xl" }),
            b("divider"),
            b("stat", { span: "column", value: "58%", label: "Possession" }),
            b("stat", { span: "column", value: "14", label: "Shots" }),
            b("stat", { span: "column", value: "6", label: "Saves" }),
            b("stat", { span: "column", value: "90+2", label: "The winner" }),
            b("quote", { text: "We lined up again, and this time we finished it.", by: "The captain" }),
          ],
        }),
    },
    {
      label: "Match report",
      make: () =>
        newPage({
          background: "paper",
          columns: 2,
          blocks: [
            b("kicker", { text: "Match report" }),
            b("heading", { text: "How the game was won", size: "lg" }),
            b("text", {
              font: "sans",
              body: "One line that tells the reader why this match mattered, and why they should keep reading.",
            }),
            b("image", { shape: "wide", caption: "Caption: who, what, which minute." }),
            b("text", {
              span: "column",
              dropCap: true,
              body: "Open with the moment everyone will remember. Set the scene: the crowd, the weather, the nerves.\n\nThen walk through the first half.",
            }),
            b("text", {
              span: "column",
              body: "The turning point goes here.\n\nFinish with what it means for the season, and what comes next.",
            }),
          ],
        }),
    },
    {
      label: "Photo spread",
      make: () =>
        newPage({
          background: "ink",
          blocks: [
            b("kicker", { text: "Photo essay" }),
            b("heading", { text: "Frame by frame", size: "lg" }),
            b("image", { shape: "wide", caption: "The shot of the day." }),
            b("gallery", { caption: "Bench, stands and the walk home." }),
          ],
        }),
    },
    {
      label: "Player of the match",
      make: () =>
        newPage({
          background: "paper",
          columns: 2,
          blocks: [
            b("kicker", { text: "Player of the match" }),
            b("heading", { text: "First Last", size: "lg" }),
            b("image", { span: "column", shape: "tall" }),
            b("stat", { span: "column", value: "2", label: "Goals, one of them a header" }),
            b("qa", {
              items: [
                { q: "What went through your head at 90+2?", a: "" },
                { q: "Who do you want to thank?", a: "" },
                { q: "What's next?", a: "" },
              ],
            }),
          ],
        }),
    },
    {
      label: "Back page",
      make: () =>
        newPage({
          background: "ink",
          valign: "center",
          blocks: [
            b("quote", { text: "Line up again.", by: "ActiveX", align: "center" }),
            b("text", { font: "sans", align: "center", body: "Next match: day, date, time, place.\nCome and make some noise." }),
            at("kicker", 34, 112, 32, { text: "See you there", align: "center", rotate: -4 }),
          ],
        }),
    },
  ],
};

/* ── 2. Monthly Recap ──────────────────────────────────────── */

const monthly: IssueTemplate = {
  key: "monthly",
  name: "Monthly Recap",
  description: "The club's month in six pages: highlights, numbers and what's coming up.",
  accent: "#203FD7",
  pages: [
    {
      label: "Cover",
      make: () =>
        newPage({
          background: "paper",
          blocks: [
            b("masthead", { align: "center" }),
            b("image", { shape: "wide" }),
            b("heading", { text: "This month at ActiveX", size: "lg" }),
            b("text", {
              font: "sans",
              columns: 3,
              body: "The big win: page 3\n\nNew faces: page 4\n\nWhat's next: page 6",
            }),
            at("kicker", 8, 40, 22, { text: "New issue", rotate: -10 }),
          ],
        }),
    },
    {
      label: "Contents & letter",
      make: () =>
        newPage({
          background: "white",
          columns: 2,
          blocks: [
            b("kicker", { text: "Inside" }),
            b("heading", { text: "Contents", size: "lg" }),
            b("divider"),
            b("text", {
              span: "column",
              font: "sans",
              body: "03 — The month in short\n04 — Highlights\n05 — By the numbers\n06 — Coming up",
            }),
            b("text", {
              span: "column",
              dropCap: true,
              body: "From the editor: a few warm lines about the month that was, and why this issue is worth five minutes of your time.\n\nSign off with your name.",
            }),
          ],
        }),
    },
    {
      label: "Highlights",
      make: () =>
        newPage({
          background: "white",
          columns: 2,
          blocks: [
            b("kicker", { text: "Highlights" }),
            b("heading", { text: "The month in short", size: "lg" }),
            b("image", { span: "column", shape: "square" }),
            b("text", { span: "column", body: "First highlight. What happened, who was there, why it mattered." }),
            b("image", { span: "column", shape: "square" }),
            b("text", { span: "column", body: "Second highlight. Keep each one short: three or four lines." }),
          ],
        }),
    },
    {
      label: "By the numbers",
      make: () =>
        newPage({
          background: "yellow",
          columns: 3,
          valign: "center",
          blocks: [
            b("heading", { text: "The month in numbers", size: "lg" }),
            b("stat", { span: "column", value: "12", label: "Sessions" }),
            b("stat", { span: "column", value: "86", label: "Check-ins" }),
            b("stat", { span: "column", value: "9", label: "New members" }),
            b("stat", { span: "column", value: "3", label: "Wins" }),
            b("stat", { span: "column", value: "1", label: "Trophy" }),
            b("stat", { span: "column", value: "∞", label: "Comebacks" }),
          ],
        }),
    },
    {
      label: "Coming up",
      make: () =>
        newPage({
          background: "paper",
          blocks: [
            b("kicker", { text: "Coming up" }),
            b("heading", { text: "Put these in your calendar", size: "lg" }),
            b("divider"),
            b("text", {
              font: "sans",
              body: "Sat 6 Dec — Training session\n\nThu 11 Dec — Five-a-side cup\n\nSun 21 Dec — End-of-year social",
            }),
            b("quote", { text: "Bring a friend. Bring two.", by: "The board" }),
          ],
        }),
    },
    {
      label: "Back page",
      make: () =>
        newPage({
          background: "ink",
          valign: "center",
          blocks: [
            b("heading", { text: "Got a story?", size: "lg", align: "center" }),
            b("text", {
              font: "sans",
              align: "center",
              body: "Tell the board. The next issue is made from what you send us.",
            }),
            at("kicker", 36, 100, 28, { text: "Line up again", align: "center", rotate: 6 }),
          ],
        }),
    },
  ],
};

/* ── 3. The People Issue ───────────────────────────────────── */

const people: IssueTemplate = {
  key: "people",
  name: "The People Issue",
  description: "Interviews and portraits: a cover story, a long Q&A and quick-fire profiles.",
  accent: "#FF5A36",
  pages: [
    {
      label: "Cover",
      make: () =>
        newPage({
          background: "ink",
          valign: "bottom",
          bgDim: 35,
          blocks: [
            at("masthead", 6, 6, 88),
            b("kicker", { text: "The people issue" }),
            b("heading", { text: "Faces of the club", size: "xl" }),
            b("text", {
              font: "sans",
              body: "Who they are, why they play, and what keeps them coming back.",
            }),
          ],
        }),
    },
    {
      label: "Cover story",
      make: () =>
        newPage({
          background: "white",
          blocks: [
            at("image", 0, 0, 100, { shape: "square" }),
            at("kicker", 6, 92, 30, { text: "Cover story" }),
            at("heading", 6, 98, 88, { text: "“I almost quit. Then I came back.”", size: "md" }),
            at("text", 6, 116, 88, {
              font: "sans",
              body: "An intro of two or three lines: who this is, and the story they're about to tell.",
            }),
          ],
        }),
    },
    {
      label: "The long interview",
      make: () =>
        newPage({
          background: "paper",
          blocks: [
            b("kicker", { text: "In their words" }),
            b("heading", { text: "The long version", size: "md" }),
            b("qa", {
              items: [
                { q: "How did you find ActiveX?", a: "" },
                { q: "What made you want to stop?", a: "" },
                { q: "What brought you back?", a: "" },
                { q: "Best moment so far?", a: "" },
                { q: "What would you tell someone thinking of joining?", a: "" },
              ],
            }),
            at("quote", 50, 108, 44, { text: "Pull the best line out here.", rotate: -3 }),
          ],
        }),
    },
    {
      label: "Quick-fire profiles",
      make: () =>
        newPage({
          background: "paper",
          columns: 3,
          blocks: [
            b("kicker", { text: "Quick-fire" }),
            b("heading", { text: "Three people, five questions", size: "md" }),
            b("image", { span: "column", shape: "square" }),
            b("image", { span: "column", shape: "square" }),
            b("image", { span: "column", shape: "square" }),
            b("heading", { span: "column", text: "Name one", size: "sm" }),
            b("heading", { span: "column", text: "Name two", size: "sm" }),
            b("heading", { span: "column", text: "Name three", size: "sm" }),
            b("text", { span: "column", font: "sans", body: "Plays: …\nSince: …\nCan't live without: …" }),
            b("text", { span: "column", font: "sans", body: "Plays: …\nSince: …\nCan't live without: …" }),
            b("text", { span: "column", font: "sans", body: "Plays: …\nSince: …\nCan't live without: …" }),
          ],
        }),
    },
    {
      label: "Full-page quote",
      make: () =>
        newPage({
          background: "ink",
          valign: "center",
          bgDim: 55,
          blocks: [b("quote", { text: "You didn't quit. You paused.", by: "Name, role" })],
        }),
    },
    {
      label: "Group photo",
      make: () =>
        newPage({
          background: "white",
          blocks: [
            b("kicker", { text: "Everyone" }),
            b("heading", { text: "The team behind the team", size: "lg" }),
            b("image", { shape: "wide", caption: "Left to right: names." }),
            b("text", {
              columns: 2,
              body: "A short piece about the people who make the club run: the ones setting up cones at 8am and staying to pack up.\n\nThank them by name.",
            }),
          ],
        }),
    },
  ],
};

/* ── 4. Season Review ──────────────────────────────────────── */

const season: IssueTemplate = {
  key: "season",
  name: "Season Review",
  description: "The whole year: editor's letter, month by month, the numbers, the awards and a thank-you.",
  accent: "#E8B931",
  pages: [
    {
      label: "Cover",
      make: () =>
        newPage({
          background: "ink",
          valign: "center",
          blocks: [
            at("masthead", 6, 6, 88, { align: "center" }),
            b("heading", { text: "The season", size: "xl", align: "center" }),
            b("heading", { text: "in review", size: "md", align: "center", font: "serif" }),
            b("text", {
              font: "sans",
              align: "center",
              body: "Every match, every milestone, every member.",
            }),
            at("kicker", 64, 96, 28, { text: "2026 / 27", align: "right", rotate: -6 }),
          ],
        }),
    },
    {
      label: "Editor's letter",
      make: () =>
        newPage({
          background: "paper",
          blocks: [
            b("kicker", { text: "A word first" }),
            b("heading", { text: "What a season", size: "lg", font: "serif" }),
            b("text", {
              dropCap: true,
              columns: 2,
              body: "Start with where the club was a year ago.\n\nThen where it is now: what changed, who made it happen, and what you're proudest of.\n\nEnd with a look forward.",
            }),
            b("quote", { text: "The line from the year you'll still be quoting next year." }),
          ],
        }),
    },
    {
      label: "Month by month",
      make: () =>
        newPage({
          background: "white",
          columns: 2,
          blocks: [
            b("heading", { text: "Month by month", size: "lg" }),
            b("kicker", { span: "column", text: "September" }),
            b("text", { span: "column", font: "sans", body: "What happened. One or two lines." }),
            b("kicker", { span: "column", text: "November" }),
            b("text", { span: "column", font: "sans", body: "What happened. One or two lines." }),
            b("kicker", { span: "column", text: "February" }),
            b("text", { span: "column", font: "sans", body: "What happened. One or two lines." }),
            b("kicker", { span: "column", text: "May" }),
            b("text", { span: "column", font: "sans", body: "What happened. One or two lines." }),
            b("image", { shape: "wide" }),
          ],
        }),
    },
    {
      label: "The numbers",
      make: () =>
        newPage({
          background: "ink",
          columns: 3,
          valign: "center",
          blocks: [
            b("heading", { text: "The year in numbers", size: "lg" }),
            b("stat", { span: "column", value: "40", label: "Members" }),
            b("stat", { span: "column", value: "64", label: "Sessions" }),
            b("stat", { span: "column", value: "710", label: "Check-ins" }),
            b("stat", { span: "column", value: "21", label: "Matches won" }),
            b("stat", { span: "column", value: "3", label: "Trophies" }),
            b("stat", { span: "column", value: "1", label: "Club" }),
          ],
        }),
    },
    {
      label: "Awards",
      make: () =>
        newPage({
          background: "paper",
          columns: 3,
          blocks: [
            b("kicker", { text: "Awards" }),
            b("heading", { text: "The best of the year", size: "lg" }),
            b("image", { span: "column", shape: "tall" }),
            b("image", { span: "column", shape: "tall" }),
            b("image", { span: "column", shape: "tall" }),
            b("heading", { span: "column", text: "Player of the season", size: "sm" }),
            b("heading", { span: "column", text: "Most improved", size: "sm" }),
            b("heading", { span: "column", text: "Spirit award", size: "sm" }),
            b("text", { span: "column", font: "sans", body: "Name, and one line on why." }),
            b("text", { span: "column", font: "sans", body: "Name, and one line on why." }),
            b("text", { span: "column", font: "sans", body: "Name, and one line on why." }),
          ],
        }),
    },
    {
      label: "Thank you",
      make: () =>
        newPage({
          background: "white",
          blocks: [
            b("heading", { text: "Thank you", size: "xl" }),
            b("text", {
              columns: 2,
              body: "To every member who turned up, the ones who came back, and everyone who kept the lights on.\n\nAnd to the partners who backed us all year.",
            }),
            b("gallery", { caption: "Our partners" }),
            at("quote", 40, 112, 54, { text: "See you next season.", rotate: -3 }),
          ],
        }),
    },
  ],
};

export const ISSUE_TEMPLATES: IssueTemplate[] = [matchday, monthly, people, season];

export function issueTemplate(key: string | null | undefined): IssueTemplate | undefined {
  return ISSUE_TEMPLATES.find((t) => t.key === key);
}

---
name: reel-caption
description: Write the post caption for a finished reel or video in this studio's fixed format - one line about the video, a column of dots, a bracket of 15-17 search keywords, then 5 hashtags. Use when the user asks for a caption, post copy, description, keywords or hashtags for a reel, short or video (Instagram, TikTok, YouTube Shorts, LinkedIn).
---

# Reel caption

Every caption has exactly four parts, in this order, with nothing else around them.

```
<one line about the video>
.
.
.
.
.
(<keyword>, <keyword>, ... 15 to 17 keywords)
#Tag #Tag #Tag #Tag #Tag
```

## 1. Find what the video is about

Read the source before writing anything. In order of preference:
- the reel's script in `scripts/` (the "What you say" lines and the hook number),
- the film or edit folder in `films/` or `editing/` (brief, captions, transcript),
- whatever the user pasted in chat.

Pull out: the topic, the brand or tool names said on screen, the real numbers
(time saved, counts, prices), and the payoff at the end. If none of this exists,
ask the user one question: what the video is about.

## 2. The one-liner

- One sentence, at most about 120 characters, so it shows before Instagram's "more" cut.
- Use the video's own words and numbers. Do not invent a stat the video doesn't say.
- It should make someone stop scrolling: the result, the surprise or the promise of the video.
  It can echo the hook, but don't paste the hook line word for word.
- Plain language, no hype words ("game-changer", "insane", "mind-blowing"), no emoji
  unless the user asks, no hashtags in this line.

## 3. The dots

Exactly 5 lines, each holding a single `.` and nothing else (6 if the user asks for 6).
They push the keywords and hashtags below the fold. Never replace them with blank
lines: Instagram collapses blank lines.

## 4. The keyword bracket

- One pair of round brackets, keywords separated by `, `.
- 15 to 17 keywords. Count them before you hand it over.
- Lowercase, no `#`, no duplicates or near-duplicates ("ai tool" and "ai tools").
- Write them as phrases people would type into search: the topic, the tools and
  brands named in the video, the problem it solves, the audience, the format
  ("how to", "tutorial", "behind the scenes") where it fits.
- Mix short terms (1 word) and longer phrases (2-4 words). Only terms the video
  is actually about.

## 5. The hashtags

- Exactly 5, on one line, separated by single spaces.
- CamelCase (`#MarketingAutomation`), so they read well and work with screen readers.
- Mix: 1-2 brand or tool tags, 2 topic tags, 1 audience or niche tag.
- No filler tags (`#fyp`, `#viral`, `#explorepage`, `#trending`, `#reels`).

## Output

Give the caption in one fenced `text` block, ready to paste, then one line saying how
many keywords it has. If the user asks for options, give 3 versions of the one-liner
only and keep the dots, keywords and hashtags the same.
If the reel has a script file in `scripts/`, offer to add the caption to it under a
`## Caption` heading.

## Example

Reel: rtCamp's Marketing MCP Gateway, hook #87.

```text
Our 3-hour weekly marketing report now takes 15 minutes, and Claude can read all of it without changing a thing.
.
.
.
.
.
(claude, mcp, model context protocol, marketing mcp gateway, rtcamp, ai for marketing, marketing reporting, marketing automation, website traffic, search console, linkedin analytics, ai connector, read-only ai access, weekly marketing report, marketing dashboards, ai tools for marketers)
#ClaudeAI #MarketingAutomation #AIForMarketing #MarketingTeams #rtCamp
```

16 keywords.

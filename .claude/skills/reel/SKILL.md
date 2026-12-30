---
name: reel
description: Turns a scenario, lesson or book page into a finished vertical reel. Use when the user types /reel or asks for a reel from an idea.
---

# Reel pipeline

You are the coordinator. Do not start AI-DLC for this, and ignore its External workers rule.
Keep everything in `reels/<short-name>/`. After each step, update `status.md` there with what is done and what comes next. If the folder already exists, read `status.md` and resume.

Defaults: 30 seconds, 9:16, 1080x1920, adult audience, the language I write in.

## Starting a worker
Run `orca skills get orchestration` once per session. Write the brief to a file in the reel's folder, then run:
`orca orchestration worker-start --environment local --spec-file <brief> --worktree current --agent <agent>`
End your turn and don't poll. Orca wakes you. If a worker fails or hits a limit, tell me the cause and ask before retrying.

## 1. Story
Offer three premises that differ in relationship, stake and cost. Each needs two or three fictional characters, one or two places, and an opening shot. Avoid stock settings. STOP until I pick one.
Then write `script.md`: a hook in the first 3 seconds, one turn, and an ending on an image or action. Never state the lesson. Give the opposing choice a fair reason. Show nothing a viewer could copy and get hurt.

## 2. Shot list
Write `shots.md`. For each shot: number, seconds (4 to 8), what we see, spoken line, on-screen text (8 words or fewer), sound, image prompt, video prompt. Repeat each character's full description in every prompt. Lengths must add up to the target. Never ask the image or video model to draw text; add it in the edit.

## 3. Check
Start a `grok` worker to read `script.md` and `shots.md`. It reports preachy, unsafe, confusing or unfilmable parts and edits nothing. Fix valid points, then show me the script, the shots and what changed. STOP for my approval.

## 4. Images
Start an `antigravity` worker to make one reference image per character and place, then one start image per shot, saved in `images/` as `shot-01.png` and so on, all 9:16. Include in the brief: "Use your image generation tool, not Python, SVG or other code. If the tool fails, stop and report the error. Edit no other files." Look at every image for wrong hands, changed faces or stray text. Show me the paths. STOP for my approval.

## 5. Clips
Write `flow-prompts.md`. For each shot: the start image to attach, the prompt, the length, 9:16, and the file name to save, such as `clips/shot-01.mp4`. Tell me to test one shot at low resolution first. STOP until I say "clips ready". Never use a paid video, voice or music tool without giving me the price and getting my yes.

## 6. Edit
Check each clip with ffprobe and list any that are missing or the wrong shape. Ask whether to keep the clips' own sound or use a voice recording that I save as `voice.wav`. Use only music I provide. With ffmpeg, trim and join the clips, level the sound, add on-screen text and subtitles away from the top and bottom edges, and save `final.mp4`.

## 7. Final check
Confirm the length, size and sound. Extract one frame per shot and look at each. Tell me what you could not judge, such as whether the voice sounds natural. For problems, redo only the failed shots, at most two rounds, then ask me.
Finish with one caption that does not explain the story.

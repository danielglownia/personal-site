---
title: "Context Is the New Pre-Workout"
description: "How I give my AI coach the whole picture (workouts, food, sleep, weight, and my trainer’s plan) so it stops guessing and starts coaching."
datePublished: "2026-11-25"
lastmod: "2027-01-01"
readingTime: "9 min read"
mediumUrl: "https://medium.com/@dglownia/context-is-the-new-pre-workout-3651ba2262f3"
image: "images/writing/context-is-the-new-pre-workout.jpg"
imageWidth: 800
imageHeight: 450
tags: ["Artificial Intelligence", "Fitness", "AI Agents", "Strength Training", "Context Engineering"]
---

![198 lb is crossed out, and an arrow points to 164 lb. Down 34 lb with my trainer. Now I’m building muscle, with an AI coach that reads my whole week.](/images/writing/context-is-the-new-pre-workout-cover.webp)

Ask an AI “How am I doing?” and you’ll get a very polite pep talk. Eat more protein. Sleep 7 to 9 hours. Stay consistent. You’ve got this!

Thanks, coach. Super helpful.

The AI isn’t the problem. The context is. A large language model (LLM) like Claude only knows what you put in front of it. It can’t see your training log, your food diary, or the late-night cereal you swear didn’t count. Give it nothing, and it coaches the average person. You are not the average person. You log RPE.

With my personal trainer, I went from 198 lb to 164 lb. The cut is done. Now I’m in a lean build: adding muscle without letting the scale run away. That phase lives in the details. A skipped leg day. A protein-light Sunday. Three short nights of sleep. Details are exactly what an AI coach can catch, if it can see them.

So I built a setup that shows it everything. Every Saturday at 8 AM, my AI coach reads my week and writes my check-in. My trainer gets a summary too. Here’s how it works, what I learned, and how you can steal it.

## The stack: seven apps, zero copy-paste

My one rule: no manual exports. If a step depends on me remembering it, that step dies by week three.

![Diagram of the seven apps. Hevy sends workouts to GitHub every night, and GitHub also holds my trainer’s plans. Cronometer syncs food to Apple Health. Health Auto Export sends the Apple Health data to Google Drive, one file per day. On Saturday at 8 AM, Claude reads GitHub and Google Drive, then writes my check-in and a summary for my trainer.](/images/writing/context-is-the-new-pre-workout-stack.webp)

So every number flows on its own:

- **Hevy** logs every set, rep, load, and RPE.
- **Cronometer** logs every meal and macro, then syncs the daily totals to Apple Health.
- **Apple Health** is the hub. It holds my food totals from Cronometer, sleep, heart-rate variability (HRV), and resting heart rate from my watch, and weigh-ins from my smart scale.
- **Health Auto Export** is an iPhone app. It saves my Apple Health data to **Google Drive**, one file per day.
- **GitHub** pulls my workouts from Hevy every night. It also stores my trainer’s plans.
- **Claude** runs as a scheduled task every Saturday morning. It reads everything, checks it against the plan, and writes my check-in.

My job is to train, eat, and log. The pipes do the rest. Some weeks I’m not motivated. The pipes don’t care.

The whole pipeline is public: [ai-agent-template](https://github.com/danielglownia/ai-agent-template). Setup steps are at the end.

## Load the bar: what my AI coach sees

Raw data is not enough. A coach needs to know what the data is *for*. So every Saturday, six plates go on the bar.

![Diagram of a barbell with six plates of context, from the heaviest to the lightest: trainer’s plan, workouts, food, body and sleep, history, and rules.](/images/writing/context-is-the-new-pre-workout-plates.webp)

1. **My trainer’s plan.** The program and the nutrition targets, in her own words: week-by-week effort, rep ranges, progression rules, and what to do about a missed session. Heaviest plate. More on that soon.
2. **Workouts.** Every set from Hevy, matched to the session and exercise it belongs to.
3. **Food.** Daily calories and macros, each day judged against its own target. (Saturday gets a bigger target, with a flexible dinner built in. Yes, really.)
4. **Body and recovery.** Morning weigh-ins, sleep, HRV, and resting heart rate.
5. **History.** Every past week’s numbers and notes, so it compares me with me.
6. **Rules.** The collars that stop the plates from sliding off.

The rules matter more than you’d think. A few of mine:

- **No number, no claim.** Every statement in the check-in must cite a real number from my data.
- **Missing data means “can’t judge.”** Fewer than four full days of food logged? It says so instead of guessing.
- **Weekly averages, not single weigh-ins.** A heavy Monday after a big Saturday can be water and food, not fat.
- **Recovery weeks are not drops.** Lighter loads in a planned recovery week are the plan, not a failure.
- **Poor sleep pauses progression.** If my sleep or recovery numbers dip, it says to hold the load and shows me the numbers.

None of this is rocket science. It’s what a good coach already knows. But an AI only applies your coach’s common sense if you write it down.

## More context, better coaching

Why is the trainer’s plan the heaviest plate? I learned that one the hard way. Here’s how the advice changed as I added context.

![Three versions of the AI coach. With no context, the advice is generic. With my data and textbook targets, it is sharp, but it writes its own program. With my data and my trainer’s plan, it coaches against her plan.](/images/writing/context-is-the-new-pre-workout-coaching.webp)

**No context.** Ask a chatbot “How’s my training going?” with no data, and you get the typical answer: eat 0.7 to 1 gram of protein per pound, sleep 7 to 9 hours, keep up progressive overload. Not wrong. Not useful.

**My data plus textbook targets.** This was version one of my setup. It had all my data, my goal, my macro targets, and textbook volume ranges, like 10 to 20 sets per muscle each week. It was sharp. It noticed my glutes had been stuck at 4.5 sets a week for weeks. But with textbook targets, it coached like a textbook. One week it told me to “add 3–4 sets of lateral raises and 2–3 of overhead press to both upper days.” Confident. Specific. And not its call. My trainer writes my program.

**My data plus my trainer’s plan.** Version two gets her full program and one new rule: *my trainer writes the plan; you report against it.* Now, when I miss a session, it doesn’t invent a fix. It quotes her rules back to me: don’t make it up on Saturday, don’t double up, keep the upper/lower order, and ask her how to lay out next week.

The jump from version one to version two didn’t need a smarter AI. It needed better context.

## The AI reports. My trainer decides.

This is the part I care about most. My trainer is a real person, and the AI doesn’t replace her. It gives her a sharper picture of how I’m doing against the goals she sets.

Here’s our weekly loop:

![Diagram of the weekly loop. My trainer sets the plan. I train, eat and log. On Saturday at 8 AM, the AI coach checks my week against her plan. I get a check-in, and my trainer gets a summary, which she reviews to adjust the plan.](/images/writing/context-is-the-new-pre-workout-weekly-loop.webp)

1. **She writes the plan.** Right now that’s a 12-week, four-day program and a nutrition phase. I turn her plan into files the AI reads. The same files build my routines in Hevy, with her cues in the exercise notes.
2. **I train, eat, and log.** That’s my whole job.
3. **Saturday morning, the AI checks my week against her plan.** Sessions done, sets done vs. planned, reps vs. her rep ranges, food vs. her targets, weigh-ins vs. her minimum.
4. **I get my check-in. She gets a summary.** The report ends with a few lines written for her, ready to paste into her weekly check-in.
5. **She adjusts.** Sets, calories, macros: all her call. The AI’s job is to bring her the numbers.

Instead of telling her “Good week, I think?”, I send her this:

![Summary for my trainer, week 2 of 12, build phase. Sessions: 3 of 4 done in full, 63 of 63 planned sets, and Friday’s Lower B isn’t logged. Wins: close-grip pulldown at 130 lb from 6 to 8 reps, lateral raise from 10 to 12 reps, decline push-ups from 12 to 15. Weight: no weigh-ins since Oct 28. Food: 6 of 6 days logged, 2,071 kcal average against a 2,090 target, and protein 168 g against 160 g. Sleep: 7.2 h average over 6 nights. Only I can add: her 1–5 ratings for sleep, energy, recovery, joints and performance, plus any soreness.](/images/writing/context-is-the-new-pre-workout-trainer-summary.webp)

The last line is my favorite. The AI knows my numbers. It doesn’t know how my joints feel after a heavy press day. Her 1–5 ratings for sleep, energy, recovery, joint comfort, and performance still come from me.

And yes, it tells on me. One Saturday my phone buzzed with: “No weigh-in since Oct 28.” Three weeks of dodging the scale, summed up in one line. Busted. Point taken.

## The results so far

The scoreboard first: 198 lb down to 164 lb, with my trainer. The AI didn’t do a single rep of that. The build phase is where it earns its keep.

When you build, the scale should hold steady or creep up slowly, and daily weigh-ins get noisy. Here’s what five weeks of my lean-build mornings looked like:

![Chart of my morning weigh-ins from Sep 25 to Oct 28, 2026. Single readings go from 160.7 lb to 166.0 lb, but the weekly averages stay close: 163.1, 163.1, 162.8 and 162.0 lb.](/images/writing/context-is-the-new-pre-workout-weigh-ins.webp)

In one week, my readings swung from 166.0 lb to 160.7 lb in three days. Panic? Nope. That week averaged 162.8 lb, right in line with the weeks around it. This is why my coach compares weekly averages and ignores the noise.

The training side is moving too. In week 2 of my new program, I completed 63 of 63 planned sets across three sessions. Protein averaged 168 g against a 160 g target, up from 119 g the week before. And double progression is showing up: close-grip pulldowns went from 6 reps to 8 with a 130 lb top set, and cable lateral raises went from 10 reps to 12.

## Steal my pipeline

I made the plumbing public: [ai-agent-template](https://github.com/danielglownia/ai-agent-template) on GitHub. It’s a template for reports that write themselves. Scripts collect the data. The AI reads it and writes the report. Git remembers every past week.

1. **Make your own copy.** On the repo page, click **Use this template**. Make the new repo private. It will hold your health data.
2. **Add your Hevy API key as a secret.** In your repo, go to Settings → Secrets and variables → Actions, and add a secret named `HEVY_API_KEY`. (The Hevy API needs Hevy Pro.) Never paste a key into a chat or commit it to the repo.
3. **Send Apple Health to Google Drive.** Set up Health Auto Export to save your data to a Google Drive folder, then connect Google Drive to Claude.
4. **Paste the prompt below into Claude.** Replace each placeholder in angle brackets.

```text
Please create a scheduled report that runs <WHEN> in my repo: <OWNER>/<REPO>.
Base it on this template: https://github.com/danielglownia/ai-agent-template
The report answers this question: How did my training week go against my plan?

My data:
- Workouts: the Hevy API. My key is in the GitHub Actions secret HEVY_API_KEY.
  In config.json, write it as ${HEVY_API_KEY}. Never commit the key.
- Food, sleep, HRV and weigh-ins: the daily Apple Health files from
  Health Auto Export in my Google Drive folder: <GOOGLE_DRIVE_FOLDER>
- My plan: <PLAN_FILE> (my program, rep ranges, and calorie and protein targets)
- My goal: <GOAL>

Add these to the House rules in PLAYBOOK.md:
- Cite a real number from my data for every claim.
- Compare weekly weight averages, not single weigh-ins.
- If data is missing, say you can't judge it. Don't guess.
- Don't change my plan. If the numbers point to a change, flag it with the numbers.

On each run:
1. Get the newest version of the repo.
2. Open PLAYBOOK.md. Do each step, in order. Do not skip a step.
3. Write only from the data in the repo. Do not invent facts.
4. Commit your work and push it to the main branch. Do not open a pull request.
5. When you are done, send me the notification text and the link to the report.
```

The placeholders:

- `<WHEN>`: when it runs, for example every Saturday at 8:00 AM.
- `<OWNER>/<REPO>`: your new repo, for example your-name/my-ai-coach.
- `<GOOGLE_DRIVE_FOLDER>`: the Drive folder where Health Auto Export saves, for example Fitness/health.
- `<PLAN_FILE>`: where your plan lives in the repo, for example plan/program.md. Or paste the plan right into the prompt.
- `<GOAL>`: your goal in one line, for example "lean build: add muscle, keep the weekly average within 2 lb."

Your agent sets up the repo for your question and creates the schedule. After that, each run follows PLAYBOOK.md. To change your coach, you make a commit, not a new prompt.

One honest caveat: an AI coach is not a doctor or a physical therapist. Pain, injury, and anything medical go to a human.

## Feed your coach

The best coach in the world can’t coach what they can’t see. That’s true for my trainer. It’s doubly true for an AI.

So feed your coach. Not just protein. Context.

I’ll keep lifting, logging, and showing up to my check-ins with receipts. Building your own version? Tell me in the comments what you’d put on the bar.

See you at the rack.

---
title: "Your Automation Just Got a Brain"
description: "Scripts fetch. The LLM thinks. Git remembers. A small pattern for reports that write themselves, and a template that you can copy."
datePublished: "2026-11-24"
lastmod: "2027-01-01"
readingTime: "4 min read"
mediumUrl: "https://medium.com/@dglownia/your-automation-just-got-a-brain-fb607e622838"
image: "images/writing/your-automation-just-got-a-brain.jpg"
imageWidth: 800
imageHeight: 446
tags: ["Artificial Intelligence", "AI Agents", "Automation", "GitHub Actions", "Software Engineering"]
---

![Illustration of a glowing brain made of circuit lines. Streams of data go in from the left, and finished documents come out on the right.](/images/writing/your-automation-just-got-a-brain-cover.webp)

## Your LLM is not a cron job

You have a question that you ask again and again. What changed? What is new? What needs my attention? The answer is in data that moves each day.

The first idea is always the same: tell a chatbot to “go and find out”. This works on Monday. On Tuesday the layout is different. On Wednesday it tells you the same thing again, with full confidence. By Friday you do the work by hand, and the chatbot gets the blame.

The model is not the problem. The job description is. We asked one worker to be a scheduler, a scraper, a database, an analyst and a web designer. An LLM is good at exactly one of those jobs.

## The pattern in one picture

![Diagram of the pattern. Step 1, collect: a script on a GitHub Actions timer gets new items from your sources and commits them. Step 2, think: a scheduled LLM agent reads the playbook and the new items, then writes a summary. Step 3, render: a script turns the items and the summary into one HTML report for you. All three steps use one Git repo, which holds the data, the playbook, the report history and the report page.](/images/writing/your-automation-just-got-a-brain-pattern.webp)

Read the picture from left to right. Three steps pass their work through one Git repo. Two steps are plain code. One step is an LLM.

That is the full pattern: give each worker the one job that it does well.

## Three workers, three jobs

**Scripts fetch.** A small script runs on a GitHub Actions schedule. It gets new items from your sources, drops each item that it saw before, and commits the rest. It has no opinions. It gives the same result for the same input, and it costs almost nothing to run.

**The LLM thinks.** A scheduled agent wakes up with no memory at all. It opens a file named `PLAYBOOK.md` and does the steps. It reads the new items, decides which ones matter, and writes a short summary. This is the only step that needs judgment, so this is the only step that gets a model.

**Git remembers.** The repo holds the instructions, the data and each past report. The agent forgets everything between runs, and that is fine. Its memory is a folder with a commit history.

One more rule holds the pattern together: the LLM does not write HTML. It fills in a small JSON file with a headline, an overview and one note for each item. A script puts that text into a template. The agent supplies the thinking. The code supplies the page.

## One run, start to finish

1. GitHub Actions starts the collector on a schedule. New items go into the repo.
2. A scheduled task in Claude or ChatGPT starts the agent. The agent reads the playbook.
3. A script freezes the new items, so that the agent and the report use the same set.
4. The agent writes its summary. For an item that is off-topic, it writes one word: `skip`.
5. A script builds the HTML page.
6. The agent commits, publishes the page and sends you a notification.

You read the report. Nobody opened a laptop.

## Why the split works

- **The report looks the same on each run.** A template makes the layout, not a mood.
- **The facts come from data.** The agent writes only about items that the collector found, and each item keeps its link to the source.
- **Nothing shows up twice.** The repo keeps a list of each item that it saw.
- **You can test it.** All the code runs offline with sample data. Only the opinions have no unit test.
- **The prompt stays small.** The scheduled prompt says “open the playbook and do the steps”. To change the agent, you change a file and commit. That is version control for behavior, at no extra cost.
- **You can change the brain.** The playbook is plain text. An agent that can start on a schedule, run Python and push to a repo can do the job.
- **No server to babysit.** GitHub Actions runs the scripts, and it is free for a public repo. A scheduled task in Claude or ChatGPT runs the agent.

## Take the template

The pattern is in a template repo: [github.com/danielglownia/ai-agent-template](https://github.com/danielglownia/ai-agent-template). It uses only the Python standard library, so there is nothing to install.

To see the full loop with sample data, run one command:

```sh
python demo.py
```

To get your own report, do two things:

1. Create a new repo from the template.
2. Copy this into your chat (Claude or ChatGPT):

```text
Please create a scheduled report that runs <WHEN> in my repo: <OWNER>/<REPO>.
Base it on this template: https://github.com/danielglownia/ai-agent-template
The report answers this question: <QUESTION>

On each run:
1. Get the newest version of the repo.
2. Open PLAYBOOK.md. Do each step, in order. Do not skip a step.
3. Write only from the data in the repo. Do not invent facts.
4. Commit your work and push it to the main branch. Do not open a pull request.
5. When you are done, send me the notification text and the link to the report.
```

Fill in the three placeholders, and your agent does the rest. From then on, the playbook does the talking.

## The short version

Scripts fetch. The LLM thinks. Git remembers. And you get your mornings back.

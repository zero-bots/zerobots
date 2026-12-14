import json
# {I1},{I2}... are replaced in the browser by uploaded image URLs.
def img(n, cap):
    return f'<p><img src="{{I{n}}}" alt="{cap}"></p><p><em>{cap}</em></p>'
def links(items):
    return '<ul>' + ''.join(f'<li><strong>{k}:</strong> <a href="{v}">{v.replace("https://","")}</a></li>' for k, v in items) + '</ul>'

P = []

P.append(dict(slug='zerobots-agent-id-hackathon', edit=True,
 title='ZeroBots: anti-bot quests for the Agent ID Hackathon',
 summary='On-chain quests on BNB Chain where only Binance Agent ID holders count. One Agent ID, one player.',
 hack='Binance Wallet × BNB Chain Agent ID Hackathon', result='submitted', tags='bnb chain, agent id, anti-bot, solidity',
 cover='01-zerobots-agent-id.png', imgs=['01-hero.png', '01-app.png'],
 html=f'''<h2>Introduction</h2>
<p>Every airdrop and quest campaign has the same problem: one person runs hundreds of wallets, and real users get a smaller share. Captchas don't stop scripts, and KYC scares people away.</p>
<p>The Binance Wallet × BNB Chain Agent ID Hackathon gave me a new tool for this: the <strong>Binance Agent ID</strong>. ZeroBots is my entry. The idea is simple: quests that only real people can finish. Every player needs an Agent ID, so bot farms are left out.</p>
{img(1, 'ZeroBots: the anti-bot quest layer for BNB Chain.')}
<h2>What I built</h2>
<ul>
<li><strong>Human Pass:</strong> a soulbound pass that only an Agent ID wallet can mint. One Agent ID, one player.</li>
<li><strong>Daily check-in and quests:</strong> every quest counts only when the wallet really sends the transaction on BNB Chain mainnet.</li>
<li><strong>HumanScore 0–100:</strong> any dApp can ask on-chain <code>isHuman(user)</code> or <code>scoreOf(user)</code> before it pays a reward.</li>
<li><strong>Free campaigns for other teams:</strong> other hackathon projects can open a quest and send real Agent ID users to their own contracts.</li>
<li><strong>An AI helper</strong> that prepares each transaction, shows the preview and risks, and only goes ahead after the player says yes.</li>
<li><strong>A judges page</strong> with live on-chain evidence and a "try to be a bot" simulation that shows the bot gate in action.</li>
</ul>
{img(2, 'The ZeroBots app: Human Pass, check-in streak and live quests.')}
<h2>How it works</h2>
<p>Six contracts run on BNB Chain mainnet and are verified on BscScan: HumanPass, CheckIn, QuestRegistry, HumanScore, Badges and AgentIdVerifier. The website reads everything from the chain, so the numbers on the judges page are the real ones.</p>
<p>When I updated the entry on 9 December, 48 Agent ID wallets held a Human Pass.</p>
<h2>Result</h2>
<p>Submitted on 7 December and updated before the deadline on 9 December. ZeroBots is entered in the Pioneer and Innovation awards. Judging is still going on; I will update this post when the results are out.</p>
<h2>What I learned</h2>
<p>Building on mainnet from day one was the right call: every feature had to work with real wallets and real gas. The hardest part was not the contracts but getting real people to try them, so I spent a lot of time on onboarding and on making the app clear on a phone.</p>
<h2>Appendix</h2>
{links([('Website','https://zerobots.network'),('Live evidence for judges','https://zerobots.network/judges'),('Demo video','https://zerobots.network/demo'),('X','https://x.com/zero_bots')])}
<p>Contact: contact@zerobots.network</p>'''))

P.append(dict(slug='cognizant-open-agentic-web-zerobots',
 title='ZeroBots Agentic: an agent website that checks real people',
 summary='An open agentic website: other sites ask ZeroBots which wallets belong to real people before they pay a reward.',
 hack='Cognizant Open Agentic Web Challenge (Devpost)', result='submitted', tags='ai agents, agentic web, bnb chain, anti-bot',
 cover='02-cognizant-oaw.png', imgs=['02-agentic.png', '02-fairdrop.png'],
 html=f'''<h2>Introduction</h2>
<p>Airdrops, quest campaigns and on-chain votes are drained by sybil farms: one person, thousands of wallets. Projects that want to reward people, not scripts, end up building their own bot checks or trusting closed scoring APIs.</p>
<p>For Cognizant's Open Agentic Web challenge I turned ZeroBots into an <strong>open agentic website</strong>. Other websites, and their AI assistants, can now ask ZeroBots one question: is this wallet a real person?</p>
{img(1, 'ZeroBots Agentic: check any wallet, or ask the free AI assistant.')}
<h2>What I built</h2>
<ul>
<li><strong>An agent network</strong> that follows the Open Agentic Web MVP spec 0.3, with two agents: a guide and a sybil auditor that checks a list of up to 10 wallets and returns a table.</li>
<li><strong>A chat that runs in the visitor's browser.</strong> Visitors can chat right away for free (with rate limits), or use their own AI key, which never leaves their browser.</li>
<li><strong>Grounded actions</strong> on top of ZeroBots' real data: HumanScore lookup, a bot-mint simulation (nothing is signed), live quests and contract status.</li>
<li><strong>Fair Drop</strong>, a second website on a different domain. It is a demo airdrop claim list whose assistant asks ZeroBots, after the visitor approves, which wallets are verified humans, then marks each wallet on its own page.</li>
</ul>
{img(2, 'Fair Drop asks ZeroBots, another website, who is a real person, then marks the list.')}
<h2>Safety by design</h2>
<ul>
<li>Only public on-chain data is read.</li>
<li>The assistant cannot sign or send transactions.</li>
<li>Cross-site calls need the visitor's consent, and the card shows the exact request.</li>
<li>The only "write" fills a card on the page.</li>
</ul>
<h2>Result</h2>
<p>Submitted on 10 December 2026 on Devpost. Results are expected in January 2027.</p>
<h2>What I learned</h2>
<p>The hard part was letting visitors chat without a key while not opening a free AI endpoint to the whole internet. The fix was a narrow proxy that only accepts this agent network's own prompts, with per-visitor and daily limits.</p>
<h2>Appendix</h2>
{links([('Agent website','https://zerobots.network/agentic'),('Fair Drop demo','https://fairdrop.zerobots.network'),('Demo video','https://youtu.be/TPhwquJFEVI'),('Fair Drop code','https://github.com/zero-bots/fair-drop')])}'''))

P.append(dict(slug='atlassian-codegeist-launch-desk',
 title='Launch Desk: a Rovo agent for marketing launches',
 summary='From a one-page brief to a dated Jira launch plan, a readiness score and a status page, in three chat messages.',
 hack='Atlassian Codegeist 2026 (Devpost)', result='submitted', tags='atlassian, forge, rovo, ai agents, jira',
 cover='03-codegeist.png', imgs=['03-plan.jpg', '03-readiness.jpg', '03-page.jpg'],
 html=f'''<h2>Introduction</h2>
<p>Every product launch runs on the same scramble: the brief lives in Confluence, the work lives in Jira, and someone spends hours turning one into the other, then chasing people to find out if the launch is actually ready.</p>
<p>Launch Desk is my entry for Atlassian Codegeist 2026. It is a Forge app with a Rovo agent that connects the brief, the plan and the status, without leaving Jira.</p>
<h2>What it does</h2>
<ul>
<li><strong>Create a launch plan:</strong> reads a campaign brief (chat text or a Confluence page) and creates a Jira epic with dated tasks, worked back from the launch day. Extra tasks are added when the brief mentions a webinar, press, paid ads, video, partners or localization. Owners written in the brief are matched to Jira users.</li>
<li><strong>Readiness check:</strong> scores the launch 0–100 and lists overdue, blocked and unassigned tasks, with a next step for each risk.</li>
<li><strong>Post status:</strong> writes the summary as a comment on the epic or as a new Confluence page.</li>
</ul>
{img(1, 'The agent turns a brief into a dated plan and asks before it writes anything.')}
{img(2, 'Readiness check: a score and the risks behind it.')}
<h2>How I built it</h2>
<p>Forge modules: a Rovo agent, three actions, an MCP server module and a Jira project page in UI Kit. The planning and scoring logic is plain code with unit tests, so the agent handles the conversation and the code handles the numbers. All Jira and Confluence calls run as the user, so people only see and change what their own permissions allow.</p>
{img(3, 'The Launch Desk project page in Jira: timeline, readiness and a "Post status" button.')}
<h2>Result</h2>
<p>Submitted on Devpost on 10 December 2026. Results come after judging.</p>
<h2>What I learned</h2>
<p>Rovo agents work best when the actions are small, predictable and explain themselves. Keeping every point of the readiness score tied to a real Jira task made it easy to trust.</p>
<h2>Appendix</h2>
{links([('Demo video','https://youtu.be/LpnofK-h_kQ'),('Code (MIT)','https://github.com/zero-bots/launch-desk')])}'''))

P.append(dict(slug='long-tail-token-scout',
 title='Token Scout: is this Solana token safe to touch?',
 summary='An AI agent that checks a Solana token with CoinGecko and on-chain data, and cites every number it writes.',
 hack='Superteam × CoinGecko Long Tail Hackathon (AI Agents track)', result='submitted', tags='solana, coingecko, ai agents, security',
 cover='04-longtail-token-scout.png', imgs=['04-risky.png', '04-sources.png'],
 html=f'''<h2>Introduction</h2>
<p>Before buying a new token, people want the facts that matter in one place: can more supply still be minted, can wallets be frozen, how thin is the liquidity, who holds the supply, and is anyone selling. Usually that means ten tabs.</p>
<p>Token Scout is my entry for the Superteam × CoinGecko Long Tail hackathon, AI Agents track. Paste a token address or ticker and an agent answers in seconds, with sources.</p>
<h2>What the agent does</h2>
<ul>
<li>Finds the token and lists copycat tokens with the same ticker.</li>
<li>Gathers CoinGecko market and on-chain data and reads the token's mint account on Solana.</li>
<li>Flags risks with fixed rules: live mint or freeze authority, thin liquidity, holder concentration, honeypot signs, very new pools and more.</li>
<li>Checks holder wallets for shared funders, same-block buys and brand-new wallets, plus LP burned or locked.</li>
<li>Writes a short memo. Every number in it carries an ID that links to the raw data, and a checker rejects any draft with a number that is not in the facts.</li>
</ul>
{img(1, 'A brand-new token: several red flags at once.')}
{img(2, 'Every number has an ID and a source anyone can click.')}
<h2>Result</h2>
<p>Submitted on 10 December 2026 and improved in later rounds (safety score, holder bubble map, Telegram bot, API and MCP server). Winners are announced on 22 December.</p>
<h2>What I learned</h2>
<p>An AI memo is only useful if people can check it. Making the model copy numbers from a numbered list, and refusing anything else, turned the AI from a risk into a helper.</p>
<h2>Appendix</h2>
{links([('Live app','https://scout.zerobots.network'),('Demo video','https://youtu.be/84gb_l0JV_s'),('Code','https://github.com/zero-bots/token-scout'),('Telegram bot','https://t.me/ZeroBotsScoutBot')])}'''))

P.append(dict(slug='long-tail-swap-receipt',
 title='Swap Receipt: what did your Solana swaps really cost?',
 summary='Paste a wallet and get a receipt for every swap: price vs market, fees, tips and sandwich checks.',
 hack='Superteam × CoinGecko Long Tail Hackathon (Trading track)', result='submitted', tags='solana, coingecko, trading, mev',
 cover='05-longtail-swap-receipt.png', imgs=['05-receipt.png', '05-telegram.png'],
 html=f'''<h2>Introduction</h2>
<p>When you swap a token, the app shows one number. The real cost is hidden: price impact, slippage, priority fees, tips, and sometimes a bot that sandwiched your trade.</p>
<p>Swap Receipt is my second Long Tail entry, in the Trading track. It is a new project, written during the hackathon.</p>
<h2>What a receipt shows</h2>
<ul>
<li><strong>Price vs market:</strong> each side of the swap is priced with the CoinGecko 1-minute candle of that minute.</li>
<li><strong>Fees and tips:</strong> network fee, priority fee and Jito tip, read from the transaction.</li>
<li><strong>Sandwich check:</strong> nearby pool trades in the same slots, with the bot's legs linked.</li>
<li><strong>Execution score 0–100</strong>, with every deduction listed, plus rent you can reclaim from empty accounts.</li>
<li><strong>"Check the math":</strong> each step of the calculation with its source, so anyone can redo it by hand.</li>
</ul>
{img(1, 'A receipt for every recent swap, with sources.')}
<h2>Before you swap</h2>
<p>Pick a token and an amount, and the app looks at recent trades in the top pools to suggest a slippage limit and the pool with the lowest typical cost.</p>
{img(2, 'The Telegram bot sends daily reports and sandwich alerts.')}
<h2>Result</h2>
<p>Submitted on 12 December 2026. Winners are announced on 22 December.</p>
<h2>What I learned</h2>
<p>Inside one Solana slot the order of trades is not public, so some findings can only be hints. Labelling them honestly as "likely" or "hint" mattered more than making them look certain.</p>
<h2>Appendix</h2>
{links([('Web app','https://receipt.zerobots.network'),('Demo video','https://youtu.be/HcfPpwu4pns'),('Code','https://github.com/zero-bots/swap-receipt'),('Telegram bot','https://t.me/ZeroBotsReceiptBot')])}'''))

P.append(dict(slug='apart-research-agent-attribution',
 title='Who is steering the agent? Attribution by timing',
 summary='A research sprint: telling human-steered AI agents from automated ones using only the timing of their steps.',
 hack='Apart Research: Rogue AI Early Warning & Attribution Hackathon', result='submitted', tags='ai safety, research, attribution, agents',
 cover='06-apart-attribution.png', imgs=['06-fig1.png', '06-fig2.png', '06-fig3.png'],
 html=f'''<h2>Introduction</h2>
<p>When an AI agent shows up in an incident, the first question is: is a person steering it? Content-based detectors can't tell, because the model writes everything the outside world sees.</p>
<p>For Apart Research's Rogue AI Early Warning &amp; Attribution hackathon (11–13 December 2026) I tested a signal that ignores content completely: the <strong>timing</strong> between an agent finishing a step and the next instruction it gets.</p>
<h2>What I did</h2>
<ul>
<li>Used AgentLogs, 636K public cloud-agent sessions on GitHub, and extracted 281K "agent finished → next request" cycles from 16.7K pseudonymised accounts.</li>
<li>Labelled each cycle by its trigger channel (human interface vs programmatic). The timing features never see this label.</li>
<li>Replayed real agent output times through simulated controllers to get ground truth for autonomy and for evasion.</li>
</ul>
{img(1, 'Delay between an agent finishing and the next steering request.')}
<h2>Results</h2>
<ul>
<li>Ten timing features separate the two groups with ROC-AUC 0.77 (95% CI 0.75–0.80), above a reply-delay baseline (0.73).</li>
<li>Scheduled and event-driven controllers are caught after 3–5 cycles (AUC ≥ 0.96).</li>
<li>A controller that copies human delays is missed by a detector that hasn't seen it (AUC 0.50) but caught by one that has (0.83).</li>
<li>Adding a sleep schedule defeats every detector I trained (AUC 0.33–0.48).</li>
</ul>
{img(2, 'How early the signal works against simple controllers.')}
{img(3, 'Which timing features matter most.')}
<h2>Takeaway</h2>
<p>Causal timing is a cheap, early, content-free first filter. Capable agents that imitate humans still need attestation and challenges at chokepoints.</p>
<h2>Result</h2>
<p>Report submitted on 12 December 2026 (Track 3). Results come after review.</p>'''))

P.append(dict(slug='cortensor-spam-sentry',
 title='Spam Sentry: bot-spam triage for GitHub repos',
 summary='An agent that scores new GitHub issues and PRs for bot spam with checkable reasons. Read-only; a human decides.',
 hack='Cortensor Hackathon #5', result='submitted', tags='ai agents, github, open source, local ai',
 cover='07-cortensor-spam-sentry.png', imgs=['07-how.png'],
 html=f'''<h2>Introduction</h2>
<p>Airdrop bait, copy-paste issues from fresh accounts and waves of "Update README.md" pull requests cost open-source maintainers time every week.</p>
<p>Spam Sentry is my entry for Cortensor Hackathon #5, built on the OpenMinion Python SDK. It reads the newest issues and PRs of a repo, scores each one with signals a person can check, and an agent writes a short note on what to look at first.</p>
<h2>How it works</h2>
<ul>
<li><strong>The numbers come from code, not from the model.</strong> Plain Python scores bait words, link shorteners, account age, bursts from one author, copied text and generic one-file PRs.</li>
<li><strong>The model explains, it does not score.</strong> The report table is built from the tool's own output, so a model mistake can never turn a real contributor into "spam".</li>
<li><strong>Read-only.</strong> It never labels, closes or comments. A maintainer decides.</li>
<li><strong>Runs on a small local model</strong> (qwen2.5 3B through Ollama), so there is no API key and no cost.</li>
</ul>
{img(1, 'Read, score, explain: code computes, the model explains, a maintainer decides.')}
<h2>Result</h2>
<p>Submitted on 12 December 2026 as a pull request to Cortensor's community projects repo, together with SDK feedback for the OpenMinion team.</p>
<h2>What I learned</h2>
<p>Small local models are good enough to explain, but not to count. Splitting the job, code for numbers and the model for words, made the tool reliable on a 3B model.</p>
<h2>Appendix</h2>
{links([('Website','https://sentry.zerobots.network'),('Code','https://github.com/zero-bots/spam-sentry'),('Submission','https://github.com/cortensor/community-projects/pull/170')])}'''))

P.append(dict(slug='gnome-tavern-vouchbook',
 title='Vouchbook: a human web of trust on Gno.land',
 summary='Real people vouch for real people. Any Gno realm can ask IsTrusted(addr) to keep bot farms out.',
 hack='Gno.land Gnome Tavern', result='submitted', tags='gno.land, go, web of trust, anti-bot',
 cover='08-gnome-vouchbook.png', imgs=['08-how.png', '08-webapp.png'],
 html=f'''<h2>Introduction</h2>
<p>Bots are cheap. People who vouch for each other are not. Vouchbook is my entry for Gno.land's Gnome Tavern hackathon: an on-chain web of trust that any Gno realm can check with one call.</p>
<h2>How it works</h2>
<ul>
<li>A person vouches for another address. Each address has 3 vouches to give and cannot vouch for itself.</li>
<li>Trust flows only from a few seed addresses. You are trusted when 2 trusted people vouch for you.</li>
<li>So a ring of new accounts vouching for each other never becomes trusted, however big it is.</li>
<li>Any realm can use it: <code>vouchbook.IsTrusted(addr)</code>, <code>Hops(addr)</code>, <code>Vouchers(addr)</code>.</li>
</ul>
{img(1, 'Trust flows out from the seeds; a bot ring stays untrusted.')}
<h2>What I built</h2>
<ul>
<li>The Vouchbook realm and <strong>humanpoll</strong>, a poll only trusted people can vote in, both live on the Gno testnet (onyx-1).</li>
<li>A web app with live chain data, an address check and a clearly labelled demo mode that simulates a network in the browser.</li>
</ul>
{img(2, 'The Vouchbook web app.')}
<h2>Result</h2>
<p>Submitted on DoraHacks on 13 December 2026. The mainnet deploy is planned before the deadline on 18 December.</p>
<h2>What I learned</h2>
<p>Gno feels like writing plain Go for a blockchain, which made the trust graph code short and easy to test.</p>
<h2>Appendix</h2>
{links([('Web app','https://vouchbook.zerobots.network'),('Demo video','https://youtu.be/ASIN4c9AICI'),('Code','https://github.com/zero-bots/vouchbook')])}'''))

P.append(dict(slug='stellar-orbit-trust',
 title='Orbit Trust: a web of trust on Stellar Soroban',
 summary='Real people vouch for real people, so airdrops and polls can keep bot farms out with one contract call.',
 hack='Stellar Hacks: Full Orbit (DoraHacks)', result='building', tags='stellar, soroban, rust, anti-bot',
 cover='09-stellar-orbit-trust.png', imgs=[],
 html=f'''<h2>Introduction</h2>
<p>Airdrops, polls and quests get drained by bot farms: one person, hundreds of wallets. Orbit Trust is my entry for Stellar Hacks: Full Orbit. It brings the web-of-trust idea from my Vouchbook project to Stellar, written fresh in Rust for Soroban during this hackathon.</p>
<h2>How it works</h2>
<ul>
<li>A few seed accounts are trusted. Any account becomes trusted once 2 trusted accounts vouch for it.</li>
<li>Each account can hold only 3 active vouches and can take a vouch back to use the slot elsewhere.</li>
<li>Bots can vouch for each other all day, but trust only flows out from the seeds, so a bot ring stays untrusted.</li>
<li>Other contracts need one call: <code>is_trusted(addr)</code>.</li>
</ul>
<h2>Progress so far</h2>
<ul>
<li>Three contracts on Stellar testnet: the trust contract, a trusted-only airdrop and a human poll.</li>
<li>11 tests pass, including attacks: a dense bot ring, a 30-bot farm with one trusted insider, removing a seed, and wrong signatures.</li>
<li>A web app with the Freighter wallet, a live trust graph and a labelled demo mode.</li>
</ul>
<h2>Next</h2>
<p>A short demo video and the final submission before the deadline on 30 December. I will update this post with the result.</p>
<h2>Appendix</h2>
{links([('Code','https://github.com/zero-bots/orbit-trust'),('Web app','https://orbit.zerobots.network')])}'''))

json.dump(P, open('/home/claude/pub/posts.json', 'w'), ensure_ascii=False)
print(len(P))

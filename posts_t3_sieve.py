import json, os
D = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(D, 'posts.py')).read().split('P = []')[0])
P = [dict(slug='terminal-3-human-pass',
 title='Human Pass: a private human check for AI agents',
 summary='An AI agent asks one question and gets yes or no. It never sees the wallet, the score or a name.',
 hack='Terminal 3 Build+Scale Agent Micro Grant (DoraHacks)', result='building', tags='terminal 3, ai agents, privacy, tee, bnb chain',
 cover='12-t3-human-pass.png', imgs=['12-hero.png', '12-proof.png'],
 html=f'''<h2>Introduction</h2>
<p>AI agents are starting to pay out rewards, sell things and run communities. Before they do, many of them need to know one thing: is there a real person behind this account? Today the usual answer is to hand over everything, like the wallet, its history, a score or an ID.</p>
<p><strong>Human Pass</strong> is my entry for the Terminal 3 Build+Scale Agent Micro Grant. It answers that one question and shares nothing else.</p>
{img(1, 'Human Pass: the agent gets yes or no, and nothing else.')}
<h2>What I built</h2>
<ul>
<li><strong>A private pass:</strong> ZeroBots already checks which BNB Chain wallets passed its bot checks. Human Pass stores that result in a private map on Terminal 3, inside a secure enclave (TEE).</li>
<li><strong>One question for agents:</strong> an agent the user allows calls <code>check</code> and gets booleans back. It can't read the wallet or the score.</li>
<li><strong>Clear permissions:</strong> only the ZeroBots issuer can write a pass, and only for a user who allowed it. An agent that tries is refused with a 403.</li>
<li><strong>An expiry date:</strong> a pass ends after 30 days, and it can be revoked earlier.</li>
<li><strong>A path for Binance Agentic Wallets:</strong> these wallets can't sign messages, so the user proves ownership by sending an exact tiny amount of BNB to themselves.</li>
</ul>
<h2>Does it work?</h2>
<p>Yes, on testnet. On 22 December 2026 I ran the full flow: allow the issuer and the agent, issue the pass, and the agent's check says yes. The agent then tries to issue a pass and is refused. After the pass is revoked, the same check says no.</p>
{img(2, 'The recorded testnet run. The user in this run is my own test account.')}
<h2>What is still waiting</h2>
<p>There are <strong>no real users yet</strong>. A new user needs 10,000 test credits available before the first permission, although only about 440 are spent. I tested the full email sign-up with a test account of my own and it worked, but my balance can't cover real users. The sign-up page is online and paused until Terminal 3 adds credits.</p>
<h2>Result</h2>
<p>In progress. The deadline is 24 December 2026. I will update this post after I submit and again when the results are out.</p>
<h2>What I learned</h2>
<p>The privacy part was easier than the onboarding part. Writing a contract that only says yes or no took less work than finding a way for a brand-new user to get started without holding any credits. Next time I would test the first minute of a new user before anything else.</p>
<h2>Appendix</h2>
{links([('Website','https://t3.zerobots.network'),('Sign-up page (paused)','https://t3app.zerobots.network'),('Code','https://github.com/zero-bots/t3-human-pass'),('ZeroBots','https://zerobots.network')])}
<p>Contact: contact@zerobots.network</p>'''),
dict(slug='bittensor-sybil-sieve',
 title='Sybil Sieve: a Bittensor subnet that hunts bot wallets',
 summary='Miners compete to find bot wallets. Validators grade them against answers the miners cannot see.',
 hack='2026 Bittensor Global Hackathon (HackQuest)', result='building', tags='bittensor, subnet, anti-bot, sybil detection, python',
 cover='14-sybil-sieve.png', imgs=['14-hero.png', '14-weights.png', '14-difficulty.png', '14-proof.png'],
 html=f'''<h2>Introduction</h2>
<p>Airdrops and quests pay per wallet, so bot farms show up with hundreds of wallets each. A fixed set of rules catches them for a while, then the farms adapt.</p>
<p><strong>Sybil Sieve</strong> turns bot detection into an open competition on Bittensor. Miners look at wallet activity and return the chance that each wallet is a bot, plus a reason. Validators grade the answers, and better models earn more.</p>
{img(1, 'Sybil Sieve: a subnet that keeps catching bot wallets.')}
<h2>How it works</h2>
<ul>
<li><strong>Hidden answers:</strong> in every batch, 40% of the wallets are planted and scored now, 40% are scored three rounds later, and 20% are never scored. Miners can't tell which is which.</li>
<li><strong>Hard cases:</strong> some groups of real people were funded by one wallet, so "same funder" alone is not enough to call someone a bot.</li>
<li><strong>Copying doesn't pay:</strong> nearly identical answers share one reward, and it goes to the miner with the best record from before the copying started.</li>
<li><strong>Weak answers don't add up:</strong> rewards halve with each rank, so a crowd of worse miners can't out-earn the best one together.</li>
</ul>
<h2>The local run</h2>
<p>One validator and 11 miners exchanged signed requests for 40 rounds, 6,400 wallet labels in total. The wallets are synthetic, made by a generator; the signing and scoring code is the same code the testnet version uses.</p>
<ul>
<li>The best honest model earned <strong>0.717</strong> of the weight.</li>
<li>The baseline and its two exact copies were caught as copies in <strong>40 of 40</strong> rounds.</li>
<li>All 7 cheating or weak miners together earned <strong>0.0495</strong>.</li>
</ul>
{img(2, 'Final weights after 40 rounds.')}
<p>When the farms get harder to spot, the gap grows: at the highest difficulty the graph model scores 0.902 and the baseline 0.623.</p>
{img(3, 'Harder farms separate better models from weaker ones.')}
<h2>Proof on a local chain</h2>
<p>I also ran the real miner and validator code against a local Bittensor chain: 17 rounds, with weights written to the chain 5 times. Reading the weights back from the chain gives the same numbers. Anyone can recompute all 5 sets from the published round files with one command, and changing one miner's answers makes the check fail. This is a local chain with test accounts, not the public testnet.</p>
{img(4, 'Weights sent and weights read back from the local chain.')}
<h2>First test on real data</h2>
<p>On 23 December 2026 I tried the same models on three short windows of public USDT transfers on BNB Chain. They did <strong>worse than a coin flip</strong> (AUC 0.25 to 0.46, where 0.5 is random). My guess is that they mistake exchange withdrawal batches for farms, but I have not checked that yet. The label I used is also rough. Real chains are much harder than generated wallets, which is a good reason to open the problem to many miners.</p>
<h2>What is not solved yet</h2>
<ul>
<li><strong>Testnet:</strong> the subnet is not registered yet. The code connects to testnet, and I am waiting for test TAO.</li>
<li><strong>Noisy copies:</strong> exact copies are always caught, but copies with enough random noise mostly slip through and earn up to about 1.8 times a single miner's reward. They still earned less than the best model in my tests.</li>
<li><strong>New miners:</strong> a brand-new leader with no history can still lose its reward to an older miner that copies it from the first round.</li>
<li><strong>Real data:</strong> the models and the label both need work before real wallets can be scored fairly.</li>
</ul>
<h2>Result</h2>
<p>In progress. The final deadline is 19 January 2027. I will update this post when the subnet is on testnet and when the results are out.</p>
<h2>What I learned</h2>
<p>Designing the reward is harder than writing the model. Every rule I added opened a new way to cheat, so I wrote the cheaters myself and let them play in the same run.</p>
<h2>Appendix</h2>
{links([('Website','https://sieve.zerobots.network'),('Code','https://github.com/zero-bots/sybil-sieve'),('Localnet proof','https://github.com/zero-bots/sybil-sieve/blob/HEAD/docs/LOCALNET.md'),('Full results','https://github.com/zero-bots/sybil-sieve/blob/HEAD/results/SUMMARY.md')])}
<p>Contact: contact@zerobots.network</p>''')]
if __name__ == '__main__':
    json.dump(P, open('posts_t3_sieve.json', 'w'), ensure_ascii=False)

import json, os, sys
D = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(D, 'posts.py')).read().split('P = []')[0])
T = json.load(open(sys.argv[1] if len(sys.argv) > 1 else '/home/claude/deck/numbers.json'))
P = [dict(slug='dubai-create-ai-agents-rafira',
 title='Rafira: an AI agent for legal giveaways in Dubai',
 summary='A shop owner writes one message about a prize. Rafira finds the permit, writes the terms and checks the entries.',
 hack='Create AI Agents Championship (Dubai)', result='building', tags='ai agents, dubai, small business, claude',
 cover='15-rafira.png', imgs=['15-screens.png'],
 html=f'''<h2>Introduction</h2>
<p>A café in Dubai wants to give away a free brunch on Instagram. It sounds simple, but a prize draw there needs a permit, and an official has to be present at the draw. Skipping the permit, drawing alone and handing over the prize late can add up to AED 25,000 in listed fines. The permit for one raffle draw is AED 1,000.</p>
<p><strong>Rafira</strong> is my entry for the Create AI Agents Championship in Dubai. It helps a shop run the whole giveaway the legal way.</p>
<h2>What I built</h2>
<ul>
<li><strong>A plan from one message:</strong> the owner describes the prize in their own words. Rafira names the permit, adds up the fee and shows the row of the official table it comes from.</li>
<li><strong>Terms:</strong> it writes the campaign terms for the owner to read and approve.</li>
<li><strong>An entry check:</strong> repeated phones, emails and receipts are marked. The owner keeps or removes each doubtful one.</li>
<li><strong>A locked draw:</strong> it opens only with a permit number, an approved list and the name of the official who is present.</li>
<li><strong>A closing report</strong> with the winner, the counts and the time of every approval.</li>
</ul>
{img(1, 'Real screens from the app. The shop and all entrants are made up.')}
<h2>Who decides what</h2>
<p>The AI talks to the owner and writes the plan and the terms. Fixed code holds the fee table, marks the repeats and locks each step. Only the owner can approve, so a clever message can't talk the agent past a step. The AI sees entry counts, never names or phone numbers.</p>
<h2>Does it work?</h2>
<ul>
<li><strong>The agent:</strong> 20 tasks, each run three times with the real model. {T["main"]} passed, at about USD {T["cost"]} of AI per task. On eight tasks kept out of tuning, also run three times, {T["holdout"]} passed.{T.get("post","")}</li>
<li><strong>The entry check:</strong> on 5,000 made-up entries it caught 704 of 821 repeats and marked none of the 4,179 genuine entrants as a certain repeat. It sent 493 genuine entrants to the owner for a second look.</li>
</ul>
<p>The first versions were worse. The agent passed 54 of 60 because it kept asking for optional details instead of writing the terms. The entry check sent 903 genuine entrants to review because many people share a common name. Both are fixed.</p>
<h2>What is not proven yet</h2>
<p>No shop owner has used Rafira in a real campaign yet. The fee table is from 2011, so today's amounts must be confirmed with Dubai's Department of Economy and Tourism (DET). Rafira covers mainland Dubai only, and it is not legal advice.</p>
<h2>Result</h2>
<p>In progress. The deadline is 4 January 2027. I will update this post when the entry is in and when the results are out.</p>
<h2>What I learned</h2>
<p>The hard part was deciding what the AI should not do. Once the fees, the repeat check and the approvals moved into plain code, the agent got simpler and easier to trust.</p>
<h2>Appendix</h2>
{links([('Website','https://rafira.zerobots.network'),('Try it','https://rafira.zerobots.network/app'),('Pitch deck','https://rafira.zerobots.network/deck'),('Fee table','https://dlp.dubai.gov.ae/Legislation%20Reference/2011/Executive%20Council%20Resolution%20No.%20%2813%29%20of%202011.html')])}
<p>Contact: contact@zerobots.network</p>'''),
dict(slug='elysium-precompiles-melora',
 title='Melora: fair token launches on Elysium',
 summary='The first minutes of a token launch often go to the fastest software. Melora is for the people who show up in person.',
 hack='Elysium Precompiles Hackathon by Kinetiq (TAIKAI)', result='building', tags='elysium, hyperliquid, token launch, defi',
 cover='16-melora.png', imgs=[],
 html=f'''<h2>Introduction</h2>
<p>When a new token opens for sale, the first minutes often go to whoever runs the fastest software, or the most wallets. Everyone else buys later and pays more.</p>
<p><strong>Melora</strong> is my project for the Elysium Precompiles Hackathon by Kinetiq. Elysium is a new network that settles to Hyperliquid. The goal is a token sale that treats people fairly, on a phone, without needing to be fast.</p>
<h2>Where it stands</h2>
<ul>
<li><strong>Done:</strong> registration, research on the network and the other projects, the name, the logo, the website and the first screen designs.</li>
<li><strong>Not started:</strong> the product code. Only work from the build window counts, so I start on 21 January 2027.</li>
</ul>
<p>The phone screen in the cover is a design with demo data. There is no app to use yet, and Melora has no token. If someone offers you one, it is not from this project.</p>
<h2>Timeline</h2>
<ul>
<li><strong>21 January 2027:</strong> the build window opens.</li>
<li><strong>5 February 2027:</strong> the app, the code and a demo video are due.</li>
<li><strong>15 February 2027:</strong> results.</li>
</ul>
<h2>Result</h2>
<p>In progress. I will explain how it works and add the demo when it is built.</p>
<h2>Appendix</h2>
{links([('Website','https://melora.zerobots.network'),('Hackathon','https://taikai.network/en/kinetiq/hackathons/ElysiumPrecompilesHackathon')])}
<p>Contact: contact@zerobots.network. Independent work, not run or endorsed by Kinetiq or Hyperliquid.</p>''')]
if __name__ == '__main__':
    json.dump(P, open('/home/claude/kh/posts.json', 'w'), ensure_ascii=False)

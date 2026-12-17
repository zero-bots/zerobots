import json
def img(n, cap):
    return f'<p><img src="{{I{n}}}" alt="{cap}"></p><p><em>{cap}</em></p>'
def code(s):
    return '<pre><code>' + s.replace('&','&amp;').replace('<','&lt;').replace('>','&gt;') + '</code></pre>'

html = f'''<p>In December I built <a href="https://scout.zerobots.network">Token Scout</a> for the CoinGecko × Superteam Long Tail hackathon. You paste a Solana token, and in a few seconds an AI agent tells you whether it is safe to touch, with a source link on every number. I built it alone, in about a week.</p>
<p>This post is the guide I wish I had on day one: which data I used, why, what I threw away, and the one design rule that made the AI part trustworthy.</p>
{img(1, 'Token Scout: a verdict, a safety score and a memo where every number links to its source.')}

<h2>The problem I wanted to solve</h2>
<p>When a new token appears in a group chat, someone always asks "is this a rug?". To answer properly you need ten tabs: the price and liquidity, who holds the supply, whether more tokens can still be minted, whether wallets can be frozen, whether the liquidity is locked, whether anyone is actually selling. Most people skip it and buy.</p>
<p>I wanted one page that collects those facts, flags the dangerous ones, and explains them in plain words, without making anything up.</p>

<h2>The stack, and why each piece is there</h2>
<h3>1. CoinGecko onchain API: the market and holder data</h3>
<p>This was the core. GeckoTerminal's onchain endpoints, through the CoinGecko API, gave me almost everything about the market in a handful of calls:</p>
<ul>
<li><strong>Pool search</strong> to turn a ticker into a mint address (deepest liquidity wins) and to find copycat tokens with the same ticker.</li>
<li><strong>Token data and token info</strong>: price, liquidity, volume, holder count and distribution, a honeypot flag, developer holding, trust score.</li>
<li><strong>Pools, trades and OHLCV</strong>: pool age, buys vs sells, who is trading, and a 30-day chart.</li>
<li><strong>Top holders and top traders</strong> with the Analyst key from the hackathon.</li>
</ul>
<p>Why CoinGecko and not scraping a DEX screener? Three reasons. It covers every major Solana DEX in one format, so I didn't write one parser per DEX. It has holder and trade data that would take an indexer to build myself. And every endpoint also has a <strong>keyless public URL</strong>, which turned out to matter a lot (see below).</p>
<p>One small decision I'm glad I made: the server switches between the Pro, Demo and keyless plans with one environment variable, so the app still runs for anyone who clones it without a key.</p>
{code("""// lib/sources.js (simplified)
if (PLAN === "pro" && KEY)  -> pro-api.coingecko.com, header x-cg-pro-api-key
if (PLAN === "demo" && KEY) -> api.coingecko.com,     header x-cg-demo-api-key
else                        -> public endpoints, no key""")}

<h3>2. Solana RPC: the facts only the chain knows</h3>
<p>Market data can't tell you what the token program allows. For that I read the chain directly:</p>
<ul>
<li><code>getAccountInfo</code> on the mint: is the <strong>mint authority</strong> still live (more supply can be printed), is there a <strong>freeze authority</strong> (your wallet can be frozen), and for Token-2022, things like transfer fees, permanent delegates and transfer hooks.</li>
<li><code>getTokenLargestAccounts</code> and wallet history: who first funded each big holder, which wallets got the token in the same block (a bundle), which wallets are only days old.</li>
<li>The pool account itself, to see how much liquidity was <strong>burned, locked or still sitting in a wallet</strong>.</li>
</ul>
<p>Lesson learned: the free public RPC endpoint rate-limits you fast once you start reading holder histories. A free Helius key fixed it. If you build anything that walks wallet history, plan for your own RPC from day one.</p>

<h3>3. Jupiter quotes: "can I actually sell this?"</h3>
<p>A token can look fine and still be impossible to sell. Jupiter quotes for selling $100, $1,000 and $10,000, plus a simulated sell transaction (nothing signed, nothing sent), answer that question with real routing instead of guesses.</p>

<h3>4. Claude for the memo, with a leash</h3>
<p>The written memo comes from a small, fast model (Claude Haiku). But the model is the <em>last</em> step, not the brain. That is the most important decision in the whole project, so it gets its own section.</p>

<h2>The rule that made the AI trustworthy</h2>
<p>A due-diligence tool that invents one number is worse than no tool. So I split the work:</p>
<ol>
<li><strong>Code collects facts and numbers every one of them</strong>: F1, F2, F3… each with the public URL it came from.</li>
<li><strong>Fixed rules decide the risks</strong> (live mint authority, thin liquidity, top-10 concentration, no sells, and so on). The model can't add or remove a flag.</li>
<li><strong>The model only writes the memo</strong>, and must copy every number exactly, with its [F#] tag.</li>
<li><strong>A checker reads the draft.</strong> If any number isn't in the facts, or a line with a number has no citation, the draft is rejected and the model gets one retry. If it fails again, the page shows a plain rule-based memo instead.</li>
</ol>
{code("""// lib/memo.js (simplified)
for each line of the memo:
  numbers = all numbers in the line
  if a number is not in the facts      -> reject
  if numbers but no [F#] citation      -> reject""")}
{img(2, 'Every fact has an ID and a source link anyone can click.')}
<p>The source links use the keyless public endpoints on purpose. A reader can click any number and see the raw JSON, and my API key never reaches the browser. That's the "every number links to its source" promise, and it's only possible because CoinGecko serves the same data publicly.</p>

<h2>What I built after real people tried it</h2>
<p>I posted the first version on X on 10 December. The replies changed the roadmap within a day. People didn't ask for prettier charts; they asked: <em>"are the top wallets connected?"</em> and <em>"is the LP locked?"</em>. So on 11 December I added wallet clusters (same funder, same-block buys, fresh wallets), LP burned/locked status, a bubble map and a safety score from 0 to 100.</p>
{img(3, 'A brand-new token: several red flags at once.')}
<p>Later I added a Telegram bot, a Chrome extension, a JSON API and an MCP server, so other agents can call Token Scout too. Each one reused the same scout function, which is why it was quick.</p>

<h2>What I tried and dropped</h2>
<ul>
<li><strong>Pump.fun bonding-curve progress in %.</strong> The curve settings changed over time, so my percentage was sometimes wrong. I now show only "graduated or not" and the SOL still in the curve. A wrong number is worse than a missing one.</li>
<li><strong>Typing a ticker and taking the first match.</strong> Early on, typing a popular ticker could pick a fake copy. Now tokens listed on CoinGecko win, and look-alikes are listed as a warning.</li>
<li><strong>Smart-money labels and X account age.</strong> Both need paid datasets. I wrote them down under "not built" in the README instead of faking them.</li>
</ul>

<h2>If you are building something similar</h2>
<ul>
<li><strong>Start from a market data API, not from raw chain data.</strong> CoinGecko onchain gave me pools, holders and trades on day one; the chain reads filled the gaps it can't cover.</li>
<li><strong>Keep the model away from the numbers.</strong> Let code compute, let rules judge, let the model explain, and check its work.</li>
<li><strong>Never let one source kill the result.</strong> Each call in Token Scout retries on 429 or 5xx, then is skipped and marked in the visible "Agent steps" trace. But if the market source itself fails, the scout stops and says so, instead of reporting "no risks".</li>
<li><strong>Ship early and listen.</strong> My best features came from replies to a single post.</li>
</ul>

<h2>Try it</h2>
<ul>
<li><strong>Live app:</strong> <a href="https://scout.zerobots.network">scout.zerobots.network</a></li>
<li><strong>Code (MIT):</strong> <a href="https://github.com/zero-bots/token-scout">github.com/zero-bots/token-scout</a></li>
<li><strong>Demo video:</strong> <a href="https://youtu.be/84gb_l0JV_s">youtu.be/84gb_l0JV_s</a></li>
<li><strong>Telegram bot:</strong> <a href="https://t.me/ZeroBotsScoutBot">@ZeroBotsScoutBot</a></li>
</ul>
<p>Data provided by <a href="https://www.coingecko.com">CoinGecko</a>; on-chain data by <a href="https://www.geckoterminal.com">GeckoTerminal</a>. Not financial advice: rules over public data can miss things.</p>'''

P = [dict(slug='building-token-scout-coingecko-solana',
  title='How I built Token Scout: an AI agent that cites every number',
  summary='The stack behind my Solana token checker: CoinGecko onchain data, Solana RPC, Jupiter, and an AI that is never allowed to make up a number.',
  tags='solana, coingecko, ai agents, build story',
  cover='11-token-scout-story.png', imgs=['04-result.png', '04-sources.png', '04-risky.png'], html=html)]
json.dump(P, open('/home/claude/pub/posts.json', 'w'), ensure_ascii=False)
print(len(html))

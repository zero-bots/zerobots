import json
exec(open('posts.py').read().split('P = []')[0])
P=[dict(slug='bytex-trading-engine-atr-snapback',
 title='Bytex Lab: a run report and a new trading strategy',
 summary='I ran the open-source Bytex trading engine end to end, wrote down every number, and added a community strategy.',
 hack='Bytex Open-Source Trading Engine Hackathon (DoraHacks)', result='submitted', tags='trading, open source, backtest, dotnet',
 cover='10-bytex.png', imgs=['10-hero.png','10-exchanges.png','10-strategy.png'],
 html=f'''<h2>Introduction</h2>
<p>Bytex is an open-source trading engine written in .NET. Its hackathon on DoraHacks rewards real contributions that the maintainers accept, like run reports and community strategies.</p>
<p>My entry has two parts: a <strong>run report</strong> that runs the whole engine from a clean copy and writes down every number, and a <strong>new community strategy</strong>, "ATR flush snapback", backtested on the engine itself.</p>
{img(1, 'Bytex Lab: every figure on the page comes from real runs.')}
<h2>The run report</h2>
<p>A clean copy of the main branch, run on 16 December 2026 and posted as issue #2043:</p>
<ul>
<li><strong>Build:</strong> 0 errors, 0 warnings, 19.4 s.</li>
<li><strong>Full test suite:</strong> 6,206 passed, 0 failed, 23 skipped, in 10 min 29 s.</li>
<li><strong>Live checks:</strong> 65 of 65 passed across 8 exchanges (Binance, Bybit, OKX, KuCoin, Kraken, Bitget, Gate, Hyperliquid), using public data only, no API keys.</li>
<li><strong>EMA cross example:</strong> the same output on two different days, so the backtest is repeatable.</li>
</ul>
{img(2, '8 exchanges checked live.')}
<p>Nothing failed. I also sent the maintainers four small suggestions: the live check prints nothing for about 6.5 minutes, the "Live" test filter also catches offline tests, the EMA example is very noisy, and one test project takes almost all of the run time.</p>
<h2>The strategy: ATR flush snapback</h2>
<p>A long-only reversal idea for BTC on one-minute bars, written as a Bytex strategy document with no custom code (pull request #474):</p>
<ul>
<li><strong>Flush:</strong> price fell at least 2× the average true range (ATR) over the last 10 bars, so the rule adapts to how noisy the market is.</li>
<li><strong>Snapback:</strong> the bar closes above the previous bar's high, then the strategy buys.</li>
<li><strong>Exits:</strong> a stop under the bar's low, a target at 2× the risk, and a time stop after 60 bars, plus a daily loss limit.</li>
</ul>
{img(3, 'The rules, one trade drawn, and the backtest on the engine.')}
<h2>The honest result</h2>
<p>On the engine's synthetic sample data (a seeded random walk, not real market data) the default setting made 17 trades with a 41.2% win rate and lost 135.69 USDT: fees ate the small edge. A deeper flush gave fewer trades and smaller losses. I kept the default because it produces enough trades to test the stop, target and time-stop logic, not because it scored best.</p>
<h2>Result</h2>
<p>Submitted on DoraHacks on 16 December 2026. Rewards depend on the maintainers accepting the work.</p>
<h2>What I learned</h2>
<p>A good contribution to someone else's project is mostly careful notes: exact versions, exact commands, and numbers anyone can reproduce. Showing a losing backtest honestly is more useful than tuning it until it looks good.</p>
<h2>Appendix</h2>
{links([('Project page','https://bytex.zerobots.network'),('Run report','https://github.com/BYTEX-TRADE/bytex/issues/2043'),('Strategy pull request','https://github.com/BYTEX-TRADE/bytex/pull/474'),('DoraHacks','https://dorahacks.io/buidl/55007')])}''')]
json.dump(P,open('posts.json','w'),ensure_ascii=False)

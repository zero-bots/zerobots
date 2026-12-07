// "Where to paste": the general Binance AI assistant chat cannot use the Agentic Wallet, only Binance AI Pro can.
// shots: optional step images (add real screenshots later); none are shown until they exist.
const SHOTS = []; // e.g. ["/guide/paste-1.png", "/guide/paste-2.png", "/guide/paste-3.png"]

export default function WherePaste({ compact = false }) {
  return (
    <div className={`wp${compact ? " c" : ""}`}>
      <b className="wp-h">Where to paste</b>
      <ol>
        <li><i>1</i><span>Open the Binance app → <b>Binance AI Pro</b> with your Agentic Wallet (Developer Mode on). Use the Pro chat: it shows a Pro tag.</span></li>
        <li><i>2</i><span>Paste the message there</span></li>
        <li><i>3</i><span>Approve in the Binance app</span></li>
      </ol>
      {SHOTS.length > 0 && <div className="wp-shots">{SHOTS.map((s, i) => <img key={s} src={s} alt={`Step ${i + 1}`} loading="lazy" />)}</div>}
      <p className="wp-warn">⚠ Not the regular Binance AI assistant chat: it can&apos;t use your Agentic Wallet. If it replies &ldquo;I can&apos;t access your Agentic Wallet&rdquo;, you&apos;re in the wrong chat.</p>
    </div>
  );
}

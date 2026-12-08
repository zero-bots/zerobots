import Header from "../../components/Header";
import Footer from "../../components/Footer";
import { ADDR } from "../../lib/chain";
import { VERIFIED } from "../../lib/partnerSteps";
import { OFFICIAL, FN, GH, code } from "../../lib/contracts";
import { CopyBtn } from "../agents/AgentsClient";
import "../agents/agents.css";

export const metadata = {
  title: "ZeroBots — Official contracts",
  description: "The official ZeroBots contracts on BNB Chain mainnet, their verified source and what each function the app asks you to call does.",
};

export default function Contracts() {
  return (
    <>
      <Header solid />
      <main className="wrap ag">
        <h1>Official contracts</h1>
        <p className="mute lead">Before your wallet or your AI signs anything for ZeroBots, check the address here. These are the only ZeroBots contracts, on BNB Chain mainnet (chain 56). Every transaction the app asks for has value 0 and no token approval: only gas is paid.</p>
        <p className="mute" style={{ marginTop: 8 }}>The contracts are not audited and hold no funds. Machine-readable list: <a className="l" href="/contracts.json">/contracts.json</a> · Source: <a className="l" href={`${GH}/tree/main/contracts`}>GitHub</a> · Official X: <a className="l" href="https://x.com/zero_bots">@zero_bots</a></p>

        <div className="eps">{OFFICIAL.map((c) => (
          <div key={c.name} className="ep">
            <b>{c.name}</b>
            <p className="mute">{c.what}</p>
            <div className="ca"><code>{c.address}</code><CopyBtn text={c.address} /></div>
            <p className="xs" style={{ marginTop: 8 }}><a className="l" href={code(c.address)} target="_blank" rel="noreferrer">Verified source on BscScan ↗</a> · <a className="l" href={`${GH}/blob/main/contracts/${c.file}`} target="_blank" rel="noreferrer">GitHub ↗</a></p>
            {c.calls.map((k) => (
              <div key={k} className="fn"><code>{FN[k].sig}</code><span className="sel">{FN[k].selector}</span><p className="mute">{FN[k].about}</p></div>
            ))}
          </div>))}
        </div>

        <h2 className="h2">Binance Agent ID (external)</h2>
        <div className="ep" style={{ marginTop: 18 }}>
          <b>Agent ID</b><p className="mute">Binance&apos;s non-transferable Agent ID on BNB Chain. ZeroBots only reads it (balanceOf) to check that a wallet holds one. You never send a transaction to it from ZeroBots.</p>
          <div className="ca"><code>{ADDR.agentId}</code><CopyBtn text={ADDR.agentId} /></div>
          <p className="xs" style={{ marginTop: 8 }}><a className="l" href={`https://bscscan.com/address/${ADDR.agentId}`} target="_blank" rel="noreferrer">BscScan ↗</a></p>
        </div>

        <h2 className="h2">Partner quest contracts (other teams)</h2>
        <p className="mute">Not ZeroBots contracts: other teams&apos; apps used by partner quests. We checked each one&apos;s verified source. ZeroBots only reads them and never holds your funds there. Also in <a className="l" href="/contracts.json">/contracts.json</a> under <code>partners</code>.</p>
        {Object.values(VERIFIED).map((v) => (
          <div key={v.address} className="card" style={{ marginTop: 12 }}>
            <b>{v.name}</b> <a className="l xs" href={v.site} target="_blank" rel="noreferrer">{v.site.replace(/^https:\/\//, "")} ↗</a>
            <div className="ca"><code>{v.address}</code><CopyBtn text={v.address} /></div>
            <p className="xs mute" style={{ marginTop: 6 }}>{v.fns.join(" · ")}</p>
          </div>))}

        <h2 className="h2">How to check a request</h2>
        <ol className="mute chk">
          <li>The <b>To</b> address is one of the addresses above.</li>
          <li>The first 4 bytes of <b>Data</b> match the function&apos;s selector (for example <code>0x1249c58b</code> is <code>mint()</code>).</li>
          <li><b>Value</b> is 0 and nothing asks for a token approval.</li>
        </ol>
      </main>
      <Footer />
    </>
  );
}

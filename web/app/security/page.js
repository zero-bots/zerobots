import Header from "../../components/Header";
import Footer from "../../components/Footer";
import { securityChecks } from "../../lib/security";
import { GH, TRUST as P, OFFICIAL } from "../../lib/contracts";
import "../agents/agents.css";

export const revalidate = 300;
export const metadata = { title: "Security · ZeroBots", description: "Live on-chain check of who controls the ZeroBots contracts, what ZeroBots can and cannot do, and how to stay safe." };

const Dot = ({ ok }) => <span className={`st-dot ${ok ? "ok" : "bad"}`} aria-hidden="true" />;

export default async function Security() {
  const c = await securityChecks();
  const ok = c.every((x) => x.ok);
  return (
    <>
      <Header solid />
      <main className="wrap ag">
        <h1>Security self-check</h1>
        <p className="mute lead">ZeroBots holds no funds, asks for no token approvals and issues no tokens. Every call to a ZeroBots contract has value 0. Two ecosystem quests (a PancakeSwap swap and a Venus supply) use 0.0005 BNB of your own, which goes to that ecosystem app, never to ZeroBots. The contracts are not audited.</p>

        <h2 className="h2">Live check on BNB Chain</h2>
        <p className="lead"><Dot ok={ok} /> <b>{ok ? "Every setting matches the published permissions" : "A setting does not match: do not sign anything for ZeroBots until this is explained on @zero_bots"}</b></p>
        <div className="tbl" tabIndex={0} role="region" aria-label="On-chain settings"><table className="stk">
          <thead><tr><th>Setting</th><th>Expected</th><th>On chain now</th></tr></thead>
          <tbody>{c.map((x) => <tr key={x.name}><td data-l="Setting"><Dot ok={x.ok} /> <b>{x.name}</b></td><td data-l="Expected"><code>{x.want}</code></td><td data-l="On chain now"><a className="l" href={`https://bscscan.com/address/${x.address}#readContract`} target="_blank" rel="noreferrer"><code>{x.got}</code></a></td></tr>)}</tbody>
        </table></div>
        <p className="mute xs" style={{ marginTop: 8 }}>Read every 5 minutes. Owner transfers need two steps (Ownable2Step), so a pending owner would show here first.</p>

        <h2 className="h2">Who can do what</h2>
        <div className="tbl" tabIndex={0} role="region" aria-label="Permissions"><table className="stk"><thead><tr><th>Party</th><th>Can</th><th>Cannot</th></tr></thead>
          <tbody>{P.map(([a, b, d]) => <tr key={a}><td data-l="Party"><b>{a}</b></td><td data-l="Can">{b}</td><td data-l="Cannot">{d}</td></tr>)}</tbody></table></div>
        <p className="mute" style={{ marginTop: 10 }}>Every owner-only function and the risks, said plainly: <a className="l" href={`${GH}/blob/main/docs/PERMISSIONS.md`}>PERMISSIONS.md</a>.</p>

        <h2 className="h2" id="verified">Source code and metadata</h2>
        <p className="mute">All {OFFICIAL.length} contracts are verified on BscScan and match exactly on Sourcify: {OFFICIAL.map((x, i) => <span key={x.name}>{i ? ", " : ""}<a className="l" href={`https://repo.sourcify.dev/56/${x.address}`} target="_blank" rel="noreferrer">{x.name}</a></span>)}.</p>
        <p className="mute" style={{ marginTop: 8 }}>The name and picture of each Human Pass and badge come from zerobots.network (<code>/api/pass/&lt;id&gt;</code>, <code>/api/badge/&lt;id&gt;</code>). The owner can change that link (setBaseURI, setURI) and there is no function to lock it. Changing it changes only the picture and text, never who holds a pass, scores or points.</p>
        <p className="mute" style={{ marginTop: 8 }}>The owner is one wallet (no multisig, no timelock). Its full list of powers is in the table above: the two metadata links, the Agent ID gate for new mints (setVerifier), the badge minter (setMinter), who may create quests (setCreator), the proof signer (setAttestationSigner) and hiding a quest (hideCampaign). It cannot move, burn or revoke a pass or badge, touch anyone&apos;s funds, pause or upgrade a contract, or edit points already earned. CheckIn, HumanScore, ZBTestToken and AgentIdVerifier have no owner.</p>

        <h2 className="h2">Check yourself before you sign</h2>
        <ol className="mute chk">
          <li>The <b>To</b> address is on <a className="l" href="/contracts">/contracts</a>.</li>
          <li><b>Value</b> is 0 for every ZeroBots contract and nothing asks for an approval. ZeroBots never asks for one: any approval request is not from ZeroBots. Only the PancakeSwap and Venus ecosystem quests send 0.0005 BNB, to that app.</li>
          <li>Nobody from ZeroBots asks for your seed phrase, private key or a QR code to scan. Ever.</li>
          <li>If you approved something by mistake, review and remove it on <a className="l" href="https://revoke.cash" target="_blank" rel="noreferrer">revoke.cash</a> or in your wallet&apos;s approvals list.</li>
        </ol>
      </main>
      <Footer />
    </>
  );
}

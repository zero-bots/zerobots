// The page's own wallet checker. The page's form and the assistant's website_show_wallet_card call the
// same App.page.showWallet, so both follow one set of rules. It only reads public chain data.
import { ZeroBots } from "./zb-data.js";

const VERDICT = {
  pass: "Would pass the bot gate",
  member: "Already a member",
  blocked: "Blocked as a bot",
};

class Page {
  constructor() {
    this.version = 0;
    this.shown = null;
  }

  /** What the wallet panel shows now, as plain JSON. */
  getState() {
    return { version: this.version, walletPanel: this.shown ? { ...this.shown } : null };
  }

  /**
   * Check a wallet and show its card in the wallet panel.
   *
   * :param address: A wallet address.
   * :return: {ok: true, card} or a refusal {ok: false, reason, field}; a refusal changes nothing.
   */
  async showWallet(address) {
    const refusal = ZeroBots.badAddress(address);
    if (refusal) {
      return refusal;
    }
    const [wallet, gate] = await Promise.all([ZeroBots.wallet(address), ZeroBots.botTest(address)]);
    if (!wallet.ok) {
      return wallet;
    }
    this.version += 1;
    this.shown = {
      address: wallet.address,
      isHuman: wallet.isHuman,
      humanScore: wallet.humanScore,
      hasBinanceAgentId: wallet.hasBinanceAgentId,
      hasHumanPass: wallet.hasHumanPass,
      streak: wallet.checkIn?.currentStreak ?? 0,
      questPoints: wallet.questPoints,
      gate: gate.ok ? gate.verdict : null,
      gateSays: gate.ok ? gate.says : null,
      profilePage: wallet.profilePage,
    };
    this.render();
    return { ok: true, version: this.version, card: { ...this.shown } };
  }

  /** Draw the wallet card. No innerHTML: every value is set as text. */
  render() {
    const panel = typeof document !== "undefined" && document.getElementById("wallet-panel");
    if (!panel || !this.shown) {
      return;
    }
    const s = this.shown;
    document.getElementById("wallet-error").textContent = "";
    document.getElementById("w-address").textContent = s.address;
    const badge = document.getElementById("w-badge");
    badge.textContent = s.isHuman ? "Verified human" : "Not verified";
    badge.dataset.human = String(Boolean(s.isHuman));
    document.getElementById("w-score").textContent = `${s.humanScore} / 100`;
    document.getElementById("w-meter").value = s.humanScore;
    document.getElementById("w-agent").textContent = s.hasBinanceAgentId ? "Yes" : "No";
    document.getElementById("w-pass").textContent = s.hasHumanPass ? "Yes" : "No";
    document.getElementById("w-streak").textContent = `${s.streak} day${s.streak === 1 ? "" : "s"}`;
    document.getElementById("w-points").textContent = String(s.questPoints);
    document.getElementById("w-gate").textContent = s.gate ? `${VERDICT[s.gate] || s.gate}. ${s.gateSays}` : "Could not simulate the mint.";
    const link = document.getElementById("w-profile");
    link.href = s.profilePage;
    document.getElementById("w-card").hidden = false;
  }
}

export class App {
  static page = new Page();
}

// The page's own form. The handler keeps focus and messages; the operation only reads and renders.
if (typeof document !== "undefined") {
  const form = document.getElementById("wallet-form");
  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const input = document.getElementById("wallet-input");
    const error = document.querySelector("#wallet-error");
    const button = form.querySelector("button");
    button.disabled = true;
    error.textContent = "Reading BNB Chain…";
    try {
      const result = await App.page.showWallet(input.value);
      error.textContent = result.ok ? "" : result.reason;
    } catch {
      error.textContent = "ZeroBots could not be reached. Try again in a minute.";
    } finally {
      button.disabled = false;
    }
  });
}

// The 1-2-3 steps: "Try the demo wallet", "Connect your AI" (opens the runtime's settings) and the sample prompts
// (fill the chat box; the visitor still presses Send).
const DEMO = "0x7C31435E13391D793452a5F2ddeaFCf01aE885b6";
document.addEventListener?.("click", (e) => {
  const el = e.target.closest?.("[data-demo], [data-open-settings], [data-prompt]");
  if (!el) return;
  if (el.matches("[data-demo]")) {
    document.getElementById("wallet-input").value = DEMO;
    document.getElementById("wallet-form").requestSubmit();
  } else if (el.matches("[data-open-settings]")) {
    const box = document.querySelector("#agent-app .ns-settings");
    if (box) box.open = true;
    (box || document.getElementById("ask")).scrollIntoView({ behavior: "smooth", block: "center" });
    document.getElementById("ns-key")?.focus({ preventScroll: true });
  } else {
    const input = document.getElementById("ns-input");
    if (!input) return;
    input.value = el.dataset.prompt;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.focus();
  }
});

// Theme switch, same as the main site: a tap flips light/dark and is remembered in zb.theme (the <head> script applies it before paint).
const themeBtn = document.getElementById?.("theme-toggle");
const showTheme = () => { const on = document.documentElement?.dataset?.theme === "light"; themeBtn?.classList?.toggle("on", on); themeBtn?.setAttribute("aria-pressed", String(on)); };
showTheme();
themeBtn?.addEventListener("click", () => {
  const n = document.documentElement.dataset.theme === "light" ? "dark" : "light";
  document.documentElement.dataset.theme = n;
  try { localStorage.setItem("zb.theme", n); } catch {}
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", n === "light" ? "#F6F7F9" : "#0B0E11"));
  showTheme();
});

// Empty state: the suggestion chips sit inside the chat, under the greeting; CSS hides them after the first question.
const chips = typeof MutationObserver !== "undefined" ? document.getElementById?.("chips") : null; // the test stub has no layout
const placeChips = () => {
  const bar = document.querySelector?.("#agent-app .ns-inputbar");
  if (!chips || !bar) return false;
  bar.before(chips);
  return true;
};
if (chips && !placeChips()) {
  const mo = new MutationObserver(() => { if (placeChips()) mo.disconnect(); });
  mo.observe(document.getElementById("agent-app"), { childList: true, subtree: true });
}

// Scroll reveal, as on the main site: each .sr section sharpens in once when it enters the view.
if (typeof IntersectionObserver !== "undefined" && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const io = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }), { rootMargin: "0px 0px -8% 0px" });
  document.documentElement.classList.add("sr-on");
  document.querySelectorAll(".sr").forEach((e) => io.observe(e));
}

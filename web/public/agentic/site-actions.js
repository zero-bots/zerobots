// Registers ZeroBots' operations with the agent runtime (agent-manifest.json → actions.module).
// Only the names in actions.agentTools become model tools, called website_<name>.
// Every read wraps ZeroBots' public API (zb-data.js); the one write fills the page's own wallet card.
import { READS, ADDRESS_ARG, one } from "./reads.js";
import { App } from "./app.js";

class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    for (const [name, read] of Object.entries(READS)) {
      actions.register({ name, effect: "read", ...read });
    }
    actions.register({
      name: "show_wallet_card",
      description: "Show one wallet's HumanScore card in the page's wallet panel, next to this chat. Changes only what the panel shows. Call it only when the visitor asks to see or show the card on the page.",
      effect: "write",
      inputSchema: one({ address: ADDRESS_ARG }, ["address"]),
      execute: (args) => App.page.showWallet(args.address),
    });
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;

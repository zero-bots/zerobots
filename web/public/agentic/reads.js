// The public reads ZeroBots offers agents, shared by this site's own actions (site-actions.js) and by the
// actions other agent sites may call (bridge/bridge-actions.js), so both describe them the same way.
import { ZeroBots } from "./zb-data.js";

export const ADDRESS_ARG = {
  type: "string",
  minLength: 1,
  maxLength: 64,
  description: "A BNB Chain wallet address (0x + 40 hex) the visitor gave. Never invent one.",
};
export const one = (props, required) => ({ type: "object", properties: props, required, additionalProperties: false });

export const READS = {
  get_zerobots_facts: {
    description: "Read what ZeroBots is, how a person joins (Binance Agent ID → Human Pass → quests), its rules and safety notes, and its links. Call it before answering any general question about ZeroBots.",
    inputSchema: one({}, []),
    execute: () => ZeroBots.facts(),
  },
  check_wallet_human: {
    description: "Read one wallet's public HumanScore record on BNB Chain mainnet: isHuman, score 0-100 and its parts, Binance Agent ID, Human Pass, check-in streak and quest points. Call it when someone asks if a wallet is a real person or wants its score.",
    inputSchema: one({ address: ADDRESS_ARG }, ["address"]),
    execute: (args) => ZeroBots.wallet(args.address),
  },
  try_bot_mint: {
    description: "Simulate the Human Pass mint from a wallet with eth_call (no gas, nothing signed or sent) and say whether the bot gate would let it in. Call it when asked whether a wallet would be blocked as a bot.",
    inputSchema: one({ address: ADDRESS_ARG }, ["address"]),
    execute: (args) => ZeroBots.botTest(args.address),
  },
  list_live_quests: {
    description: "Read the live quests and their tasks and points from the QuestRegistry contract. With an address, also that wallet's progress and why a task is not open yet. Call it for questions about quests.",
    inputSchema: one({ address: { ...ADDRESS_ARG, description: "Optional wallet address the visitor gave, for its progress." } }, []),
    execute: (args) => ZeroBots.quests(args.address),
  },
  get_site_status: {
    description: "Read ZeroBots' live health: BNB Chain RPC, the 8 verified contracts with BscScan links, and the public API. Call it when asked if ZeroBots works, or for contract addresses.",
    inputSchema: one({}, []),
    execute: () => ZeroBots.status(),
  },
};


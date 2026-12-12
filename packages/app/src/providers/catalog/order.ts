// One order for every list that ranks providers: the Popular sections in Settings and the connect dialog, and
// the model pickers.
// LaunchCode offers Azure as its only provider.
export const popularProviders = ["azure"]

// Claude Agent is its own provider, but people look for a Claude plan under Anthropic, so the lists of providers
// to connect show it there.
export const listedUnder = new Map([["claude-agent", "anthropic"]])

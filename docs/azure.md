# Azure settings

LaunchCode offers **Azure** as its only model provider. It works with:

- **Azure OpenAI** resources (`https://<name>.openai.azure.com`): GPT models and the other models Azure OpenAI serves.
- **Azure AI Foundry / AI Services** resources (`https://<name>.services.ai.azure.com`): the same OpenAI models, and
  Claude models served from Foundry.

The Azure provider code is in `packages/core/src/plugin/provider/azure.ts` (connection, deployment discovery) and
`packages/ai/src/providers/azure.ts` (the HTTP calls).

## What you need from the Azure portal

1. A resource: **Azure OpenAI**, or **Azure AI Foundry** (AI Services).
2. Its **resource name**: the first part of its endpoint. For `https://my-models.openai.azure.com/` the name is
   `my-models`. Only letters, digits and hyphens.
3. At least one **deployment** of a model (Azure AI Foundry portal → **Deployments** → **Deploy model**). The
   deployment name is what LaunchCode calls the model.
4. One way to sign in:
   - an **API key**: resource → **Keys and Endpoint** → `KEY 1`, or
   - **Microsoft Entra ID**: your Azure account, through the Azure CLI. Your account needs the
     **Cognitive Services OpenAI User** role (or higher) on the resource.

## Connect Azure in the app

### With an API key

1. Open **Settings → Providers** (or click **Connect Azure to start using models** on the new-session screen).
2. Choose **Azure** → **Connect** → **API key**.
3. Enter the **resource name** (for example `my-models`) and the **API key**.

LaunchCode saves the key on this PC, then lists your resource's deployments in the model picker within a few
seconds. They are checked again in the background, so new deployments show up without restarting.

### With Microsoft Entra ID (no key stored)

1. Install the Azure CLI (`winget install Microsoft.AzureCLI`), open a new terminal and run `az login`.
   Pick the subscription that holds your resource.
2. Restart LaunchCode. The option **Microsoft Entra ID (Azure CLI)** only appears when `az` is on the `PATH`.
3. **Settings → Providers → Azure → Connect → Microsoft Entra ID (Azure CLI)**, and enter the resource name.

LaunchCode asks the Azure CLI for a fresh token for each request, so there is no key to rotate. When the CLI session
expires, run `az login` again.

### With environment variables

Useful when a company manages the PCs, or to avoid the connect dialog. Set user environment variables, then quit and
start LaunchCode again (if it still doesn't see them, sign out of Windows and back in):

```powershell
setx AZURE_API_KEY "<your key>"
setx AZURE_RESOURCE_NAME "my-models"
```

| Variable              | Meaning                                                                                                     |
| --------------------- | ----------------------------------------------------------------------------------------------------------- |
| `AZURE_API_KEY`       | API key; makes Azure show as connected (`AZURE_COGNITIVE_SERVICES_API_KEY` also works)                      |
| `AZURE_RESOURCE_NAME` | Resource name, when no resource name is set elsewhere (`AZURE_COGNITIVE_SERVICES_RESOURCE_NAME` also works) |

### Which resource name wins

When it is set in several places, LaunchCode uses the first one found:

1. The resource name entered when connecting in the app.
2. `providers.azure.settings.resourceName` in a config file (below).
3. The `AZURE_RESOURCE_NAME` environment variable.

If a config file sets `resourceName` or `baseURL`, the connect dialog no longer asks for the resource name.

## Config files

Settings beyond the connect dialog go in a JSON (or JSONC, which allows comments) config file:

| File                                                                      | Applies to                                   |
| ------------------------------------------------------------------------- | -------------------------------------------- |
| `%USERPROFILE%\.config\opencode\opencode.jsonc`                           | Everything you open on this PC (global)      |
| `<project folder>\opencode.jsonc` or `<project>\.opencode\opencode.jsonc` | That project only, on top of the global file |

(`opencode.json` works too. Create the folder and file if they don't exist.) The app picks up changes to these files
while running.

Values can come from environment variables with `{env:NAME}`, so you don't have to write keys or names into files you
share: `"resourceName": "{env:AZURE_RESOURCE_NAME}"`.

### Set the resource for everyone on a team

Put this in a project's `opencode.jsonc` (committed to that project's repository), and each person only connects
with their own key or Azure CLI login:

```jsonc
{
  "providers": {
    "azure": {
      "settings": {
        "resourceName": "my-models",
      },
    },
  },
}
```

### Choose the default model

```jsonc
{
  // "<provider>/<model id>"; for Azure the model id is the deployment name, in lowercase
  "model": "azure/gpt-5-mini",
}
```

Users can still pick another model in the model picker.

### Deployments with their own names

LaunchCode finds every deployment on your resource and matches it to its model in the model catalog (the catalog
gives the context size, capabilities and prices):

| Deployment                                                                  | Shows in the model picker as                              |
| --------------------------------------------------------------------------- | --------------------------------------------------------- |
| Named like the model, e.g. `gpt-5-mini`                                     | **GPT-5 Mini**                                            |
| Any other name for a catalog model, e.g. `team-chat` deploying `gpt-5-mini` | **GPT-5 Mini (team-chat)**, id `azure/team-chat`          |
| A model the catalog does not know                                           | Not shown; the log says it "needs explicit configuration" |

For the last case, describe the model yourself. The key under `models` is the ID used in LaunchCode, `modelID` is the
Azure deployment name:

```jsonc
{
  "providers": {
    "azure": {
      "models": {
        // A deployment of a model the catalog knows, under the catalog's ID:
        "gpt-5-nano": { "modelID": "nano-production" },

        // A model the catalog does not know: give it a name, API and limits.
        "my-finetune": {
          "modelID": "my-finetune-deployment",
          "name": "My fine-tuned model",
          "package": "@opencode/ai/providers/azure/chat",
          "limit": { "context": 128000, "output": 16384 },
          "capabilities": { "tools": true, "input": ["text"], "output": ["text"] },
        },
      },
    },
  },
}
```

`package` picks the Azure API used for that model:

| `package`                                | API                                            |
| ---------------------------------------- | ---------------------------------------------- |
| `@opencode/ai/providers/azure/responses` | OpenAI Responses API (default for GPT models)  |
| `@opencode/ai/providers/azure/chat`      | Chat Completions (older and non-OpenAI models) |
| `@opencode/ai/providers/azure/messages`  | Anthropic Messages (Claude on Foundry)         |

To hide a model, set `"disabled": true` on it.

### Custom endpoint (gateway, proxy, other cloud)

By default LaunchCode calls `https://<resource>.openai.azure.com/openai/v1/…`, and Claude models at
`https://<resource>.services.ai.azure.com/anthropic/v1`. To send requests elsewhere, for example through an API
Management gateway:

```jsonc
{
  "providers": {
    "azure": {
      "settings": {
        "baseURL": "https://my-gateway.azure-api.net/openai",
        "resourceName": "my-models",
      },
    },
  },
}
```

`${AZURE_RESOURCE_NAME}` inside `baseURL` is replaced with the resource name, so
`"baseURL": "https://${AZURE_RESOURCE_NAME}.openai.azure.com/openai"` works for everyone's own resource. A model can
have its own `settings.baseURL` too (inside `providers.azure.models.<id>.settings`).

Other `settings` you may need:

| Setting                                    | Meaning                                                                                                   |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| `apiVersion`                               | Azure API version query parameter. Default `v1` (the current versionless API)                             |
| `useDeploymentBasedUrls`                   | `true` for the older `/openai/deployments/<name>/…` URLs; set `apiVersion` too, e.g. `2025-04-01-preview` |
| `timeout`, `headerTimeout`, `chunkTimeout` | Request timeouts                                                                                          |

Request headers can be added with `"headers": { "Name": "value" }` next to `settings`.

## Allow another provider besides Azure

The app shows only Azure because the desktop app sets `LAUNCHCODE_ALLOWED_PROVIDERS=azure` for its server, and the
server hides every provider not on that list (`packages/core/src/config/plugin/policy.ts`). Web search integrations
(Exa, Firecrawl, Parallel, Tavily, TinyFish) and MCP server sign-ins are never hidden.

To allow more, for example OpenAI as well:

1. `packages/desktop/src/main/lifecycle/environment.ts`: change `LAUNCHCODE_ALLOWED_PROVIDERS: "azure"` to a
   comma-separated list of provider IDs, such as `"azure,openai"`. Remove the line to show every provider.
2. Optional, so it is suggested first: add the ID in `packages/app/src/providers/catalog/order.ts`
   (`popularProviders`) and `packages/app/src/providers/models/unpaid.tsx` (`featuredProviders`).
3. Rebuild everything, CLI included ([Build and test](build-and-test.md#3-build-the-windows-installer-on-your-pc)).

Common provider IDs: `azure`, `openai`, `anthropic`, `google`, `google-vertex`, `amazon-bedrock`, `openrouter`,
`mistral`, `groq`, `ollama`.

The tests for this rule are in `packages/core/test/config/policy.test.ts`
(`bun test test/config/policy.test.ts` in `packages/core`).

## Troubleshooting

| Symptom                                              | Cause and fix                                                                                                            |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| No models after connecting                           | No deployments yet, or the key belongs to another resource. Check the resource name and its **Deployments** page         |
| A deployment is missing                              | Its model is not in the catalog: add it under `providers.azure.models` (above)                                           |
| `401` / `Access denied`                              | Wrong key, or (Entra ID) your account lacks the **Cognitive Services OpenAI User** role. Role changes take a few minutes |
| `404` / `DeploymentNotFound`                         | Wrong resource name, or the deployment was deleted                                                                       |
| **Microsoft Entra ID (Azure CLI)** option missing    | `az` is not on `PATH`: install the Azure CLI, then restart LaunchCode                                                    |
| `Azure resource "…" was not found` (Entra ID)        | The Azure CLI account cannot see that resource: `az account show`, `az login` with the right account                     |
| Requests time out behind a company proxy or firewall | Allow `*.openai.azure.com`, `*.services.ai.azure.com` and, for Entra ID, `management.azure.com`                          |

Server logs are in `%USERPROFILE%\.local\share\opencode\log`; they include Azure errors and the "needs explicit
configuration" warning.

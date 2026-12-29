# Assinatura de código (Authenticode) — Call dos Cria

O `package.json` é JSON puro (não aceita comentários), então as configurações de assinatura ficam prontas em arquivos dedicados, sem afetar os builds sem assinatura.

## Plano A — SignPath Foundation (gratuito, código aberto)

1. Pedido enviado em https://signpath.org/apply para `gabriel1z22/call-dos-criaa-27`.
2. Após aprovação, configurar no GitHub (Settings → Secrets and variables → Actions):
   - Secret: `SIGN_PATH_API_TOKEN`
   - Variables: `SIGN_PATH_ORGANIZATION_ID`, `SIGN_PATH_PROJECT_SLUG`, `SIGN_PATH_SIGNING_POLICY_SLUG`, `SIGN_PATH_ARTIFACT_CONFIGURATION_SLUG`
3. Disparar `.github/workflows/release.yml` (manual ou via tag `v*`). O workflow compila o NSIS e envia o artifact ao SignPath; o instalador assinado aparece em **Artifacts**.
4. Validar localmente: `Get-AuthenticodeSignature 'Call dos Cria-Setup-0.2.3-x64.exe' | Format-List`

## Plano B (fallback) — Azure Artifact Signing (~US$10/mês)

Equivalente ao bloco que ficaria em `build.win.azureSignOptions` do `package.json`:

```json
"azureSignOptions": {
  "endpoint": "https://brs.codesigning.azure.net",
  "codeSigningAccountName": "<nome-da-conta>",
  "certificateProfileName": "<nome-do-profile>"
}
```

Esse bloco está aplicado via CLI em:
- `scripts/build-win-azure.ps1` (`npm run build:win:azure`) — execução local
- `.github/workflows/release-azure.yml` (`workflow_dispatch`) — **recomendado**, pois o runner do GitHub Actions tem privilégios para extrair o `winCodeSign` e assinar o `.exe` principal

Configuração necessária:

- Secrets: `AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET`
- Variables: `AZURE_ENDPOINT` (`https://brs.codesigning.azure.net`), `AZURE_CODE_SIGNING_ACCOUNT_NAME`, `AZURE_CERTIFICATE_PROFILE_NAME`

Passos na Azure: criar recurso **Artifact Signing** em Brazil South → **Certificate Profile** (validade curta, ~3 dias) → App Registration no Entra ID com papel **Artifact Signing Signer** no recurso → secret de cliente.

> **Importante sobre timestamp:** o certificado do Azure Artifact Signing dura ~3 dias, então o timestamp RFC 3161 é o que mantém a assinatura válida após esse prazo e após cancelar a assinatura. O workflow e o script falham de propósito se qualquer `.exe` sair sem timestamp; valide com `Get-AuthenticodeSignature` (campo `TimeStamperCertificate`) ou `signtool verify /pa /v`.

> **Importante sobre `signAndEditExecutable=false`:** esse flag é usado apenas para builds locais sem assinatura (evita erro de symlink do `winCodeSign` sem privilégio), mas ele **desabilita a assinatura do `.exe` principal**. Por isso ele não é usado no build assinado.

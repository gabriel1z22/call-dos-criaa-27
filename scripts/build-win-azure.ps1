<#
.Build Windows com assinatura Azure Artifact Signing (antigo Trusted Signing)

Pre-requisitos:
  1) Criar recurso "Artifact Signing" na Azure (regiao Brazil South: https://brs.codesigning.azure.net)
     e um Certificate Profile com validade curta (~3 dias).
  2) Criar App Registration no Entra ID e conceder papel "Artifact Signing Signer"
     no recurso de Artifact Signing.
  3) Preencher $CodeSigningAccountName e $CertificateProfileName abaixo.
  4) Definir variaveis de ambiente na sessao (NAO colocar segredos neste arquivo):
       $env:AZURE_TENANT_ID = '<tenant-id>'
       $env:AZURE_CLIENT_ID = '<client-id>'
       $env:AZURE_CLIENT_SECRET = '<client-secret>'
  5) Executar este script em PowerShell com Developer Mode ou como Administrador:
     o electron-builder precisa extrair o winCodeSign (symlinks) para assinar o .exe principal.

Observacao: nao use --config.win.signAndEditExecutable=false aqui; esse flag
desabilita a assinatura do executavel principal do app (deixaria so o instalador assinado).
#>
$ErrorActionPreference = 'Stop'

# Configuracao nao-secreta (equivalente ao bloco "build.win.azureSignOptions")
$Endpoint = 'https://brs.codesigning.azure.net'
$CodeSigningAccountName = 'SUBSTITUIR_PELO_NOME_DA_CONTA'
$CertificateProfileName = 'SUBSTITUIR_PELO_NOME_DO_PROFILE'

foreach ($var in @('AZURE_TENANT_ID', 'AZURE_CLIENT_ID', 'AZURE_CLIENT_SECRET')) {
  if (-not [Environment]::GetEnvironmentVariable($var)) {
    throw "Variavel de ambiente obrigatoria nao definida: $var"
  }
}
if ($CodeSigningAccountName -eq 'SUBSTITUIR_PELO_NOME_DA_CONTA' -or
    $CertificateProfileName -eq 'SUBSTITUIR_PELO_NOME_DO_PROFILE') {
  throw 'Preencha CodeSigningAccountName e CertificateProfileName no inicio deste script.'
}

Set-Location (Join-Path $PSScriptRoot '..')
$env:CSC_IDENTITY_AUTO_DISCOVERY = 'false'

npm run build
if ($LASTEXITCODE -ne 0) { throw 'npm run build falhou' }

npx electron-builder --win portable nsis --publish never `
  "--config.win.azureSignOptions.endpoint=$Endpoint" `
  "--config.win.azureSignOptions.codeSigningAccountName=$CodeSigningAccountName" `
  "--config.win.azureSignOptions.certificateProfileName=$CertificateProfileName"
if ($LASTEXITCODE -ne 0) { throw 'electron-builder falhou' }

$exeFiles = Get-ChildItem 'release' -Filter '*.exe' -File
$results = foreach ($f in $exeFiles) {
  $sig = Get-AuthenticodeSignature $f.FullName
  [pscustomobject]@{
    Arquivo       = $f.Name
    Status        = $sig.Status
    Assinante     = $sig.SignerCertificate.Subject
    Timestamp     = $sig.TimeStamperCertificate.Subject
    Mensagem      = $sig.StatusMessage
  }
}
$results | Format-Table -AutoSize

$invalid = @($results | Where-Object { $_.Status -ne 'Valid' })
if ($invalid.Count -gt 0) {
  throw "Assinatura invalida em $($invalid.Count) arquivo(s)."
}
if (@($results | Where-Object { $_.Timestamp }).Count -eq 0) {
  throw 'Nenhum arquivo possui timestamp; sem timestamp a assinatura expira com o certificado (~3 dias).'
}
'OK: todos os executaveis assinados e com timestamp.'

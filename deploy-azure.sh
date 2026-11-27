#!/usr/bin/env bash
# Zet de De Grasbaas-site online als statische website in Azure Storage,
# in een eigen resource group. Vereist: Azure CLI (az) en `az login`.
#
#   ./deploy-azure.sh                 # standaardnamen
#   RG=rg-mijnnaam LOCATION=northeurope ./deploy-azure.sh
set -euo pipefail

RG="${RG:-rg-degrasbaas-web}"
LOCATION="${LOCATION:-westeurope}"
# Opslagaccountnaam: 3-24 tekens, alleen kleine letters en cijfers, wereldwijd uniek
ACCOUNT="${ACCOUNT:-degrasbaas$(printf '%05d' $((RANDOM % 100000)))}"
DIR="$(cd "$(dirname "$0")" && pwd)"

echo "› Resource group $RG ($LOCATION)"
az group create --name "$RG" --location "$LOCATION" --output none

echo "› Opslagaccount $ACCOUNT"
az storage account create \
  --name "$ACCOUNT" --resource-group "$RG" --location "$LOCATION" \
  --sku Standard_LRS --kind StorageV2 --min-tls-version TLS1_2 \
  --allow-blob-public-access false --output none

echo "› Statische website inschakelen"
az storage blob service-properties update \
  --account-name "$ACCOUNT" --static-website \
  --index-document index.html --404-document index.html \
  --auth-mode login --output none 2>/dev/null || \
az storage blob service-properties update \
  --account-name "$ACCOUNT" --static-website \
  --index-document index.html --404-document index.html --output none

echo "› Bestanden uploaden"
KEY="$(az storage account keys list -g "$RG" -n "$ACCOUNT" --query '[0].value' -o tsv)"
az storage blob upload-batch \
  --account-name "$ACCOUNT" --account-key "$KEY" \
  --destination '$web' --source "$DIR" --overwrite \
  --pattern '*' --no-progress --output none
# Scripts en dit deploy-script zelf niet publiek zetten
az storage blob delete --account-name "$ACCOUNT" --account-key "$KEY" -c '$web' -n deploy-azure.sh --output none || true
az storage blob delete --account-name "$ACCOUNT" --account-key "$KEY" -c '$web' -n README.md --output none || true

URL="$(az storage account show -n "$ACCOUNT" -g "$RG" --query 'primaryEndpoints.web' -o tsv)"
echo
echo "✓ Online: $URL"
echo "  Verwijderen kan later met: az group delete --name $RG"

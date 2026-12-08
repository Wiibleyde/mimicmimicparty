#!/bin/sh
# Initialise Garage (layout, bucket, clé S3). Lancé par le service garage-init du compose.yaml,
# qui partage le réseau du conteneur garage : la CLI joint le nœud sur 127.0.0.1:3901.
set -eu

ready=false
for _ in $(seq 30); do
  if status=$(garage status 2>/dev/null); then
    ready=true
    break
  fi
  sleep 1
done
if [ "$ready" != true ]; then
  echo "Garage ne répond pas" >&2
  exit 1
fi

if echo "$status" | grep -q "NO ROLE ASSIGNED"; then
  node_id=$(garage node id -q | cut -d@ -f1)
  version=$(garage layout show | sed -n 's/^Current cluster layout version: //p')
  garage layout assign -z dc1 -c 1G "$node_id"
  garage layout apply --version $((version + 1))
fi

garage bucket info "$S3_BUCKET" >/dev/null 2>&1 || garage bucket create "$S3_BUCKET"
garage key info "$S3_ACCESS_KEY_ID" >/dev/null 2>&1 \
  || garage key import --yes -n mimic-back "$S3_ACCESS_KEY_ID" "$S3_SECRET_ACCESS_KEY"
garage bucket allow --read --write "$S3_BUCKET" --key "$S3_ACCESS_KEY_ID"

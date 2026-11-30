#!/usr/bin/env bash
# Imports the sample data into a local MongoDB (drops existing collections first).
# Usage: ./import.sh [mongodb-uri]   default: mongodb://localhost:27017/study-cards
set -e
URI="${1:-mongodb://localhost:27017/study-cards}"
cd "$(dirname "$0")"
for f in *.json; do
  mongoimport --uri "$URI" --collection "${f%.json}" --file "$f" --jsonArray --drop
done

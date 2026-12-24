#!/bin/sh
cd "$(dirname "$0")"
npm install --no-save three@"$(cat THREE_VERSION)" esbuild >/dev/null
npx esbuild robot.js --bundle --minify --format=iife --target=es2020 --legal-comments=eof --outfile=../../assets/automata.js
rm -rf node_modules package-lock.json

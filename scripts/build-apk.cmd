@echo off
rem Build a new preview APK on EAS.  Usage: scripts\build-apk
npx eas-cli build --platform android --profile preview
